import { alAcabarResize } from './quieto.js';
// Fondo propio para cada pantalla del deck: "shaders" calculados en la CPU sobre un canvas 2D
// pequeno (unos 128 px de ancho) que el navegador amplia a toda la pantalla. Las familias salen de
// la galeria de shaders de 21st.dev (seda, aurora, campo de flujo, ondas, vidrio acanalado, matriz
// LED, causticas, malla, orbe, humo y cortina laser), reescritas como funciones de campo: cada
// pixel da un valor de 0 a 1 que se pinta con la paleta de la seccion.
// Sin WebGL, sin filtros: solo se calcula la pantalla activa, a 30 imagenes por segundo, y con
// movimiento reducido se pinta una sola imagen fija.

import { FONDOS_VIDEO } from './fondos-videos.js';
import { encolar, esperaMedia } from './cerca.js';

const { sin, cos, exp, abs, sqrt, min, max } = Math;
// ?vivo calcula los fondos en el navegador (como antes); ?grabar ademas expone el pintor para
// herramientas/grabar/fondos.cjs, que los graba como video en bucle
const VIVO = /[?&](vivo|grabar)/.test(location.search);
// Sin grafica (compositor por software) el muro va como foto fija del mismo video. El video mide 7 pantallas
// de alto, el navegador lo pone en su propia capa y tiene que separar en otra capa todo lo que pasa por
// encima; el compositor por software no llega: 14 imagenes por segundo al desplazar y paradas de hasta
// 4,7 s, medidas a CPU x4. Con la foto el muro se pinta con el contenido. ?muro=video o ?muro=foto lo fuerzan.
// La foto es el primer fotograma de cada video (assets/video/fondos/*.webp): si se vuelve a grabar un muro,
// hay que sacarla otra vez (ffmpeg -i X.mp4 -frames:v 1 -c:v libwebp -quality 88 X.webp).
const MURO = (location.search.match(/[?&]muro=(foto|video)/) || [])[1] || '';
// sin respuesta en 6 s se queda el video (la deteccion por software tarda unos 2 s)
const sinGrafica = () => MURO ? Promise.resolve(MURO === 'foto') : Promise.race([
  window.detectarGrafica?.() || false, new Promise(r => setTimeout(r, 6000, false)),
]);
const sat = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = v => v * v * (3 - 2 * v);

/* ---------- Familias: (x, y, t, a) devuelven 0..1. x va de 0 a a (proporcion), y de 0 a 1 ---------- */
const FAM = {
  // seda: pliegues de raso que se doblan despacio
  silk(x, y, t) {
    const a = sin(x * 2.1 + sin(y * 3.0 + t * 0.21) * 1.7 + t * 0.09);
    const b = sin((x * 0.8 - y * 1.1) * 2.4 + sin(x * 1.7 - t * 0.16) * 1.3);
    const v = smooth(0.5 + 0.5 * sin((a + b) * 1.9));
    return v * v * (0.35 + 0.65 * y);
  },
  // aurora: cortinas de luz en la mitad superior
  aurora(x, y, t) {
    const c = 0.34 + 0.1 * sin(x * 1.9 + t * 0.22) + 0.045 * sin(x * 6.3 - t * 0.37);
    const d = y - c;
    const band = exp(-d * d * (d > 0 ? 9 : 70));
    const rays = 0.55 + 0.45 * sin(x * 11 + sin(x * 3 + t * 0.3) * 2 + t * 0.4);
    return sat(band * (0.45 + 0.55 * rays) * 0.95);
  },
  // campo de flujo: lineas paralelas que ondulan
  flow(x, y, t) {
    const w = y + 0.12 * sin(x * 2.6 + t * 0.28) + 0.06 * sin(x * 6.1 - t * 0.21 + y * 3);
    const s = 0.5 + 0.5 * sin(w * 46);
    const env = 0.25 + 0.75 * smooth(sat(1 - abs(y - 0.62) * 1.7));
    return s ** 10 * env;
  },
  // ondas electricas: dos bandas que se cruzan
  waves(x, y, t) {
    const d1 = y - 0.58 - 0.17 * sin(x * 2.3 + t * 0.35);
    const d2 = y - 0.62 - 0.13 * sin(x * 3.1 - t * 0.27 + 1.4);
    return sat(exp(-d1 * d1 * 140) * 0.95 + exp(-d2 * d2 * 260) * 0.6 + exp(-d1 * d1 * 9) * 0.22);
  },
  // malla a la deriva: manchas grandes y suaves (la usa tambien el vidrio acanalado)
  mesh(x, y, t) {
    const a = sin(x * 1.3 + t * 0.12) + sin(y * 2.2 - t * 0.09) + sin((x + y) * 1.1 + t * 0.07);
    return smooth(sat(0.5 + a * 0.22)) * (0.4 + 0.6 * y);
  },
  // causticas: la red de luz del fondo de una piscina
  caustics(x, y, t) {
    const px = x * 7, py = y * 7;
    const c = sin(px + sin(py * 0.9 + t * 0.5) * 1.4) * sin(py + sin(px * 0.8 - t * 0.4) * 1.4);
    const v = 1 - abs(c);
    return v ** 9 * (0.35 + 0.65 * (1 - y));
  },
  // orbe: un brillo esferico que respira, con su aro
  orb(x, y, t, a) {
    const cx = a * 0.72 + 0.05 * sin(t * 0.21), cy = 0.48 + 0.05 * cos(t * 0.17);
    const r = sqrt((x - cx) ** 2 + (y - cy) ** 2);
    const R = 0.33 + 0.012 * sin(t * 0.6);
    const ring = exp(-((r - R) ** 2) * 900);
    const glow = exp(-r * r * 7) * 0.75;
    const sheen = r < R ? (0.5 + 0.5 * sin((x - cx) * 9 + (y - cy) * 6 + t * 0.4)) * 0.35 * (1 - r / R) : 0;
    return sat(ring * 0.9 + glow + sheen);
  },
  // humo: varias capas de ruido de senos que suben
  smoke(x, y, t) {
    let v = 0, f = 1.4, amp = 0.5;
    let px = x, py = y + t * 0.05;
    for (let i = 0; i < 3; i++) {
      v += amp * (0.5 + 0.5 * sin(px * f * 2.3 + sin(py * f * 1.7 + t * 0.13 * (i + 1)) * 1.6));
      const q = px;
      px = px * 0.8 - py * 0.6 + 1.7;
      py = q * 0.6 + py * 0.8 + 0.9;
      f *= 1.9; amp *= 0.5;
    }
    return smooth(sat((v - 0.35) * 1.6)) * (0.25 + 0.75 * y);
  },
  // cortina laser: haces verticales que barren
  laser(x, y, t, a) {
    let v = 0;
    for (let k = 0; k < 6; k++) {
      const bx = a * (0.08 + 0.17 * k) + 0.06 * sin(t * (0.3 + k * 0.07) + k * 2.1);
      const d = x - bx;
      v += exp(-d * d * 2600) * (0.6 + 0.4 * sin(y * 5 + t * 0.6 + k));
      v += exp(-d * d * 60) * 0.06;
    }
    return sat(v * (0.25 + 0.75 * y));
  },
};
// vidrio acanalado y matriz LED: campo suave debajo y una capa CSS fija encima (estrias o puntos)
FAM.fluted = FAM.mesh;
// la cortina laser es separable: los haces dependen solo de x y el brillo solo de y. Se calcula por
// columnas y filas y cada pixel solo multiplica (de 17 ms a menos de 1 ms por imagen)
FAM.laser.grid = (cols, rows, t, a, out) => {
  const K = 6, A = new Float32Array(K * cols), B = new Float32Array(cols), S = new Float32Array(K * rows), Y = new Float32Array(rows);
  for (let i = 0; i < cols; i++) {
    const x = (i / (cols - 1)) * a;
    for (let k = 0; k < K; k++) {
      const d = x - (a * (0.08 + 0.17 * k) + 0.06 * sin(t * (0.3 + k * 0.07) + k * 2.1));
      A[k * cols + i] = exp(-d * d * 2600);
      B[i] += exp(-d * d * 60) * 0.06;
    }
  }
  for (let j = 0; j < rows; j++) {
    const y = j / (rows - 1);
    Y[j] = 0.25 + 0.75 * y;
    for (let k = 0; k < K; k++) S[k * rows + j] = 0.6 + 0.4 * sin(y * 5 + t * 0.6 + k);
  }
  let o = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    let v = B[i];
    for (let k = 0; k < K; k++) v += A[k * cols + i] * S[k * rows + j];
    out[o++] = sat(v * Y[j]);
  }
};
// el humo es el mas caro y el mas lento: basta con 15 imagenes por segundo
FAM.smoke.every = 2;
// 1.2: el mismo campo de ondas de 1.1 visto a traves de la matriz de puntos (misma semilla: al cruzar
// la frontera las ondas no cambian, solo aparecen los puntos)
FAM.puntos = FAM.waves;
// muro de la seccion 02: un solo lienzo tan alto como el tramo, que se desplaza con el contenido.
// y va en pantallas (0 arriba, N abajo): seda, haces y manchas cambian de sitio y de peso a lo largo
FAM.muro = (x, y, t, a) => {
  const m = sin(x * 1.3 + t * 0.12 + y * 0.4) + sin(y * 2.2 - t * 0.09) + sin((x + y) * 1.1 + t * 0.07);
  let v = smooth(sat(0.5 + m * 0.2)) * 0.5;
  const ws = 0.5 + 0.5 * sin(y * 1.3 + 0.6);
  const s = sin(x * 2.1 + sin(y * 3.0 + t * 0.21) * 1.7 + t * 0.09) + sin((x * 0.8 - y * 1.1) * 2.4 + sin(x * 1.7 - t * 0.16) * 1.3);
  const f = smooth(0.5 + 0.5 * sin(s * 1.9));
  v += ws * ws * f * f * 0.55;
  const d = x - a * (0.5 + 0.4 * sin(y * 0.75 + 2.1 + t * 0.05));
  v += exp(-d * d * 14) * (0.5 + 0.5 * sin(y * 1.7 - t * 0.3)) * 0.42;
  const e = x - a * (0.5 + 0.42 * sin(y * 1.1 + 4.4 - t * 0.04));
  v += exp(-e * e * 40) * (0.5 + 0.5 * cos(y * 2.3 + t * 0.25)) * 0.3 * (1 - ws);
  return sat(v);
};
const CAPA_OV = { fluted: 'fluted', led: 'led', puntos: 'led', muro: 'fluted' };
FAM.led = (x, y, t) => {
  const d = y - 0.55 - 0.2 * sin(x * 2.1 + t * 0.32);
  return sat(exp(-d * d * 16) * (0.55 + 0.45 * sin(x * 4 - t * 0.5)));
};

/* ---------- Paletas por seccion: del fondo casi negro al color de la seccion ---------- */
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const PAL = {
  auto: ['#07070b', '#1a0a09', '#6a241b', '#e65a48', '#ffc2b0'],
  design: ['#08060c', '#1f0718', '#6e1050', '#ff2ea6', '#ffe58a'],
  gold: ['#070606', '#1b1307', '#5e3f0c', '#d9a43a', '#fff1c9'],
  chrome: ['#060609', '#121218', '#3a3a46', '#a9adbd', '#ffffff'],
  web: ['#040704', '#0a1406', '#24390a', '#6a8c00', '#cfe88a'],
  mint: ['#040807', '#061a14', '#0b4a39', '#00d18e', '#c9ffe9'],
  video: ['#05060c', '#07112a', '#123a8c', '#2b6bff', '#b8f6ff'],
  cyan: ['#04080b', '#051923', '#06495c', '#00c9e0', '#d6fbff'],
  mix: ['#07070b', '#160a1c', '#4a1240', '#ff2ea6', '#c8ff00'],
};
function lut(stops) {
  const cs = stops.map(hex);
  const out = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const p = (i / 255) * (cs.length - 1);
    const k = Math.min(cs.length - 2, Math.floor(p));
    const f = p - k;
    for (let c = 0; c < 3; c++) out[i * 3 + c] = cs[k][c] + (cs[k + 1][c] - cs[k][c]) * f;
  }
  return out;
}
const LUTS = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, lut(v)]));

/* ---------- Motor ---------- */
export function fondos({ reduce }) {
  // tira unica: un fondo por tramo, fundido con el vecino en la frontera (ver tramos)
  const tira = document.querySelector('.tira-unica');
  if (tira) return tramos({ tira, reduce });
  const items = [];
  for (const s of document.querySelectorAll('.scr[data-sh]')) {
    const fam = FAM[s.dataset.sh];
    if (!fam) continue;
    const cv = document.createElement('canvas');
    cv.className = 'scr-sh';
    cv.setAttribute('aria-hidden', 'true');
    const veil = s.querySelector(':scope > .scr-veil');
    if (veil) veil.after(cv); else s.prepend(cv);
    let ov = null;
    if (s.dataset.sh === 'fluted' || s.dataset.sh === 'led') {
      ov = document.createElement('i');
      ov.className = `scr-ov scr-ov--${s.dataset.sh}`;
      ov.setAttribute('aria-hidden', 'true');
      cv.after(ov);
    }
    items.push({ s, cv, g: cv.getContext('2d', { alpha: false }), fam, lut: LUTS[s.dataset.pal] || LUTS.auto, gain: parseFloat(s.dataset.gain || '1'), img: null, drawn: false, seed: items.length * 13.7 });
  }
  if (!items.length) return { stop() {} };

  let cols = 0, rows = 0;
  const size = () => {
    const W = innerWidth, H = innerHeight;
    cols = W < 700 ? 64 : W < 1300 ? 112 : 128;
    rows = Math.max(24, Math.round((cols * H) / W));
    for (const it of items) {
      it.cv.width = cols;
      it.cv.height = rows;
      it.img = it.g.createImageData(cols, rows);
      it.drawn = false;
    }
  };
  size();

  let buf = null;
  // muro: solo se recalculan las filas que caen en la ventana (y un margen); el resto guarda su ultima imagen
  const pintarMuro = (it, t, todo) => {
    const R = it.filas, d = it.img.data, L = it.lut, a = cols / rows, f = it.fam, gain = it.gain, tt = t + it.seed;
    const alto = (it.b - it.a) / H, per = (it.b - it.a) / R;
    let j0 = 0, j1 = R;
    if (!todo && it.drawn) { j0 = Math.max(0, Math.floor((st - it.a) / per) - 2); j1 = Math.min(R, Math.ceil((st + H - it.a) / per) + 2); }
    if (j1 <= j0) return;
    let o = j0 * cols * 4;
    for (let j = j0; j < j1; j++) {
      const y = (j / (R - 1)) * alto;
      for (let i = 0; i < cols; i++, o += 4) {
        const v = f((i / (cols - 1)) * a, y, tt, a) * gain;
        const k = (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0) * 3;
        d[o] = L[k]; d[o + 1] = L[k + 1]; d[o + 2] = L[k + 2]; d[o + 3] = 255;
      }
    }
    it.g.putImageData(it.img, 0, 0, 0, j0, cols, j1 - j0);
    if (!it.drawn) { it.drawn = true; it.cv.classList.add('on'); }
  };
  const paint = (it, t, todo) => {
    if (it.muro) return pintarMuro(it, t, todo);
    const d = it.img.data, L = it.lut, a = cols / rows, f = it.fam, gain = it.gain;
    const tt = t + it.seed;
    let o = 0;
    if (f.grid) {
      if (!buf || buf.length !== cols * rows) buf = new Float32Array(cols * rows);
      f.grid(cols, rows, tt, a, buf);
      for (let n = 0; n < buf.length; n++, o += 4) {
        const v = buf[n] * gain;
        const k = (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0) * 3;
        d[o] = L[k]; d[o + 1] = L[k + 1]; d[o + 2] = L[k + 2]; d[o + 3] = 255;
      }
    } else for (let j = 0; j < rows; j++) {
      const y = j / (rows - 1);
      for (let i = 0; i < cols; i++) {
        const x = (i / (cols - 1)) * a;
        const v = f(x, y, tt, a) * gain;
        const k = (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0) * 3;
        d[o] = L[k]; d[o + 1] = L[k + 1]; d[o + 2] = L[k + 2]; d[o + 3] = 255;
        o += 4;
      }
    }
    it.g.putImageData(it.img, 0, 0);
    if (!it.drawn) { it.drawn = true; it.cv.classList.add('on'); }
  };

  let raf = 0, last = 0, frame = 0, t0 = performance.now();
  const active = () => items.filter(it => it.s.classList.contains('is-on') || it.s.classList.contains('is-revealing'));
  const tick = now => {
    raf = requestAnimationFrame(tick);
    if (now - last < 33) return; // 30 imagenes por segundo bastan para un fondo lento
    last = now;
    const t = (now - t0) / 1000;
    frame++;
    for (const it of active()) if (!it.drawn || frame % (it.fam.every || 1) === 0) paint(it, t);
  };
  const still = () => { for (const it of active()) if (!it.drawn || it.s.classList.contains('is-revealing')) paint(it, 7); };
  // con movimiento reducido: una imagen fija al entrar en cada pantalla
  const mo = new MutationObserver(() => { if (reduce.matches) still(); });
  items.forEach(it => mo.observe(it.s, { attributes: true, attributeFilter: ['class'] }));
  const sync = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (reduce.matches) { still(); return; }
    if (!document.hidden) raf = requestAnimationFrame(tick);
  };
  alAcabarResize(() => { size(); if (reduce.matches) still(); });
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', sync);
  sync();
  return { stop() { cancelAnimationFrame(raf); mo.disconnect(); } };
}

/* ---------- Tira unica: fondos por tramos con fronteras fundidas ----------
   Las pantallas seguidas con el mismo fondo forman un tramo con una sola capa. La capa va dentro de la
   tira (se desplaza con ella) y lleva el lienzo pegado a la ventana (sticky) mientras dura el tramo.
   En cada frontera la capa siguiente, que se pinta encima, aparece con una mascara en degradado a lo
   largo de 2F px centrados en el borde; la anterior sigue entera debajo hasta que la tapa del todo, asi
   el fondo nunca pasa por negro. Si al otro lado no hay fondo propio, la capa se desvanece sobre las
   ondas del fondo general. Sin filtros: la mascara es estatica y el lienzo es pequeno. */
function tramos({ tira, reduce }) {
  const scrs = [...tira.querySelectorAll('.scr')];
  const clave = s => (s.dataset.sh && FAM[s.dataset.sh] ? [s.dataset.sh, s.dataset.pal || 'auto', s.dataset.gain || '1', getComputedStyle(s).getPropertyValue('--sh-o').trim()].join('|') : '');
  const lista = [];
  for (const s of scrs) {
    const k = clave(s), ult = lista[lista.length - 1];
    if (ult && ult.k === k) ult.scrs.push(s);
    else lista.push({ k, scrs: [s] });
  }
  const items = [];
  const frag = document.createDocumentFragment();
  lista.forEach((tr, n) => {
    if (!tr.k) return;
    const s = tr.scrs[0];
    const capa = frag.appendChild(document.createElement('div'));
    capa.className = 'fondo-tramo';
    if (s.dataset.pal === 'auto' && s.hasAttribute('data-muro')) capa.dataset.muroAuto = '';
    capa.setAttribute('aria-hidden', 'true');
    const vista = capa.appendChild(document.createElement('div'));
    vista.className = 'fondo-vista';
    // grabado: un video en bucle de 20 s (horizontal y vertical) que el navegador solo decodifica
    const muro = s.hasAttribute('data-muro');
    if (muro) capa.classList.add('fondo-muro');
    // el muro tambien va grabado: un video alto (rec.s pantallas) que se desplaza con el contenido
    const rec = !VIVO && FONDOS_VIDEO[`${tr.k}|${n}`];
    let cv, vid = null;
    if (rec) {
      cv = vid = vista.appendChild(document.createElement('video'));
      vid.muted = vid.loop = vid.playsInline = true;
      vid.preload = 'none';
      vid.disablePictureInPicture = true;
      vid.addEventListener('loadeddata', () => vid.classList.add('on'));
    } else cv = vista.appendChild(document.createElement('canvas'));
    const o = parseFloat(getComputedStyle(s).getPropertyValue('--sh-o'));
    cv.style.setProperty('--o', Number.isFinite(o) ? o : 0.9);
    const ov = CAPA_OV[s.dataset.sh];
    if (ov) vista.appendChild(document.createElement('i')).className = `scr-ov scr-ov--${ov}`;
    items.push({
      tr, n, rec, vid, capa, vista, cv, g: vid ? null : cv.getContext('2d', { alpha: false }), fam: FAM[s.dataset.sh], lut: LUTS[s.dataset.pal] || LUTS.auto,
      gain: parseFloat(s.dataset.gain || '1'), seed: s.dataset.seed ? parseFloat(s.dataset.seed) : n * 13.7, grupo: s.dataset.seed || '',
      img: null, drawn: false, a: 0, b: 0, al: 0, r: -1, muro,
      sigue: !!lista[n + 1]?.k,
    });
  });
  if (!items.length) return { stop() {} };
  // vecinos de un muro: la capa fija de antes no se funde (el muro la tapa con un borde duro) y la de
  // despues ya esta entera debajo cuando el muro se va
  items.forEach((it, k) => {
    it.antesMuro = !!items[k + 1]?.muro && items[k + 1].n === it.n + 1;
    it.trasMuro = !!items[k - 1]?.muro && items[k - 1].n === it.n - 1;
    // entre dos muros seguidos (02 y 03, 03 y 04, 04 y 05) la frontera se funde: el de abajo empieza E px
    // antes y aparece con un degradado, y el de arriba se alarga E px y se desvanece en la misma franja
    // (fundido cruzado: los muros pintan al 90 %, y un borde opaco debajo se veria como una linea)
    it.funde = it.muro && it.trasMuro && items[k - 1].muro;
    it.alarga = it.muro && it.antesMuro;
    if (it.funde) it.capa.classList.add('funde');
    if (it.alarga) it.capa.classList.add('alarga');
  });
  tira.prepend(frag);

  let cols = 0, rows = 0, H = tira.clientHeight;
  const size = () => {
    const W = tira.clientWidth || innerWidth;
    H = tira.clientHeight || innerHeight;
    cols = W < 700 ? 64 : W < 1300 ? 112 : 128;
    rows = Math.max(24, Math.round((cols * H) / W));
    for (const it of items) {
      if (it.vid) continue;
      if (it.muro) { it.filas = 0; continue; }
      it.cv.width = cols;
      it.cv.height = rows;
      it.img = it.g.createImageData(cols, rows);
      it.drawn = false;
      it.cv.classList.remove('on');
    }
  };
  // video: se carga al acercarse, suena (sin audio) solo mientras se ve y cambia de archivo al girar el movil
  const vertical = matchMedia('(orientation: portrait)');
  let decidido = false;
  const fuente = it => {
    if (it.foto) return fotoSrc(it);
    if (!it.cargado) return;
    const src = new URL(vertical.matches ? it.rec.v : it.rec.h, location.href).href;
    if (it.vid.src !== src) { it.vid.classList.remove('on'); it.vid.src = src; }
  };
  const gestionar = it => {
    // el muro no pide su video hasta saber si va como foto
    if (it.foto || (it.muro && !decidido)) return;
    // El fundido se extiende fuera del tramo. No iniciar un vídeo móvil
    // por unos píxeles del fondo anterior o de la siguiente sección.
    const ver = it.al > 0 && (innerWidth > 760 || !it.muro ||
      (it.a < st + H * .94 && it.b > st + H * .06));
    // Un salto por tarjeta puede cruzar el borde de otro muro durante un
    // fotograma. Pedir solo el fondo de la sección en que termina la entrada.
    if (innerWidth <= 760 && it.muro && !it.cargado && ver &&
        !it.tr.scrs.some(s => s.classList.contains('is-on'))) return;
    if (ver && !document.hidden && !it.cargado) { it.cargado = true; it.vid.preload = 'auto'; fuente(it); }
    if (ver && !reduce.matches && !document.hidden && !it.capa.hasAttribute('data-quieto')) {
      if (it.vid.paused) {
        // mismo grupo (1.1 y 1.2): arranca en el mismo instante que la que ya suena, para que el campo no salte
        const par = it.grupo && items.find(o => o !== it && o.grupo === it.grupo && o.vid && !o.vid.paused);
        if (par) it.vid.currentTime = par.vid.currentTime;
        it.vid.play().catch(() => {});
      }
    }
    else if (!it.vid.paused) it.vid.pause();
  };
  // Durante la conversación basta el fotograma que estaba visible al girar.
  const auto = items.find(it => it.vid && it.capa.hasAttribute('data-muro-auto'));
  if (auto) {
    const pausa = () => {
      auto.capa.toggleAttribute('data-quieto', !!document.querySelector('#lia.is-on'));
      gestionar(auto);
    };
    const lia = document.getElementById('lia');
    if (lia) {
      new MutationObserver(pausa).observe(lia,{attributes:true,attributeFilter:['class']});
      auto.capa.toggleAttribute('data-quieto',lia.classList.contains('is-on'));
    }
  }
  // Fondo fijo: cada capa ocupa la ventana y no se desplaza. Al cruzar la frontera entre dos tramos la
  // capa nueva aparece encima con un fundido de opacidad (sin escala ni desplazamiento: el fondo no se mueve) a lo largo
  // de 2F px de scroll centrados en el borde; la anterior sigue entera debajo, asi nunca se ve negro.
  // Antes las capas se movian con la tira y llevaban mascara: el scroll recomponia toda la pantalla.
  let F = 0, fin = 0, E = 0;
  const colocar = () => {
    F = Math.round(H * 0.3);
    E = Math.round(H * 0.16);

    const u = scrs[scrs.length - 1];
    fin = (u._inicio ?? u.offsetTop) + (u._alto ?? u.offsetHeight);
    for (const it of items) {
      const z = it.tr.scrs[it.tr.scrs.length - 1];
      it.a = it.tr.scrs[0]._inicio ?? it.tr.scrs[0].offsetTop;
      it.b = (z._inicio ?? z.offsetTop) + (z._alto ?? z.offsetHeight);
    }
    tira.style.setProperty('--funde', 2 * E + 'px');
    // Mantener juntas las lecturas geométricas para no recalcular la tira por cada muro.
    for (const it of items) if (it.muro) medirMuro(it);
    mezclar();
  };
  // el muro mide lo que el tramo: mismas columnas que una pantalla y tantas filas como pantallas tenga
  const medirMuro = it => {
    it.top = it.a - (it.funde ? E : 0);
    it.bot = it.b + (it.alarga ? E : 0);
    if (it === auto) {
      const agente = document.getElementById('lia');
      if (agente?._alto) {
        it.capa.style.setProperty('--voz-y', Math.max(0, agente._inicio - it.top) + 'px');
        it.capa.style.setProperty('--voz-h', agente._alto + 'px');
      }
    }
    if (it.vid) {
      // el video cubre rec.s pantallas: cada pantalla del dibujo mide lo que la ventana
      it.vid.style.height = `${Math.max(it.rec.s * H, it.bot - it.top)}px`;
      if (it.foto) it.foto.style.height = it.vid.style.height;
      it.capa.style.top = `${it.top}px`;
      it.capa.style.height = `${it.bot - it.top}px`;
      return;
    }
    const filas = Math.max(rows, Math.round((rows * (it.b - it.a)) / H));
    if (it.filas !== filas) {
      it.filas = filas;
      it.cv.width = cols;
      it.cv.height = filas;
      it.img = it.g.createImageData(cols, filas);
      it.drawn = false;
    }
    it.capa.style.top = `${it.top}px`;
    it.capa.style.height = `${it.bot - it.top}px`;
  };
  const poner = (it, al) => {
    it.al = al;
    const r = Math.round(al * 100) / 100;
    if (r !== it.r) {
      it.r = r;
      it.capa.style.opacity = r;
      it.capa.style.visibility = r > 0 ? 'visible' : 'hidden';
    }
  };
  const rampa = v => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
  let st = tira.scrollTop;
  // la que llega en menos de una pantalla se prepara antes para que aparezca ya hecha
  // El vídeo se anticipa en la cola compartida. Esta distancia solo afecta al lienzo.
  const cerca = it => it.al === 0 && it.a - F < st + H * 2.5 && it.b + F > st - H;
  const mezclar = () => {
    const y = st + H / 2;
    // los muros van con el contenido, opacos y por encima de todas las capas fijas (las secciones 02 y 04
    // pasan por delante de la 01 y la 03); si uno llena la ventana, las fijas no hace falta pintarlas
    let tapada = false;
    for (const it of items) {
      if (!it.muro) continue;
      // con la frontera fundida, la parte opaca empieza E px por debajo del borde
      if (it.a + (it.funde ? E : 0) <= st && it.b >= st + H) tapada = true;
      poner(it, it.top < st + H && it.bot > st ? 1 : 0);
      // la mascara del degradado solo hace falta con su franja (2E px arriba o abajo) dentro de la ventana:
      // fuera de ella es negra entera y no cambia un pixel, pero obliga al compositor a pintar la capa
      // entera en una superficie aparte y mezclarla en cada fotograma del scroll
      const borde = (it.funde && it.top + 2 * E > st && it.top < st + H) || (it.alarga && it.bot - 2 * E < st + H && it.bot > st);
      if (borde !== it.borde) { it.borde = borde; it.capa.classList.toggle('borde', borde); }
      if (it.vid) gestionar(it);
    }
    // de arriba (la ultima del DOM, que se pinta encima) hacia abajo: lo que queda bajo una capa opaca se oculta
    for (let k = items.length - 1; k >= 0; k--) {
      const it = items[k];
      if (it.muro) continue;
      let al = it.a <= 0 ? 1 : it.trasMuro ? (st + H > it.a ? 1 : 0) : rampa((y - (it.a - F)) / (2 * F));
      if (it.antesMuro) { if (st >= it.b) al = 0; }
      else if (!it.sigue && it.b < fin) al *= 1 - rampa((y - (it.b - F)) / (2 * F));
      else if (y > it.b + F) al = 0;
      if (tapada) al = 0;
      if (al >= 1) tapada = true;
      poner(it, al);
      if (it.vid) gestionar(it);
    }
    // con un fondo propio tapando la ventana, las ondas del fondo general no se ven: main.js las pausa
    // En la unión de dos muros el fondo de portada queda oculto por ambos.
    if (!tapada && items.some(it => it.muro && it.a <= st && it.b > st)) {
      tapada = items.some(it => it.muro && it.a <= st + H && it.b >= st + H && it.a > st);
    }
    if (tapada !== tapadaAntes) {
      tapadaAntes = tapada;
      document.documentElement.classList.toggle('fondo-tapado', tapada);
      dispatchEvent(new Event('fondo-tapado'));
    }
  };
  let tapadaAntes = null;
  size();
  colocar();

  let buf = null;
  // muro: el lienzo tiene tantas filas como pantallas el tramo (y en unidades de pantalla, asi el dibujo
  // cambia a lo largo); se recalculan solo las filas de la ventana y media pantalla a cada lado, o todas
  // la primera vez
  const pintarMuro = (it, t) => {
    const d = it.img.data, L = it.lut, a = cols / rows, f = it.fam, gain = it.gain, tt = t + it.seed;
    const n = it.filas, per = (it.b - it.a) / n;
    let j0 = 0, j1 = n;
    if (it.drawn) {
      j0 = Math.max(0, Math.floor((st - it.a - H * 0.5) / per));
      j1 = Math.min(n, Math.ceil((st - it.a + H * 1.5) / per));
      if (j1 <= j0) return;
    }
    for (let j = j0; j < j1; j++) {
      const y = j / (rows - 1);
      let o = j * cols * 4;
      for (let i = 0; i < cols; i++, o += 4) {
        const v = f((i / (cols - 1)) * a, y, tt, a) * gain;
        const k = (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0) * 3;
        d[o] = L[k]; d[o + 1] = L[k + 1]; d[o + 2] = L[k + 2]; d[o + 3] = 255;
      }
    }
    it.g.putImageData(it.img, 0, 0, 0, j0, cols, j1 - j0);
    if (!it.drawn) { it.drawn = true; it.cv.classList.add('on'); }
  };
  const paint = (it, t) => {
    if (it.muro) return pintarMuro(it, t);
    const d = it.img.data, L = it.lut, a = cols / rows, f = it.fam, gain = it.gain;
    const tt = t + it.seed;
    let o = 0;
    if (f.grid) {
      if (!buf || buf.length !== cols * rows) buf = new Float32Array(cols * rows);
      f.grid(cols, rows, tt, a, buf);
      for (let n = 0; n < buf.length; n++, o += 4) {
        const v = buf[n] * gain;
        const k = (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0) * 3;
        d[o] = L[k]; d[o + 1] = L[k + 1]; d[o + 2] = L[k + 2]; d[o + 3] = 255;
      }
    } else for (let j = 0; j < rows; j++) {
      const y = j / (rows - 1);
      for (let i = 0; i < cols; i++) {
        const x = (i / (cols - 1)) * a;
        const v = f(x, y, tt, a) * gain;
        const k = (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0) * 3;
        d[o] = L[k]; d[o + 1] = L[k + 1]; d[o + 2] = L[k + 2]; d[o + 3] = 255;
        o += 4;
      }
    }
    it.g.putImageData(it.img, 0, 0);
    if (!it.drawn) { it.drawn = true; it.cv.classList.add('on'); }
  };

  // el fundido sigue al scroll una vez por fotograma
  let pm = 0;
  tira.addEventListener('scroll', () => {
    st = tira.scrollTop;
    if (!pm) pm = requestAnimationFrame(() => { pm = 0; mezclar(); });
  }, { passive: true });
  // se anima solo la capa visible (en un fundido, las dos); la que llega en menos de una pantalla se
  // pinta una vez antes para que aparezca ya hecha
  let raf = 0, last = 0, frame = 0;
  const t0 = performance.now();
  const tick = now => {
    raf = requestAnimationFrame(tick);
    if (now - last < 33) return;
    last = now;
    const t = (now - t0) / 1000;
    frame++;
    for (const it of items) {
      if (it.vid) continue;
      if (it.al > 0) { if (!it.drawn || frame % (it.fam.every || 1) === 0) paint(it, t); }
      else if (!it.drawn && cerca(it)) paint(it, t, true);
    }
  };
  const still = () => { for (const it of items) if (!it.vid && !it.drawn && (it.al > 0 || cerca(it))) paint(it, 7, true); };
  const sync = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    items.forEach(it => it.vid && gestionar(it));
    // sin lienzos que pintar no hace falta el bucle
    if (!items.some(it => !it.vid)) return;
    if (reduce.matches) { still(); return; }
    if (!document.hidden) raf = requestAnimationFrame(tick);
  };
  tira.addEventListener('scroll', () => reduce.matches && still(), { passive: true });

  // las pantallas cambian de alto (encaje, pantallas altas en movil, fuentes): se recolocan las capas
  let pend = 0;
  const recolocar = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; colocar(); }); };
  const ro = new ResizeObserver(recolocar);
  scrs.forEach(s => ro.observe(s));
  alAcabarResize(() => { size(); recolocar(); if (reduce.matches) still(); });
  vertical.addEventListener?.('change', () => { items.forEach(it => it.vid && fuente(it)); sync(); });
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', sync);
  sync();
  // grabacion: lista de tramos y un pintor que devuelve el fotograma t (segundos) en RGBA, en base64
  if (/[?&]grabar/.test(location.search)) {
    window.__fondos = {
      lista: items.map(it => ({ clave: `${it.tr.k}|${it.n}`, n: it.n, sh: it.tr.scrs[0].dataset.sh, pal: it.tr.scrs[0].dataset.pal || 'auto', muro: it.muro })),
      // c x r es una pantalla; S pantallas de alto para el muro (y sigue en unidades de pantalla)
      cuadro(n, t, c, r, S = 1) {
        const it = items.find(x => x.n === n);
        const R = r * S, d = new Uint8ClampedArray(c * R * 4), L = it.lut, a = c / r, f = it.fam, gain = it.gain, tt = t + it.seed;
        let o = 0;
        if (f.grid) {
          const b = new Float32Array(c * r);
          f.grid(c, r, tt, a, b);
          for (let q = 0; q < b.length; q++, o += 4) { const v = b[q] * gain; const k = (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0) * 3; d[o] = L[k]; d[o + 1] = L[k + 1]; d[o + 2] = L[k + 2]; d[o + 3] = 255; }
        } else for (let j = 0; j < R; j++) {
          const y = j / (r - 1);
          for (let i = 0; i < c; i++, o += 4) { const v = f((i / (c - 1)) * a, y, tt, a) * gain; const k = (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0) * 3; d[o] = L[k]; d[o + 1] = L[k + 1]; d[o + 2] = L[k + 2]; d[o + 3] = 255; }
        }
        let bin = '';
        for (let q = 0; q < d.length; q += 0x8000) bin += String.fromCharCode.apply(null, d.subarray(q, q + 0x8000));
        return btoa(bin);
      },
    };
  }
  // los videos de fondo tambien pasan por la cola de carga: se piden por orden de cercania, y la cola no pasa
  // al siguiente hasta que este puede reproducirse seguido (con solo el primer fotograma entraba en vista y se paraba)
  // muro como foto: el <video> sale del DOM (sin decodificar nada) y en su sitio queda un <img> del mismo tamano
  const fotoSrc = it => {
    const src = (vertical.matches ? it.rec.v : it.rec.h).replace(/\.mp4$/, '.webp');
    if (it.foto.getAttribute('src') !== src) it.foto.src = src;
  };
  const aFoto = () => {
    document.documentElement.classList.add('muro-foto');
    for (const it of items) {
      if (!it.muro || !it.vid || it.foto) continue;
      const img = it.foto = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      img.style.cssText = it.vid.style.cssText;
      img.addEventListener('load', () => img.classList.add('on'));
      if (!it.vid.paused) it.vid.pause();
      it.vid.replaceWith(img);
      if (it.cargado) { it.vid.removeAttribute('src'); it.vid.load(); }
      fotoSrc(it);
    }
  };
  const grafica = items.some(it => it.muro && it.vid) ? sinGrafica() : Promise.resolve(false);
  grafica.then(s => { if (s) aFoto(); decidido = true; items.forEach(it => it.muro && it.vid && gestionar(it)); });
  for (const it of items) if (it.vid && innerWidth > 760) encolar(it.tr.scrs, async () => {
    if (it.muro && await grafica) return esperaMedia(it.foto, 'load', 10000);
    if (!it.cargado) { it.cargado = true; it.vid.preload = 'auto'; fuente(it); }
    return esperaMedia(it.vid);
  });
  return { stop() { cancelAnimationFrame(raf); ro.disconnect(); } };
}
