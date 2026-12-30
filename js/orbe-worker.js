// Orbe de la pantalla de carga (MorphOrb) dibujado en un hilo aparte con OffscreenCanvas.
// Mientras la carga trabaja en el hilo principal (encajar pantallas, iniciar secciones, decodificar), el
// orbe sigue moviendose: antes compartia hilo con todo eso y se congelaba en cada tarea larga.
// Mensajes: {canvas, px, t0, escala} al empezar; {px} al cambiar de tamano; {m:[x,y]} con el raton;
// {estado:'listo'} al terminar la carga. Si no hay WebGL responde 'sin-gl' y la pagina pone el disco CSS.
let gl, cv, pinta, px = 0, escala = 1, t0 = 0, estado = 'piensa', pulso = 0, mx = 9, my = 9;
const N = 16;
const mix = (a, b, t) => a + (b - a) * t;
const trail = (put, i0, n, path, head, span, r, taper) => {
  const step = span / (n - 1);
  for (let j = 0; j < n; j++) {
    const k = j / (n - 1), a = path(head - step * j), b = path(head - step * (j + 1)), rr = r * (1 - taper * k);
    put(i0 + j, a[0], a[1], rr, (1.5 - 1.1 * k) * Math.min(1, Math.hypot(a[0] - b[0], a[1] - b[1]) / (rr * 1.77)));
  }
};
const ring = s => [0.4 * Math.cos(s), 0.4 * Math.sin(s)];
const eight = s => { const q = 1 + Math.sin(s) ** 2; return [(0.52 * Math.cos(s)) / q, (0.52 * Math.sin(s) * Math.cos(s)) / q]; };
const FORMAS = [
  (t, e, put) => { put(0, 0, 0, 0.15, 0.85); trail(put, 1, 15, ring, t * 1.3, mix(1.4, 4.6, e), 0.11, 0.15); },
  (t, e, put) => { const sp = mix(0.5, 1.5, e); trail(put, 0, 8, eight, t, sp, 0.12, 0.4); trail(put, 8, 8, eight, t + Math.PI, sp, 0.12, 0.4); },
  (t, e, put) => {
    put(0, 0, 0, 0.14, 0.9);
    for (let k = 0; k < 3; k++) {
      const c = Math.cos(k * Math.PI / 3), s = Math.sin(k * Math.PI / 3);
      const orb = a => [0.46 * Math.cos(a) * c - 0.16 * Math.sin(a) * s, 0.46 * Math.cos(a) * s + 0.16 * Math.sin(a) * c];
      trail(put, 1 + k * 5, 5, orb, t * (1.5 + 0.25 * k) + k * 2.1, mix(0.35, 0.9, e), 0.08, 0.3);
    }
  },
];
// velocidad, energia, ganancia, recogida, reaccion
const EST = { piensa: [1.6, 1, 1.1, 0, 0.15], listo: [0.3, 0, 1.25, 0.8, 0],
  // estados del agente de voz: cada situacion tiene UNA forma fija, sin ciclar. Reposo: anillo lento;
  // conectando: el mismo anillo rapido (indicador de carga); escuchando: el ocho recogido; hablando: las
  // tres orbitas, empujadas por la voz
  reposo: [0.8, 1, 1.1, 0, 0.12], conecta: [3.4, 1, 1.25, 0, 0.3], escucha: [0.7, 0.5, 1.05, 0.25, 0.25], habla: [1.8, 1, 1.2, 0, 0.1] };
// forma fija por estado del agente; la carga (piensa, listo) cambia de forma cada 1,3 s
const FIJA = { reposo: 0, conecta: 0, escucha: 1, habla: 2 };
const COL = [0.106, 0.165, 0.62, 0.169, 0.357, 1, 0.478, 0.663, 1, 0.925, 0.953, 1];

function iniciar() {
  gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return false;
  // WebGL por software (SwiftShader y compania): se avisa a la pagina, que asi no tiene que crear su propio
  // contexto para saberlo (en el hilo principal eso bloqueaba unos 2 s), y el orbe baja de resolucion
  let r = '';
  try { const x = gl.getExtension('WEBGL_debug_renderer_info'); r = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (e) {}
  const soft = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(r);
  postMessage({ soft });
  if (soft) escala = Math.min(escala, 0.55);
  const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.0,1.0);}';
  const FRAG = 'precision mediump float;varying vec2 v;uniform vec4 uB[16];uniform vec3 uC[4];uniform float uT,uGrain,uGlow;' +
    'float field(vec2 p){float f=0.0;for(int i=0;i<16;i++){vec2 q=p-uB[i].xy;f+=uB[i].w*exp(-dot(q,q)/(uB[i].z*uB[i].z));}return f;}' +
    'vec3 ramp(float x){vec3 c=mix(uC[0],uC[1],smoothstep(0.35,0.75,x));c=mix(c,uC[2],smoothstep(0.75,1.15,x));return mix(c,uC[3],smoothstep(1.15,1.7,x));}' +
    'void main(){float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uT)*43758.5453)-0.5;float f=field(v)*(1.0+n*uGrain);' +
    'float a=smoothstep(mix(0.3,0.02,uGlow),0.55,f);gl_FragColor=vec4(ramp(f)*a,a)*smoothstep(1.0,0.85,length(v));}';
  const prog = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.bindAttribLocation(prog, 0, 'a');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const uB = gl.getUniformLocation(prog, 'uB[0]'), uT = gl.getUniformLocation(prog, 'uT');
  gl.uniform3fv(gl.getUniformLocation(prog, 'uC[0]'), new Float32Array(COL));
  gl.uniform1f(gl.getUniformLocation(prog, 'uGrain'), 0.25);
  gl.uniform1f(gl.getUniformLocation(prog, 'uGlow'), 0.7);
  pinta = (b, T) => {
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform4fv(uB, b);
    gl.uniform1f(uT, T % 1);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // calentamiento: el WebGL por software compila el shader en el primer dibujo real, y eso congelaba el
  // orbe hasta 0,7 s justo despues de aparecer. Se dibuja una vez y se lee un pixel (obliga a terminar)
  // antes de avisar a la pagina; mientras tanto se sigue viendo el disco CSS
  pinta(new Float32Array(N * 4), 0);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  return true;
}

const tgt = new Float32Array(N * 4), cur = new Float32Array(N * 4), vel = new Float32Array(N * 4), out = new Float32Array(N * 4);
const P = EST.piensa.slice();
const dts = [], largos = [];
let avisado = false, ph = 0, primero = true, last = 0, sx = 9, sy = 9, vivo = true, parado = false, voz = 0, vozS = 0, fase = 0;
const put = (i, x, y, r, w) => { tgt[i * 4] = x; tgt[i * 4 + 1] = y; tgt[i * 4 + 2] = r; tgt[i * 4 + 3] = w; };
// el reloj del hilo puede ir desfasado del de la pagina: se cuenta desde el primer cuadro
let base = 0;
const cuadro = now => {
  if (!vivo || parado) return;
  requestAnimationFrame(cuadro);
  if (!base) { base = now; last = now; }
  else if (dts.length < 2000) { dts.push(now - last); if (now - last > 80) largos.push([Math.round(last - base), Math.round(now - last)]); }
  const t = now - base;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const ease = r => (primero ? 1 : 1 - Math.exp(-dt * r));
  const E = EST[estado];
  for (let k = 0; k < 5; k++) P[k] += (E[k] - P[k]) * ease(5);
  pulso *= Math.exp(-dt * 3);
  // la voz no sustituye el movimiento: lo acelera y lo hincha mientras suena
  vozS += (voz - vozS) * (1 - Math.exp(-dt * (voz > vozS ? 18 : 6)));
  ph += dt * (P[0] + vozS * 2.4);
  tgt.fill(0);
  // cambia de forma cada 1,3 s: los muelles funden una en otra
  if (primero) fase = t0 / 1300;
  fase += (dt * 1000) / 1300;
  FORMAS[estado in FIJA ? FIJA[estado] : Math.floor(fase) % FORMAS.length](ph, P[1], put);
  for (let i = 0; i < N * 4; i++) {
    if (primero) cur[i] = tgt[i];
    const kk = 90 + 70 * ((i >> 2) / N);
    vel[i] += (kk * (tgt[i] - cur[i]) - 1.3 * Math.sqrt(kk) * vel[i]) * dt;
    cur[i] += vel[i] * dt;
  }
  let total = 0;
  for (let i = 0; i < N; i++) total += Math.max(0, cur[i * 4 + 3]);
  const lv = 0.5 + 0.5 * Math.sin(now / 500);
  const squash = mix(1, Math.min(1, 2.2 / Math.max(total, 0.001)), P[3]);
  const sc = 1 + P[4] * lv * 0.22 + pulso * 0.2 + vozS * 0.3, gain = (P[2] + P[4] * lv * 0.35 + pulso * 0.5 + vozS * 0.7) * squash;
  sx += (mx - sx) * ease(8);
  sy += (my - sy) * ease(8);
  const pull = 0.35 * Math.max(0, 1 - Math.hypot(sx, sy) / 2.2);
  for (let i = 0; i < N; i++) {
    const j = i * 4, x = cur[j] * (1 - P[3]) * sc, y = cur[j + 1] * (1 - P[3]) * sc, dx = sx - x, dy = sy - y;
    const f = pull * Math.exp(-(dx * dx + dy * dy) / 0.6);
    out[j] = x + dx * f;
    out[j + 1] = y + dy * f;
    out[j + 2] = Math.max(0.001, cur[j + 2] * sc * (1 + P[3] * 0.4));
    out[j + 3] = Math.max(0, cur[j + 3]) * gain;
  }
  primero = false;
  const w = Math.max(16, Math.round(px * escala));
  if (cv.width !== w) cv.width = cv.height = w;
  pinta(out, now / 1000);
  if (!avisado) { avisado = true; postMessage('pinta'); }
};

onmessage = ({ data: d }) => {
  // La demo comparte shader y trayectoria circular con la carga. La voz modula la escala del fotograma en el compositor.
  if (d.voz) {
    cv = new OffscreenCanvas(d.px,d.px);
    COL.splice(0,12, .42,.14,.10, .90,.35,.28, 1,.61,.48, 1,.95,.87);
    // Una sola imagen del mismo campo circular sin crear un contexto WebGL en equipos modestos.
    if (!iniciar()) {
      const size = d.px;
      cv = new OffscreenCanvas(size,size);
      const ctx = cv.getContext('2d');
      const img = ctx.createImageData(size,size);
      FORMAS[0](1.8,1,put);
      const smooth = (lo,hi,f) => {
        const x = Math.max(0,Math.min(1,(f-lo)/(hi-lo)));
        return x*x*(3-2*x);
      };
      for (let i=0; i<size*size; i++) {
        const x = ((i%size)+.5)*2/size-1, y = 1-((i/size|0)+.5)*2/size;
        let f = 0;
        for (let j=0;j<64;j+=4) {
          const dist = (x-tgt[j])**2+(y-tgt[j+1])**2;
          f += 1.1*tgt[j+3]*Math.exp(-dist/(tgt[j+2]**2));
        }
        for (let k=0;k<3;k++) {
          let c=mix(COL[k],COL[k+3],smooth(.35,.75,f));
          c=mix(c,COL[k+6],smooth(.75,1.15,f));
          img.data[i*4+k]=255*mix(c,COL[k+9],smooth(1.15,1.7,f));
        }
        img.data[i*4+3]=255*smooth(.02,.55,f);
      }
      ctx.putImageData(img,0,0);
      const bitmap=cv.transferToImageBitmap();
      postMessage({bitmap,static:true},[bitmap]);
      close();
      return;
    }
    const render = level => {
      tgt.fill(0);
      FORMAS[0](1.8 + level * .6, 1, put);
      for (let i=0;i<N;i++) {
        tgt[4*i+2] *= 1 + level*.42;
        tgt[4*i+3] *= 1.1 + level*.55;
      }
      pinta(tgt,0);
      const bitmap = cv.transferToImageBitmap();
      postMessage({bitmap},[bitmap]);
    };
    render(0);
    close();
    return;
  }
  if (d.canvas) {
    cv = d.canvas; px = d.px; escala = d.escala || 1; t0 = d.t0 || 0;
    if (d.col) COL.splice(0, 12, ...d.col);
    if (!iniciar()) { postMessage('sin-gl'); return; }
    requestAnimationFrame(cuadro);
    return;
  }
  if (d.px) px = d.px;
  if (typeof d.v === 'number') voz = Math.max(0, Math.min(1, d.v));
  if (typeof d.pausa === 'boolean' && gl) {
    const antes = parado;
    parado = d.pausa;
    if (antes && !parado && vivo) { last = performance.now(); requestAnimationFrame(cuadro); }
  }
  if (d.m) { mx = d.m[0]; my = d.m[1]; }
  if (d.estado && EST[d.estado]) {
    if (d.estado !== estado && d.estado !== 'listo') pulso = Math.max(pulso, 0.6);
    estado = d.estado;
    if (estado === 'listo') {
      pulso = 1;
      // medida para las pruebas: intervalos entre cuadros mientras duro la carga
      const o = dts.slice().sort((a, b) => a - b);
      if (o.length) postMessage({ cuadros: { n: o.length, med: o[o.length >> 1], p90: o[Math.floor(o.length * 0.9)], max: o[o.length - 1], largos, base: Math.round(performance.timeOrigin + base) } });
    }
  }
  if (d.fin) { vivo = false; const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); close(); }
};
