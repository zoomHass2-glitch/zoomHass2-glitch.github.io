// Titulos animados de las secciones 02 y 04, con el mismo lenguaje que sus tarjetas de la portada
// (js/dibujos.js). JavaScript puro: el texto sigue siendo el h2 real (accesible y nitido) y un canvas
// encima dibuja la herramienta.
//   diseno: el cursor de seleccion directa arrastra un marco, el titulo pasa a contorno con sus anclas,
//           estira la caja por un tirador, la suelta y un barrido lo rellena con el degradado
//   video:  una linea de tiempo bajo el titulo; el cabezal recorre clips y keyframes y cada letra que
//           cruza da su vuelta en 3D
// Solo transform, opacity y clip-path en el texto; el bucle corre mientras el titulo se ve.
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out = t => 1 - (1 - t) ** 3;
const fase = (t, a, b) => ease(clamp((t - a) / (b - a)));
import { reduce } from './quieto.js';

function color(el, prop, fb) {
  const v = getComputedStyle(el).getPropertyValue(prop).trim();
  return v || fb;
}

// cursor de seleccion directa (flecha blanca de Illustrator) en x, y
function flecha(g, x, y, s = 1, lleno = '#fff') {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.beginPath();
  g.moveTo(0, 0); g.lineTo(0, 19); g.lineTo(4.6, 14.6); g.lineTo(8.2, 22); g.lineTo(11, 20.7); g.lineTo(7.4, 13.5); g.lineTo(13.6, 13.5); g.closePath();
  g.fillStyle = lleno; g.fill();
  g.lineWidth = 1.3; g.strokeStyle = '#000'; g.stroke();
  g.restore();
}

// marco comun: el h2 se envuelve, el canvas va encima con margen para el cursor y los tiradores
function montar(h2, margen) {
  const wrap = document.createElement('span');
  wrap.className = 'tt-wrap';
  h2.parentNode.insertBefore(wrap, h2);
  wrap.append(h2);
  const cv = document.createElement('canvas');
  cv.className = 'tt-cv';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.setProperty('--m', `${margen}px`);
  wrap.append(cv);
  const g = cv.getContext('2d');
  const st = { wrap, cv, g, w: 0, h: 0, m: margen };
  st.medir = () => {
    const z = wrap.currentCSSZoom || 1;
    const r = wrap.getBoundingClientRect();
    st.w = r.width / z + margen * 2;
    st.h = r.height / z + margen * 2;
    const dpr = Math.min(2, devicePixelRatio || 1) * z;
    cv.width = Math.max(1, Math.round(st.w * dpr));
    cv.height = Math.max(1, Math.round(st.h * dpr));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  return st;
}

// cajas de cada letra (sin espacios), en coordenadas del canvas
function letras(h2, wrap, m) {
  const z = wrap.currentCSSZoom || 1;
  const base = wrap.getBoundingClientRect();
  const out = [];
  const tw = document.createTreeWalker(h2, NodeFilter.SHOW_TEXT);
  const rg = document.createRange();
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    for (let i = 0; i < n.length; i++) {
      if (/\s/.test(n.data[i])) continue;
      rg.setStart(n, i); rg.setEnd(n, i + 1);
      const r = rg.getBoundingClientRect();
      if (!r.width) continue;
      out.push({ x: (r.left - base.left) / z + m, y: (r.top - base.top) / z + m, w: r.width / z, h: r.height / z });
    }
  }
  return out;
}

function bucle(st, dibujar, pintarFijo) {
  let raf = 0, t = 0, last = 0, visible = false;
  const frame = now => {
    raf = requestAnimationFrame(frame);
    if (last && now - last < 30) return;
    t += last ? Math.min(0.06, (now - last) / 1000) : 0;
    last = now;
    dibujar(t);
  };
  const sync = () => {
    const on = visible && !document.hidden && !reduce.matches;
    if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    if (!on) pintarFijo();
  };
  const ro = new ResizeObserver(() => { st.medir(); st.rehacer?.(); if (!raf) pintarFijo(); else dibujar(t); });
  ro.observe(st.wrap);
  new IntersectionObserver(([e]) => { visible = e.intersectionRatio > 0; sync(); }, { threshold: [0, 0.01] }).observe(st.wrap);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', sync);
}

/* ---------- 02 Diseno: seleccion, contorno, tirador y relleno ----------
   Se reproduce una vez cada vez que el titulo entra en la ventana (y otra al pasar el raton por encima
   cuando esta quieto); en reposo el titulo es el h2 normal. Toda la geometria sale de la caja real del
   texto y se vuelve a medir en cuanto cambia su tamano o el zoom de la pantalla (js/deck.js, fit). */
export function tituloDiseno(h2) {
  if (!h2 || h2.closest('.tt-wrap')) return;
  const st = montar(h2, 90);
  const { wrap, g } = st;
  // copia rellena encima del contorno: el barrido la descubre con clip-path
  const lleno = document.createElement('span');
  lleno.className = 'tt-fill panel-title';
  lleno.setAttribute('aria-hidden', 'true');
  lleno.textContent = h2.textContent;
  wrap.insertBefore(lleno, st.cv);
  let acc = '#ff2ea6', acc2 = '#ffd60a';
  // caja del texto en coordenadas del lienzo (px CSS sin zoom): de la primera a la ultima letra y de la
  // linea de mayusculas a la base
  let B = null, FL = null, firma = '', sucio = true;
  // se mide solo cuando cambia el tamano o el zoom: leer la caja en cada fotograma, justo despues de
  // escribir estilos, forzaba un recalculo de toda la pagina por imagen
  new ResizeObserver(() => (sucio = true)).observe(wrap);
  addEventListener('resize', () => (sucio = true));
  const medirTexto = () => {
    if (!sucio && B) return;
    sucio = false;
    const z = wrap.currentCSSZoom || 1, r = wrap.getBoundingClientRect();
    const f = `${Math.round(r.width)}x${Math.round(r.height)}@${z}`;
    if (f === firma && B) return;
    firma = f;
    st.medir();
    // la escala se quita mientras se mide: las cajas son las del texto sin estirar
    const tr = h2.style.transform;
    h2.style.transform = lleno.style.transform = '';
    const L = letras(h2, wrap, st.m);
    // caja de la copia rellena, para recortarla en pixeles sobre el texto y no sobre la caja entera
    const rf = lleno.getBoundingClientRect(), rw = wrap.getBoundingClientRect();
    FL = { x: (rf.left - rw.left) / z + st.m, w: rf.width / z };
    h2.style.transform = lleno.style.transform = tr;
    if (!L.length) { B = null; return; }
    const x0 = Math.min(...L.map(l => l.x)), x1 = Math.max(...L.map(l => l.x + l.w));
    const y0 = Math.min(...L.map(l => l.y)), y1 = Math.max(...L.map(l => l.y + l.h));
    const fs = parseFloat(getComputedStyle(h2).fontSize) || y1 - y0;
    // el rectangulo de linea es mas alto que la letra: se recorta a la altura de las mayusculas
    const cy = (y0 + y1) / 2;
    B = { x: x0, y: cy - fs * 0.4, w: x1 - x0, h: fs * 0.8 };
    // la escala horizontal sale del borde izquierdo del texto, no del h2
    const org = `${(x0 - st.m).toFixed(1)}px 50%`;
    h2.style.transformOrigin = lleno.style.transformOrigin = org;
    acc = color(wrap, '--accent', acc);
    acc2 = color(wrap, '--accent-2', acc2);
  };
  let modo = null, escala = -1, clip = -1;
  const ponerTexto = (m, sx, c) => {
    if (m !== modo) { modo = m; if (m) wrap.dataset.tt = m; else delete wrap.dataset.tt; }
    const s = Math.round(sx * 1000) / 1000;
    if (s !== escala) { escala = s; h2.style.transform = lleno.style.transform = s === 1 ? '' : `scaleX(${s})`; }
    // el borde del relleno va donde la linea del barrido: inicio del texto + ancho del texto * c
    const cc = Math.round(c * 1000) / 10;
    if (cc !== clip) {
      clip = cc;
      if (cc >= 100 || !B || !FL) lleno.style.clipPath = cc >= 100 ? '' : 'inset(-20% 100% -20% -2%)';
      else lleno.style.clipPath = `inset(-20% ${Math.max(0, FL.x + FL.w - (B.x + B.w * c)).toFixed(1)}px -20% -2%)`;
    }
  };
  const DUR = 6.2;
  const tirador = (x, y, hs = 8) => { g.fillStyle = '#fff'; g.fillRect(x - hs / 2, y - hs / 2, hs, hs); g.strokeRect(x - hs / 2, y - hs / 2, hs, hs); };
  const dibujar = c => {
    medirTexto();
    const { w, h } = st;
    g.clearRect(0, 0, w, h);
    if (!B) return;
    const { x: bx, y: by, w: b0, h: bh } = B;
    // 1,0 clic: seleccionado y en contorno; 1,6 a 2,5 estira por el tirador derecho; 2,5 a 3,3 lo suelta con rebote
    const tira = fase(c, 1.6, 2.5);
    const suelta = c >= 2.5 && c < 3.4 ? Math.cos((c - 2.5) * 14) * Math.exp(-(c - 2.5) * 6) : 0;
    const sx = 1 + 0.06 * (c < 2.5 ? tira : suelta);
    // 3,6 a 4,8 barrido del relleno; 5,0 deseleccion
    const barre = fase(c, 3.6, 4.8);
    // espera en contorno desde antes de empezar: asi no salta de relleno a contorno al arrancar
    const enContorno = c < 5.0;
    ponerTexto(enContorno ? 'contorno' : '', sx, enContorno ? barre : 1);
    const bw = b0 * sx, p = 10;
    const selA = clamp((c - 1.0) / 0.2) * (1 - clamp((c - 4.9) / 0.3));
    if (selA > 0) {
      g.globalAlpha = selA;
      // guia de la linea base
      g.strokeStyle = 'rgba(255,255,255,0.2)';
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(bx - 18, by + bh + 0.5); g.lineTo(bx + bw + 18, by + bh + 0.5); g.stroke();
      // caja de transformacion con ocho tiradores y el punto central
      g.strokeStyle = acc;
      g.lineWidth = 1.2;
      g.strokeRect(bx - p, by - p, bw + p * 2, bh + p * 2);
      for (const [px, py] of [[0, 0], [0.5, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [0.5, 1], [1, 1]]) tirador(bx - p + (bw + p * 2) * px, by - p + (bh + p * 2) * py);
      g.beginPath(); g.arc(bx + bw / 2, by + bh / 2, 3, 0, TAU); g.stroke();
      // medida mientras se estira
      if (c > 1.6 && c < 3.0) {
        const txt = `An: ${Math.round(100 * sx)} %`;
        g.font = '600 12px Geist Mono, ui-monospace, monospace';
        const tw = g.measureText(txt).width + 14;
        const tx = bx + bw + p - tw, ty = by + bh + p + 12;
        g.fillStyle = 'rgba(16,16,22,0.94)';
        g.beginPath(); g.roundRect(tx, ty, tw, 22, 4); g.fill();
        g.fillStyle = '#fff';
        g.fillText(txt, tx + 7, ty + 15);
      }
      g.globalAlpha = 1;
    }
    // linea del barrido
    if (barre > 0 && barre < 1) {
      const x = bx + bw * barre;
      g.strokeStyle = acc2;
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, by - 14); g.lineTo(x, by + bh + 14); g.stroke();
    }
    // cursor: aparece debajo, clic en el titulo, tirador derecho, sigue al barrido y se va
    const hx = bx + bw + p, hy = by + bh / 2;
    const ruta = [
      [0.0, bx + b0 * 0.74, by + bh + 34], [1.0, bx + b0 * 0.62, by + bh * 0.62], [1.6, bx + b0 + p, hy],
      [2.5, bx + b0 * 1.06 + p, hy], [2.6, bx + b0 * 1.06 + p, hy], [3.6, bx - 4, by + bh + 18],
      [4.8, bx + b0 + 4, by + bh + 18], [5.8, bx + b0 + 46, by + bh + 34],
    ];
    if (c < 5.8) {
      let k = 0;
      while (k < ruta.length - 2 && c > ruta[k + 1][0]) k++;
      const [ta, xa, ya] = ruta[k], [tb, xb, yb] = ruta[k + 1];
      const u = ease(clamp((c - ta) / (tb - ta)));
      let x = lerp(xa, xb, u);
      const y = lerp(ya, yb, u);
      // mientras arrastra, la flecha va pegada al tirador
      if (c >= 1.6 && c < 2.5) x = hx;
      const a = clamp(c / 0.35) * (1 - clamp((c - 5.4) / 0.4));
      // el clic: la flecha se encoge un instante
      const s = 1.15 * (1 - 0.12 * Math.exp(-(((c - 1.0) / 0.06) ** 2)) - 0.12 * Math.exp(-(((c - 1.6) / 0.06) ** 2)));
      g.globalAlpha = a;
      flecha(g, x, y, s);
      g.globalAlpha = 1;
    }
  };
  // en reposo: relleno cuando ya se vio (o sin movimiento); en contorno mientras espera su entrada
  let hecho = false;
  const fijo = () => {
    const lleno = hecho || reduce.matches;
    ponerTexto(lleno ? '' : 'contorno', 1, lleno ? 1 : 0);
    g.clearRect(0, 0, st.w || 0, st.h || 0);
  };
  // reproduccion unica: corre mientras dura y se para sola
  let raf = 0, t0 = 0, visible = false;
  const paso = now => {
    if (!t0) t0 = now;
    const c = (now - t0) / 1000;
    if (c >= DUR) { raf = 0; hecho = true; fijo(); return; }
    dibujar(c);
    raf = requestAnimationFrame(paso);
  };
  const play = () => {
    if (raf || reduce.matches || document.hidden) return;
    firma = '';
    t0 = 0;
    raf = requestAnimationFrame(paso);
  };
  const parar = () => { if (raf) cancelAnimationFrame(raf); raf = 0; fijo(); };
  // se repite cada vez que el titulo vuelve a entrar; fuera de la vista se deja en contorno, listo para la siguiente.
  // Sin relanzar al pasar el raton: el reinicio a mitad de lectura era un salto brusco
  new IntersectionObserver(([e]) => {
    const v = e.isIntersecting && e.intersectionRatio > 0.6;
    if (v && !visible) { visible = true; play(); }
    else if (!e.isIntersecting && visible) { visible = false; hecho = false; parar(); }
  }, { threshold: [0, 0.6] }).observe(wrap);
  document.addEventListener('visibilitychange', () => document.hidden && parar());
  new ResizeObserver(() => { firma = ''; if (!raf) fijo(); }).observe(wrap);
  // para revisar fotograma a fotograma: window.__ttDiseno(t) dibuja el instante t sin el bucle
  window.__ttDiseno = c => { parar(); if (c != null) dibujar(c); };
  st.medir();
  fijo();
}

/* ---------- 04 Video: linea de tiempo, cabezal y letras que giran ---------- */
export function tituloVideo(h2) {
  if (!h2 || h2.closest('.tt-wrap')) return;
  // cada letra en su span para girarla sola; el lector de pantalla lee el titulo entero. Si letras.js ya le
  // puso el brillo, el h2 lleva el texto dos veces (la copia accesible y la visible): vale solo la primera
  const sr = h2.querySelector(':scope > span:not([aria-hidden])');
  const texto = (sr || h2).textContent.trim();
  h2.setAttribute('aria-label', texto);
  // cada palabra va junta (.tt-pal no se parte): las letras son inline-block y la linea podia cortarse entre dos
  h2.innerHTML = texto.split(' ').map(w => `<span class="tt-pal">${[...w].map(ch => `<span class="tt-l" aria-hidden="true">${ch}</span>`).join('')}</span>`).join(' ');
  const spans = [...h2.querySelectorAll('.tt-l')];
  spans.forEach((sp, i) => sp.style.setProperty('--p', spans.length > 1 ? i / (spans.length - 1) : 0));
  const st = montar(h2, 48);
  st.wrap.classList.add('tt-video');
  const { wrap, g } = st;
  let L = [], acc = '#2b6bff', acc2 = '#00e5ff';
  st.rehacer = () => {
    spans.forEach(s => (s.style.transform = ''));
    L = letras(h2, wrap, st.m);
    acc = color(wrap, '--accent', acc); acc2 = color(wrap, '--accent-2', acc2);
  };
  const CICLO = 7, PASO = 4.2;
  const ultimo = spans.map(() => '');
  const dibujar = t => {
    const c = t % CICLO, { w, h } = st;
    g.clearRect(0, 0, w, h);
    if (!L.length) st.rehacer();
    if (!L.length) return;
    const x0 = Math.min(...L.map(l => l.x)), x1 = Math.max(...L.map(l => l.x + l.w));
    const base = Math.max(...L.map(l => l.y + l.h));
    const ty = Math.min(h - 30, base + 6);
    // cabezal: recorre el titulo en PASO s y se queda al final hasta que vuelve
    const p = clamp(c / PASO), px = lerp(x0 - 10, x1 + 10, p);
    // pista: regla, clips de video y audio
    g.fillStyle = 'rgba(255,255,255,0.05)';
    g.fillRect(x0 - 10, ty, x1 - x0 + 20, 26);
    g.strokeStyle = 'rgba(255,255,255,0.2)';
    g.lineWidth = 1;
    for (let x = x0 - 10, i = 0; x <= x1 + 10; x += 12, i++) { g.beginPath(); g.moveTo(x + 0.5, ty); g.lineTo(x + 0.5, ty + (i % 5 === 0 ? 6 : 3)); g.stroke(); }
    const clips = [[0, 0.34, acc], [0.36, 0.7, acc2], [0.72, 1, acc]];
    for (const [a, b, col] of clips) {
      const cx = lerp(x0 - 10, x1 + 10, a) + 1, cw = (b - a) * (x1 - x0 + 20) - 2;
      g.fillStyle = col; g.globalAlpha = 0.55;
      g.beginPath(); g.roundRect(cx, ty + 8, cw, 8, 2); g.fill();
      g.globalAlpha = 1;
    }
    // onda de audio
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let x = x0 - 8; x < x1 + 8; x += 3) {
      const a = (0.3 + 0.7 * Math.abs(Math.sin(x * 0.13) * Math.sin(x * 0.031 + 1))) * 4;
      g.fillRect(x, ty + 21 - a, 2, a * 2);
    }
    // keyframes: un rombo por letra, encendido cuando el cabezal ya paso
    L.forEach((l, i) => {
      const kx = l.x + l.w / 2, on = px >= kx;
      g.save(); g.translate(kx, ty + 12); g.rotate(Math.PI / 4);
      g.fillStyle = on ? '#fff' : 'rgba(255,255,255,0.18)';
      g.fillRect(-3, -3, 6, 6);
      g.restore();
      // la letra gira una vuelta en X cuando el cabezal la cruza
      const k = clamp((px - kx) / 46);
      const ang = k > 0 && k < 1 ? (1 - out(k)) * 360 : 0;
      const lift = k > 0 && k < 1 ? Math.sin(k * Math.PI) * -0.08 : 0;
      const tr = ang ? `perspective(600px) translateY(${lift.toFixed(3)}em) rotateX(${ang.toFixed(1)}deg)` : '';
      if (tr !== ultimo[i]) { ultimo[i] = tr; spans[i].style.transform = tr; }
    });
    // cabezal
    g.strokeStyle = acc2; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(px, 0); g.lineTo(px, ty + 26); g.stroke();
    g.fillStyle = acc2;
    g.beginPath(); g.moveTo(px - 6, ty - 2); g.lineTo(px + 6, ty - 2); g.lineTo(px, ty + 5); g.closePath(); g.fill();
    // codigo de tiempo
    const f = Math.floor(c * 30);
    const tc = `00:00:${String(Math.floor(c)).padStart(2, '0')}:${String(f % 30).padStart(2, '0')}`;
    g.font = '600 11px Geist Mono, ui-monospace, monospace';
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.fillText(tc, x0 - 10, ty + 42);
  };
  const fijo = () => { spans.forEach((s, i) => { s.style.transform = ''; ultimo[i] = ''; }); g.clearRect(0, 0, st.w, st.h); };
  st.medir();
  bucle(st, dibujar, fijo);
}
