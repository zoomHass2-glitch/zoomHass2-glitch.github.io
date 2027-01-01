import { raizScroll, encolar } from './cerca.js';
/* Galeria curva de identidades (solo escritorio con WebGL2).
   Port a JS puro del componente ArcGallery: una tira sin fin de piezas que se hincha en el centro cuando se
   mueve y se aplana al parar. Aqui no lleva textos ni enlaces (las identidades van sin credito en pantalla):
   cada panel es solo la imagen con las esquinas redondeadas.
   Avanza sola despacio (tambien con el raton encima) y ademas se mueve con el scroll de la pagina al pasar
   por la pantalla, arrastrando con el raton (con inercia) y con el desplazamiento horizontal del trackpad. El scroll vertical nunca se bloquea.
   Devuelve false si no aplica (movil, sin WebGL2, movimiento reducido): entonces se usa el muro de siempre. */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const DERIVA = 0.11;        // paneles por segundo que avanza la tira sola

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

// Medidas de la tira, iguales en la pagina y en el hilo de dibujo
const medidas = (W, H) => {
  const ph = Math.min(H * 0.8, W * 0.3);
  return { pw: ph * (4 / 3), gap: Math.max(14, W * 0.018) };
};

export function arcoGaleria(wall, items, siFalla) {
  if (!wall || !items.length) return false;
  const desk = matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // sin grafica (WebGL por software) la galeria curva va a pocos fps: design.js lo comprueba antes (window.__glSoftP)
  if (document.documentElement.classList.contains('ligero') || window.__glSoftV) return false;
  if (!desk || reduced) return false;
  // Con OffscreenCanvas todo el WebGL vive en un hilo aparte (app/arco-worker.js): crear el contexto, preguntar
  // por extensiones y compilar esperan a la grafica, y en la pagina eso congelaba la portada varios segundos
  if (typeof OffscreenCanvas !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype) {
    try { return enHilo(wall, items, siFalla); } catch (e) { console.warn('arco: sin hilo aparte', e); }
  }
  const el = document.createElement('canvas');
  // sin multimuestreo: las esquinas redondeadas ya salen suavizadas del propio sombreador (distancia con
  // smoothstep), y el MSAA cuadruplicaba la memoria y el relleno del lienzo en la grafica integrada
  const gl = el.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true, powerPreference: 'low-power' });
  if (!gl) return false;
  // compilar y enlazar sin esperar: preguntar por el resultado (o por un atributo o uniforme) antes de que la
  // grafica termine bloquea el hilo principal; con la grafica ocupada se midieron 5 s en un portatil Intel HD 520
  const paralelo = gl.getExtension('KHR_parallel_shader_compile');

  wall.classList.add('arc');
  wall.innerHTML = '';
  el.className = 'arc-cv';
  el.setAttribute('aria-hidden', 'true');
  wall.append(el);
  const lista = document.createElement('ul');
  lista.className = 'sr-only';
  lista.innerHTML = items.map(it => `<li>${it.alt.replace(/[<&]/g, '')}</li>`).join('');
  wall.append(lista);
  const n = items.length;

  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  const vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  // el atributo va fijo en la posicion 0: asi no hay que preguntar por el tras enlazar
  gl.bindAttribLocation(prog, 0, 'aPos');
  gl.linkProgram(prog);
  const SX = 48, SY = 6;
  const verts = [];
  for (let j = 0; j <= SY; j++) for (let i = 0; i <= SX; i++) verts.push(i / SX - 0.5, j / SY - 0.5);
  const idx = [];
  for (let j = 0; j < SY; j++)
    for (let i = 0; i < SX; i++) {
      const a = j * (SX + 1) + i;
      idx.push(a, a + 1, a + SX + 1, a + 1, a + SX + 2, a + SX + 1);
    }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  // los uniformes se leen cuando el programa ya esta enlazado (sin extension, al primer fotograma)
  let U = null, roto = false;
  const programaListo = () => {
    if (U) return true;
    if (roto || (paralelo && !gl.getProgramParameter(prog, paralelo.COMPLETION_STATUS_KHR))) return false;
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('arco:', gl.getShaderInfoLog(vs) || gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog));
      roto = true;
      return false;
    }
    const u = name => gl.getUniformLocation(prog, name);
    U = { view: u('uView'), center: u('uCenter'), size: u('uSize'), bend: u('uBend'), dist: u('uDist'), split: u('uSplit'), reveal: u('uReveal'), photo: u('uPhoto'), radius: u('uRadius'), aspect: u('uPhotoAspect'), par: u('uPar'), hay: u('uHay') };
    return true;
  };

  const fotos = items.map(() => gl.createTexture());
  const hay = items.map(() => 0);
  const aspecto = items.map(() => 4 / 3);
  let subida = Promise.resolve();
  const turnoTextura = () => (subida = subida.then(() => new Promise(r => requestAnimationFrame(r))));
  // Las fotos llegan ya al tamano de la textura (design.js pide el tamano al CDN) y se decodifican fuera del
  // hilo principal: createImageBitmap sobre el archivo descargado. Antes se decodificaba y se reducia una
  // <img> de 1600 px con calidad alta, y eso corre en el hilo principal: de 0,7 a 2,3 s por foto en un portatil
  // con la pagina recien abierta. Donde no hay fetch con CORS queda la <img> de siempre.
  const subir = (i, fuente, w, h) => {
    if (gl.isContextLost()) return;
    aspecto[i] = w / h;
    gl.bindTexture(gl.TEXTURE_2D, fotos[i]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    hay[i] = 1;
    wake();
  };
  const conImg = (i, url) => new Promise(fin => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.onload = async () => {
      await img.decode?.().catch(() => {});
      await turnoTextura();
      subir(i, img, img.naturalWidth, img.naturalHeight);
      fin();
    };
    img.onerror = () => fin();
    img.src = url;
  });
  const traer = async (it, i) => {
    let bitmap = null;
    try {
      const r = await fetch(it.img, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!r.ok) throw 0;
      bitmap = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none' });
    } catch { return conImg(i, it.img); }
    await turnoTextura();
    subir(i, bitmap, bitmap.width, bitmap.height);
    bitmap.close();
  };
  let cargadas = null;
  const cargar = () => (cargadas ||= Promise.all(items.map(traer)));
  // las fotos entran en la cola de carga: ya estan cuando la galeria aparece
  encolar(wall, () => cargar());

  let W = 0, H = 0, dpr = 1, pw = 0, ph = 0, gap = 0;
  const layout = () => {
    // el lienzo se mide sin el zoom con el que deck.js encaja la pantalla: en pixeles CSS de la caja
    W = wall.clientWidth;
    H = wall.clientHeight;
    const z = wall.currentCSSZoom || 1;
    // 1,5 de densidad como maximo: en una pantalla al 200 % el lienzo de 2 la pasaba de los 2 megapixeles
    // que se repintan en cada fotograma, y las fotos en movimiento no ganan nitidez visible
    dpr = Math.min(1.5, (devicePixelRatio || 1) * z);
    el.width = Math.max(1, Math.round(W * dpr));
    el.height = Math.max(1, Math.round(H * dpr));
    ({ pw, gap } = medidas(W, H));
    ph = pw * 0.75;
  };

  let raf = 0, then = performance.now(), started = false, running = false, visible = false;
  const pos = { x: 0, v: 0 };
  const bend = { x: 0, v: 0 };
  const drag = { off: 0, vel: 0, down: false, x: 0, t: 0, v: 0, moved: 0, id: -1 };
  let born = Infinity;

  const frame = now => {
    // hasta que el programa este enlazado no se dibuja: se vuelve a mirar en el fotograma siguiente
    if (!programaListo()) {
      if (roto || !visible) running = false;
      else raf = requestAnimationFrame(frame);
      then = now;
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
    const spl = clamp(pos.v * 0.0022, -0.008, 0.008);
    gl.viewport(0, 0, el.width, el.height);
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
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }
    // con la deriva siempre hay movimiento: el bucle corre mientras la galeria se ve
    if (visible) raf = requestAnimationFrame(frame);
    else running = false;
  };
  const wake = () => {
    if (running || !visible) return;
    running = true;
    then = performance.now();
    raf = requestAnimationFrame(frame);
  };

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) {
      cargar();
      if (born === Infinity) {
        layout();
        // la entrada (paneles que suben uno tras otro) empieza al verse, con las imagenes ya pedidas
        born = performance.now() + 120;
      }
    }
    wake();
  }, { root: raizScroll(wall), rootMargin: '200px 0px' }).observe(wall);

  let timer = 0;
  new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => { layout(); wake(); }, 80);
  }).observe(wall);
  layout();

  // el scroll de la pagina mueve la tira mientras la pantalla esta a la vista (sin bloquearlo)
  const tira = wall.closest('.tira-unica') || document.scrollingElement;
  let ultY = tira.scrollTop;
  (tira === document.scrollingElement ? window : tira).addEventListener('scroll', () => {
    const y = tira.scrollTop, d = y - ultY;
    ultY = y;
    if (!visible || drag.down) return;
    drag.vel = 0;
    drag.off += (d / Math.max(1, pw + gap)) * 0.9;
    wake();
  }, { passive: true });
  // trackpad o rueda horizontal (o mayusculas + rueda): mueve la tira y solo entonces se bloquea
  wall.addEventListener('wheel', e => {
    const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
    if (Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? W : 1;
    drag.vel = 0;
    drag.off += ((dx * unit) / Math.max(1, pw + gap)) * 0.9;
    wake();
  }, { passive: false });
  wall.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag.down = true;
    drag.id = e.pointerId;
    drag.x = e.clientX;
    drag.t = performance.now();
    drag.v = 0;
    drag.vel = 0;
    drag.moved = 0;
    wall.classList.add('arrastra');
    wake();
  });
  wall.addEventListener('pointermove', e => {
    if (!drag.down || e.pointerId !== drag.id) return;
    const now = performance.now();
    const z = wall.currentCSSZoom || 1;
    const dx = (e.clientX - drag.x) / z;
    drag.moved += Math.abs(dx);
    if (drag.moved > 6 && !wall.hasPointerCapture(e.pointerId)) wall.setPointerCapture(e.pointerId);
    const step = Math.max(1, pw + gap);
    drag.off -= dx / step;
    const v = -dx / step / Math.max(0.008, (now - drag.t) / 1000);
    drag.v += (v - drag.v) * 0.35;
    drag.x = e.clientX;
    drag.t = now;
  });
  const suelta = e => {
    if (!drag.down || e.pointerId !== drag.id) return;
    drag.down = false;
    drag.vel = clamp(drag.v, -6, 6);
    wall.classList.remove('arrastra');
    wake();
  };
  wall.addEventListener('pointerup', suelta);
  wall.addEventListener('pointercancel', suelta);
  return true;
}

// La pagina solo mide, escucha el scroll y el raton y manda al hilo lo que tiene que mover
function enHilo(wall, items, siFalla) {
  const el = document.createElement('canvas');
  el.className = 'arc-cv';
  el.setAttribute('aria-hidden', 'true');
  const off = el.transferControlToOffscreen();
  const w = new Worker(new URL('../app/arco-worker.js?v=1', import.meta.url));
  let caido = false;
  const caer = () => {
    if (caido) return;
    caido = true;
    w.terminate();
    wall.classList.remove('arc', 'arrastra');
    wall.innerHTML = '';
    siFalla?.();
  };
  w.onerror = caer;
  w.onmessage = ({ data }) => { if (data.t === 'fallo') caer(); };
  w.postMessage({ t: 'init', canvas: off, fotos: items.map(it => it.img) }, [off]);

  wall.classList.add('arc');
  wall.innerHTML = '';
  wall.append(el);
  const lista = document.createElement('ul');
  lista.className = 'sr-only';
  lista.innerHTML = items.map(it => `<li>${it.alt.replace(/[<&]/g, '')}</li>`).join('');
  wall.append(lista);

  let W = 0, pw = 1, gap = 0, visible = false;
  const layout = () => {
    W = wall.clientWidth;
    const H = wall.clientHeight;
    ({ pw, gap } = medidas(W, H));
    // 1,5 de densidad como maximo: mas no se ve en fotos en movimiento y cuesta relleno en la grafica integrada
    const dpr = Math.min(1.5, (devicePixelRatio || 1) * (wall.currentCSSZoom || 1));
    if (!caido) w.postMessage({ t: 'tam', W, H, dpr });
  };
  const manda = m => { if (!caido) w.postMessage(m); };
  layout();
  // las fotos se piden con la cola de carga, como el resto de la portada
  encolar(wall, () => manda({ t: 'carga' }));
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) layout();
    manda({ t: 'vis', v: visible });
  }, { root: raizScroll(wall), rootMargin: '200px 0px' }).observe(wall);
  let timer = 0;
  new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(layout, 80); }).observe(wall);

  const paso = () => Math.max(1, pw + gap);
  const tira = wall.closest('.tira-unica') || document.scrollingElement;
  let ultY = tira.scrollTop, abajo = false;
  (tira === document.scrollingElement ? window : tira).addEventListener('scroll', () => {
    const y = tira.scrollTop, d = y - ultY;
    ultY = y;
    if (!visible || abajo) return;
    manda({ t: 'off', d: (d / paso()) * 0.9 });
  }, { passive: true });
  wall.addEventListener('wheel', e => {
    const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
    if (Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? W : 1;
    manda({ t: 'off', d: ((dx * unit) / paso()) * 0.9 });
  }, { passive: false });
  const drag = { x: 0, t: 0, v: 0, moved: 0, id: -1 };
  wall.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    abajo = true;
    Object.assign(drag, { id: e.pointerId, x: e.clientX, t: performance.now(), v: 0, moved: 0 });
    wall.classList.add('arrastra');
    manda({ t: 'baja' });
  });
  wall.addEventListener('pointermove', e => {
    if (!abajo || e.pointerId !== drag.id) return;
    const now = performance.now();
    const dx = (e.clientX - drag.x) / (wall.currentCSSZoom || 1);
    drag.moved += Math.abs(dx);
    if (drag.moved > 6 && !wall.hasPointerCapture(e.pointerId)) wall.setPointerCapture(e.pointerId);
    manda({ t: 'off', d: -dx / paso() });
    const v = -dx / paso() / Math.max(0.008, (now - drag.t) / 1000);
    drag.v += (v - drag.v) * 0.35;
    drag.x = e.clientX;
    drag.t = now;
  });
  const suelta = e => {
    if (!abajo || e.pointerId !== drag.id) return;
    abajo = false;
    wall.classList.remove('arrastra');
    manda({ t: 'suelta', vel: clamp(drag.v, -6, 6) });
  };
  wall.addEventListener('pointerup', suelta);
  wall.addEventListener('pointercancel', suelta);
  return true;
}
