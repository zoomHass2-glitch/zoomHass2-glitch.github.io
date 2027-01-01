/* Motor de la galeria curva de identidades (js/arco.js), en un hilo aparte con OffscreenCanvas.
   Crear el contexto WebGL, compilar los sombreadores y preguntar por extensiones son llamadas que esperan a la
   grafica: en el hilo principal congelaban la pagina (284 ms con la maquina tranquila y 5 s medidos en un
   portatil con Intel HD 520 recien abierta la web). Aqui esperan sin bloquear nada. Tambien se descargan y se
   decodifican aqui las fotos.
   Mensajes que recibe: init {canvas, fotos:[url]}, tam {W, H, dpr}, vis {v}, carga, off {d}, baja, suelta {vel}.
   Mensajes que manda: listo | fallo, cargadas. */
'use strict';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const DERIVA = 0.11; // paneles por segundo que avanza la tira sola

const VERT = `#version 300 es
in vec2 aPos;
uniform vec2 uView;
uniform vec2 uCenter;
uniform vec2 uSize;
uniform float uBend;
uniform float uDist;
uniform float uReveal;
out vec2 vUv;
out float vBack;
void main() {
  vec2 p = uCenter + aPos * uSize + vec2(0.0, (1.0 - uReveal) * uSize.y * 0.22);
  float nx = p.x / (uView.x * 0.5);
  float g = exp(-pow(nx / 0.5, 2.0));
  float z = uBend * uDist * (0.2 * g - 0.1);
  float s = uDist / (uDist - z);
  gl_Position = vec4(p.x * s / (uView.x * 0.5), -p.y * s / (uView.y * 0.5), 0.0, 1.0);
  vUv = aPos + 0.5;
  vBack = clamp(-z / (uDist * 0.2), 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPhoto;
uniform vec2 uSize;
uniform float uRadius;
uniform float uPhotoAspect;
uniform float uPar;
uniform float uSplit;
uniform float uReveal;
uniform float uHay;
in vec2 vUv;
in float vBack;
out vec4 o;
void main() {
  float edge = 1.0 - uReveal * 1.12;
  float shown = smoothstep(edge - 0.06, edge + 0.06, vUv.y);
  if (shown <= 0.0) discard;
  vec2 px = vUv * uSize;
  vec2 hs = uSize * 0.5;
  vec2 q = abs(px - hs) - hs + uRadius;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float inside = 1.0 - smoothstep(-0.75, 0.75, d);
  if (inside <= 0.0) discard;
  // la foto llena el marco con un poco de margen para que pueda derivar dentro (paralaje)
  float rect = uSize.x / uSize.y;
  vec2 fit = rect > uPhotoAspect ? vec2(1.0, uPhotoAspect / rect) : vec2(rect / uPhotoAspect, 1.0);
  fit /= 1.18;
  vec2 puv = (vUv - 0.5) * fit + 0.5 + vec2(uPar * (1.0 - fit.x) * 0.5, 0.0);
  vec2 sp = vec2(uSplit * 1.4, 0.0);
  vec3 photo = vec3(texture(uPhoto, puv + sp).r, texture(uPhoto, puv).g, texture(uPhoto, puv - sp).b);
  // mientras la imagen no ha llegado, el panel es del azul de la tarjeta
  photo = mix(vec3(0.05, 0.08, 0.15), photo, uHay);
  vec4 col = vec4(photo, 1.0);
  col.rgb *= 1.0 - vBack * 0.35;
  o = col * inside * shown;
}`;

let cv, gl, prog, vao, nIdx = 0, paralelo = null, U = null, roto = false;
let urls = [], fotos = [], hay = [], aspecto = [];
let W = 0, H = 0, dpr = 1, pw = 0, ph = 0, gap = 0;
let visible = false, running = false, started = false, then = 0, born = Infinity;
const pos = { x: 0, v: 0 }, bend = { x: 0, v: 0 };
const drag = { off: 0, vel: 0, down: false };
const raf = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);

function iniciar(canvas) {
  cv = canvas;
  // sin multimuestreo: las esquinas redondeadas ya salen suavizadas del propio sombreador
  gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true, powerPreference: 'low-power' });
  if (!gl) return false;
  paralelo = gl.getExtension('KHR_parallel_shader_compile');
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  prog = gl.createProgram();
  const vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, 'aPos');
  gl.linkProgram(prog);
  prog._vs = vs; prog._fs = fs;
  const SX = 48, SY = 6;
  const verts = [];
  for (let j = 0; j <= SY; j++) for (let i = 0; i <= SX; i++) verts.push(i / SX - 0.5, j / SY - 0.5);
  const idx = [];
  for (let j = 0; j < SY; j++)
    for (let i = 0; i < SX; i++) {
      const a = j * (SX + 1) + i;
      idx.push(a, a + 1, a + SX + 1, a + 1, a + SX + 2, a + SX + 1);
    }
  nIdx = idx.length;
  vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  fotos = urls.map(() => gl.createTexture());
  hay = urls.map(() => 0);
  aspecto = urls.map(() => 4 / 3);
  return true;
}

// los uniformes se leen cuando el programa ya esta enlazado
function programaListo() {
  if (U) return true;
  if (roto || (paralelo && !gl.getProgramParameter(prog, paralelo.COMPLETION_STATUS_KHR))) return false;
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('arco:', gl.getShaderInfoLog(prog._vs) || gl.getShaderInfoLog(prog._fs) || gl.getProgramInfoLog(prog));
    roto = true;
    postMessage({ t: 'fallo' });
    return false;
  }
  const u = name => gl.getUniformLocation(prog, name);
  U = { view: u('uView'), center: u('uCenter'), size: u('uSize'), bend: u('uBend'), dist: u('uDist'), split: u('uSplit'), reveal: u('uReveal'), photo: u('uPhoto'), radius: u('uRadius'), aspect: u('uPhotoAspect'), par: u('uPar'), hay: u('uHay') };
  return true;
}

// una textura por fotograma: subir varias seguidas alargaba ese fotograma
let subida = Promise.resolve();
const turno = () => (subida = subida.then(() => new Promise(r => raf(r))));
async function traer(url, i) {
  let bm;
  try {
    const r = await fetch(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!r.ok) return;
    bm = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none' });
  } catch { return; }
  await turno();
  if (gl.isContextLost()) { bm.close(); return; }
  aspecto[i] = bm.width / bm.height;
  gl.bindTexture(gl.TEXTURE_2D, fotos[i]);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bm);
  bm.close();
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  hay[i] = 1;
  wake();
}
let cargando = null;
const cargar = () => (cargando ||= Promise.all(urls.map(traer)).then(() => postMessage({ t: 'cargadas' })));

function tam(m) {
  W = m.W; H = m.H; dpr = m.dpr;
  cv.width = Math.max(1, Math.round(W * dpr));
  cv.height = Math.max(1, Math.round(H * dpr));
  ph = Math.min(H * 0.8, W * 0.3);
  pw = ph * (4 / 3);
  gap = Math.max(14, W * 0.018);
}

function frame(now) {
  if (!programaListo()) {
    then = now;
    if (!roto && visible) raf(frame);
    else running = false;
    return;
  }
  const dt = Math.min(0.05, (now - then) / 1000);
  then = now;
  if (!drag.down) {
    // deriva propia: la tira avanza sola aunque el raton este encima; arrastre y scroll se suman
    drag.off += (drag.vel + DERIVA) * dt;
    drag.vel *= Math.exp(-dt * 2.2);
  }
  const goal = drag.off;
  if (!started) { pos.x = goal; started = true; }
  const sub = Math.ceil(dt / 0.008);
  for (let q = 0; q < sub; q++) {
    const h = dt / sub;
    pos.v += (34 * (goal - pos.x) - 2 * Math.sqrt(34) * 0.95 * pos.v) * h;
    pos.x += pos.v * h;
    const target = Math.min(1.4, Math.abs(pos.v) * 0.55);
    bend.v += (28 * (target - bend.x) - 2 * Math.sqrt(28) * 0.8 * bend.v) * h;
    bend.x += bend.v * h;
  }
  const n = urls.length;
  const spl = clamp(pos.v * 0.0022, -0.008, 0.008);
  gl.viewport(0, 0, cv.width, cv.height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(prog);
  gl.bindVertexArray(vao);
  gl.uniform2f(U.view, W, H);
  gl.uniform2f(U.size, pw, ph);
  gl.uniform1f(U.bend, bend.x);
  gl.uniform1f(U.dist, Math.max(900, W * 1.1));
  gl.uniform1f(U.split, spl);
  gl.uniform1i(U.photo, 0);
  gl.uniform1f(U.radius, 14);
  gl.activeTexture(gl.TEXTURE0);
  const since = (performance.now() - born) / 1000;
  const step = pw + gap;
  const base = Math.floor(pos.x);
  const reach = Math.ceil((W / 2 + pw) / step) + 1;
  for (let k = base - reach; k <= base + reach; k++) {
    const i = ((k % n) + n) % n;
    const x = (k - pos.x) * step;
    if (Math.abs(x) > W / 2 + pw) continue;
    const t = clamp((since - 0.15 - ((x + W / 2) / W) * 0.45) / 1.1);
    const rv = 1 - (1 - t) ** 3;
    if (rv <= 0) continue;
    gl.uniform1f(U.reveal, rv);
    gl.uniform1f(U.par, clamp(x / (W * 0.5), -1.4, 1.4));
    gl.uniform1f(U.aspect, aspecto[i]);
    gl.uniform1f(U.hay, hay[i]);
    gl.bindTexture(gl.TEXTURE_2D, fotos[i]);
    gl.uniform2f(U.center, x, 0);
    gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
  }
  // con la deriva siempre hay movimiento: el bucle corre mientras la galeria se ve
  if (visible) raf(frame);
  else running = false;
}
function wake() {
  if (running || !visible || !gl) return;
  running = true;
  then = performance.now();
  raf(frame);
}

onmessage = ({ data: m }) => {
  switch (m.t) {
    case 'init':
      urls = m.fotos;
      if (!iniciar(m.canvas)) { postMessage({ t: 'fallo' }); return; }
      postMessage({ t: 'listo' });
      break;
    case 'tam': tam(m); wake(); break;
    case 'vis':
      visible = m.v;
      if (visible) {
        cargar();
        // la entrada (paneles que suben uno tras otro) empieza al verse, con las imagenes ya pedidas
        if (born === Infinity) born = performance.now() + 120;
      }
      wake();
      break;
    case 'carga': cargar(); break;
    case 'off': drag.vel = 0; drag.off += m.d; wake(); break;
    case 'baja': drag.down = true; drag.vel = 0; wake(); break;
    case 'suelta': drag.down = false; drag.vel = m.vel; wake(); break;
  }
};
