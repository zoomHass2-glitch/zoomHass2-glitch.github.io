// Dibujos vivos de las tarjetas de la portada: cuatro escenas en canvas 2D con JavaScript puro.
// Cada una cuenta su area:
//   automatizacion: un flujo de n8n en miniatura que recibe, procesa y reparte datos
//   diseno: una forma vectorial que se transforma y deja cada version en una tira de mesas de trabajo
//   web: la puntuacion sube hasta 98 mientras el sitio adelanta puestos hasta el primero
//   video: un objeto 3D en alambre que obedece a una linea de tiempo con clips, keyframes y audio
// Sin sombras difusas (shadowBlur) ni filtros: el brillo es una imagen pequena ya pintada que se
// estampa. Todo se calcula a partir del tiempo, asi un fotograma fijo (movimiento reducido) es valido.
import { usar, demoVideo } from './demo-video.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out = t => 1 - (1 - t) ** 3;
const back = t => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const bez = (e, t) => {
  const m = 1 - t, a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t;
  return [a * e[0][0] + b * e[1][0] + c * e[2][0] + d * e[3][0], a * e[0][1] + b * e[1][1] + c * e[2][1] + d * e[3][1]];
};

// cualquier color CSS a [r, g, b] (lo resuelve el propio navegador)
const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function toRgb(str, fallback) {
  if (!probe || !str) return fallback;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = '#000';
  probe.fillStyle = str.trim();
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

// halo ya pintado por color: se estampa con drawImage, mucho mas barato que shadowBlur
const sprites = new Map();
function halo(g, c, x, y, r, a = 1) {
  const key = c.join();
  let s = sprites.get(key);
  if (!s) {
    s = document.createElement('canvas');
    s.width = s.height = 64;
    const sg = s.getContext('2d');
    const gr = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(c, 1));
    gr.addColorStop(0.3, rgba(c, 0.45));
    gr.addColorStop(1, rgba(c, 0));
    sg.fillStyle = gr;
    sg.fillRect(0, 0, 64, 64);
    sprites.set(key, s);
  }
  const op = g.globalCompositeOperation, ga = g.globalAlpha;
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = ga * a;
  g.drawImage(s, x - r, y - r, r * 2, r * 2);
  g.globalCompositeOperation = op;
  g.globalAlpha = ga;
}

function estrella4(g, x, y, R, r, rot = 0) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / 4;
    const d = i % 2 ? r : R;
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
}

/* ---------- Automatizacion: flujo de n8n ---------- */
function flujo() {
  const P = 0.85, D0 = 0.55, WAIT = 0.42, D1 = 0.5, FLASH = 0.85;
  const VIDA = D0 + WAIT + D1 + FLASH;
  const RAMA = [0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1];
  // tramo [0, p] de una curva como polilinea
  const tramo = (g, e, p) => {
    const n = Math.max(2, Math.ceil(p * 14));
    g.beginPath();
    g.moveTo(...e[0]);
    for (let i = 1; i <= n; i++) g.lineTo(...bez(e, (p * i) / n));
  };
  const draw = (g, w, h, t, k) => {
    const s = Math.min(h * 0.52, 24), sa = Math.min(h * 0.58, 27), so = Math.min(h * 0.4, 18);
    const T = [s / 2 + 1, h / 2], A = [w * 0.47, h / 2];
    const mg = Math.max(2, Math.min(5, (h - so * 2) / 4));
    const O = [[w - so / 2 - mg, so / 2 + mg], [w - so / 2 - mg, h - so / 2 - mg]];
    // lienzo de puntos de n8n
    g.fillStyle = rgba(k.ink, 0.07);
    for (let x = 3.5; x < w; x += 7) for (let y = 2.5; y < h; y += 7) g.fillRect(x, y, 1, 1);
    // conexiones
    const x0 = T[0] + s / 2, x1 = A[0] - sa / 2;
    const e0 = [[x0, T[1]], [lerp(x0, x1, 0.4), T[1]], [lerp(x0, x1, 0.6), A[1]], [x1, A[1]]];
    const ramas = O.map(o => {
      const p0 = [A[0] + sa / 2, A[1]], p3 = [o[0] - so / 2, o[1]], dx = (p3[0] - p0[0]) * 0.55;
      return [p0, [p0[0] + dx, p0[1]], [p3[0] - dx, p3[1]], p3];
    });
    g.lineWidth = 1.2;
    g.lineCap = 'round';
    g.strokeStyle = rgba(k.ink, 0.18);
    for (const e of [e0, ...ramas]) {
      g.beginPath();
      g.moveTo(...e[0]);
      g.bezierCurveTo(...e[1], ...e[2], ...e[3]);
      g.stroke();
    }
    // estado de cada paquete en este instante
    let piensa = 0, dispara = 0;
    const llega = [0, 0], ondas = [], viajan = [];
    for (let i = Math.max(0, Math.floor((t - VIDA) / P)); i <= Math.floor(t / P); i++) {
      const u = t - i * P;
      if (u < 0 || u > VIDA) continue;
      const r = RAMA[i % RAMA.length];
      if (u < 0.3) dispara = Math.max(dispara, 1 - u / 0.3);
      if (u < D0) viajan.push([e0, ease(u / D0)]);
      else if (u < D0 + WAIT) piensa = Math.max(piensa, Math.sin((Math.PI * (u - D0)) / WAIT));
      else if (u < D0 + WAIT + D1) viajan.push([ramas[r], ease((u - D0 - WAIT) / D1)]);
      else {
        const f = (u - D0 - WAIT - D1) / FLASH;
        llega[r] = Math.max(llega[r], 1 - f);
        ondas.push([O[r], f]);
      }
    }
    // la conexion se enciende detras del paquete
    g.lineWidth = 1.5;
    for (const [e, p] of viajan) {
      g.strokeStyle = rgba(k.c, 0.55);
      tramo(g, e, p);
      g.stroke();
    }
    // ondas de llegada
    for (const [o, f] of ondas) {
      g.strokeStyle = rgba(k.c, (1 - f) * 0.55);
      g.lineWidth = 1.2;
      g.beginPath();
      const ex = out(f) * mg;
      g.roundRect(o[0] - so / 2 - ex, o[1] - so / 2 - ex, so + ex * 2, so + ex * 2, 5 + ex);
      g.stroke();
    }
    // paquetes con estela
    for (const [e, p] of viajan) {
      for (let j = 6; j >= 1; j--) {
        const q = bez(e, Math.max(0, p - j * 0.035));
        g.fillStyle = rgba(k.c, 0.5 * (1 - j / 7));
        g.beginPath();
        g.arc(q[0], q[1], 1.7 * (1 - j / 8), 0, TAU);
        g.fill();
      }
      const q = bez(e, p);
      halo(g, k.c, q[0], q[1], 7, 0.9);
      g.fillStyle = rgba(k.ink, 1);
      g.beginPath();
      g.arc(q[0], q[1], 1.5, 0, TAU);
      g.fill();
    }
    // nodos
    const nodo = (x, y, ww, hh, rad, act) => {
      g.beginPath();
      g.roundRect(x - ww / 2, y - hh / 2, ww, hh, rad);
      g.fillStyle = rgba(k.bg, 1);
      g.fill();
      g.fillStyle = rgba(k.c, 0.07 + 0.25 * act);
      g.fill();
      g.lineWidth = 1.2;
      g.strokeStyle = act > 0.02 ? rgba(k.c, 0.45 + 0.55 * act) : rgba(k.ink, 0.32);
      g.stroke();
    };
    // disparador con rayo
    nodo(T[0], T[1], s, s, [s / 2, 5, 5, s / 2], dispara);
    if (dispara > 0) halo(g, k.c, T[0], T[1], s * 0.8, dispara * 0.5);
    const b = s * 0.5;
    g.beginPath();
    [[0.12, -0.5], [-0.26, 0.08], [0, 0.08], [-0.12, 0.5], [0.26, -0.08], [0, -0.08]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](T[0] + x * b, T[1] + y * b));
    g.closePath();
    g.fillStyle = rgba(k.c, 0.75 + 0.25 * dispara);
    g.fill();
    // agente de IA: piensa mientras procesa (el anillo acelera y se enciende)
    if (piensa > 0) halo(g, k.c, A[0], A[1], sa * 1.05, piensa * 0.55);
    nodo(A[0], A[1], sa, sa, 7, piensa);
    const giro = t * 1.4 + piensa * 2;
    estrella4(g, A[0], A[1], sa * 0.27, sa * 0.08, giro * 0.3);
    const gr = g.createLinearGradient(A[0] - sa / 3, A[1] - sa / 3, A[0] + sa / 3, A[1] + sa / 3);
    gr.addColorStop(0, rgba(k.c, 1));
    gr.addColorStop(1, rgba(k.c2, 1));
    g.fillStyle = gr;
    g.fill();
    for (let j = 0; j < 3; j++) {
      const a = t * (1.6 + 5 * piensa) + (j * TAU) / 3;
      g.fillStyle = rgba(k.c, 0.3 + 0.7 * piensa);
      g.beginPath();
      g.arc(A[0] + Math.cos(a) * sa * 0.68, A[1] + Math.sin(a) * sa * 0.68, 1.3, 0, TAU);
      g.fill();
    }
    // salidas: mensaje y hoja de calculo; al llegar el dato, un visto
    O.forEach((o, r) => {
      const act = llega[r];
      nodo(o[0], o[1], so, so, 5, act);
      const ic = so * 0.26;
      g.globalAlpha = 1 - act * 0.9;
      g.strokeStyle = rgba(k.ink, 0.7);
      g.lineWidth = 1.1;
      g.beginPath();
      if (r === 0) {
        g.roundRect(o[0] - ic, o[1] - ic * 0.75, ic * 2, ic * 1.35, 2);
        g.moveTo(o[0] - ic * 0.5, o[1] + ic * 0.6);
        g.lineTo(o[0] - ic * 0.75, o[1] + ic);
      } else {
        for (let l = -1; l <= 1; l++) {
          g.moveTo(o[0] - ic, o[1] + l * ic * 0.6);
          g.lineTo(o[0] + ic, o[1] + l * ic * 0.6);
        }
      }
      g.stroke();
      g.globalAlpha = 1;
      if (act > 0) {
        const p = clamp((1 - act) * 3);
        g.strokeStyle = rgba(k.c, Math.min(1, act * 1.6));
        g.lineWidth = 1.6;
        g.beginPath();
        const c0 = [o[0] - ic, o[1]], c1 = [o[0] - ic * 0.25, o[1] + ic * 0.7], c2 = [o[0] + ic, o[1] - ic * 0.75];
        g.moveTo(...c0);
        if (p < 0.4) g.lineTo(lerp(c0[0], c1[0], p / 0.4), lerp(c0[1], c1[1], p / 0.4));
        else {
          g.lineTo(...c1);
          g.lineTo(lerp(c1[0], c2[0], (p - 0.4) / 0.6), lerp(c1[1], c2[1], (p - 0.4) / 0.6));
        }
        g.stroke();
      }
    });
  };
  draw.quieto = 2.35;
  return draw;
}

/* ---------- Diseno: vector que se transforma ---------- */
function vector() {
  // ocho anclas alrededor del centro: [radio, largo del manejador], j = 0 arriba y en sentido horario
  const rep = (a, b) => [a, b, a, b, a, b, a, b];
  const FORMAS = [
    Array(8).fill([1, 0.265]), // circulo
    rep([1.1, 0], [0.3, 0.12]), // destello
    rep([0.84, 0.33], [1.08, 0.2]), // cuadrado redondeado
    rep([1.02, 0.44], [0.48, 0.15]), // flor
    [[1.12, 0], [0.64, 0.28], [0.78, 0.32], [0.86, 0.36], [0.88, 0.38], [0.86, 0.36], [0.78, 0.32], [0.64, 0.28]], // gota
    [[0.4, 0.14], [1.02, 0.36], [0.92, 0.32], [0.72, 0.28], [1.04, 0], [0.72, 0.28], [0.92, 0.32], [1.02, 0.36]], // corazon
  ];
  const ANCLA = [1, 0, 3, 2, 5, 7];
  const STAGE = 2.6, MORPH = 0.75, FLY = 0.55;
  const forma = n => FORMAS[((n % FORMAS.length) + FORMAS.length) % FORMAS.length];
  const mezcla = (a, b, m) => a.map((p, j) => [lerp(p[0], b[j][0], m), lerp(p[1], b[j][1], m)]);
  const anclas = (f, cx, cy, R, rot, tiro) =>
    f.map(([rf, hl], j) => {
      const a = -Math.PI / 2 + (j * Math.PI) / 4 + rot;
      const x = cx + Math.cos(a) * rf * R, y = cy + Math.sin(a) * rf * R;
      let ta = a + Math.PI / 2, L = hl * R;
      if (tiro && tiro.j === j) {
        ta += tiro.da;
        L = (hl * tiro.dl + tiro.add) * R;
      }
      const tx = Math.cos(ta) * L, ty = Math.sin(ta) * L;
      return { x, y, ix: x - tx, iy: y - ty, ox: x + tx, oy: y + ty };
    });
  const trazar = (g, pts) => {
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let j = 0; j < pts.length; j++) {
      const p = pts[j], q = pts[(j + 1) % pts.length];
      g.bezierCurveTo(p.ox, p.oy, q.ix, q.iy, q.x, q.y);
    }
    g.closePath();
  };
  const relleno = (g, k, cx, cy, R, a) => {
    const gr = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    gr.addColorStop(0, rgba(k.c, a));
    gr.addColorStop(1, rgba(k.c2, a));
    return gr;
  };
  const draw = (g, w, h, t, k) => {
    const n = Math.floor(t / STAGE), u = t - n * STAGE;
    const R = h * 0.4, cx = R * 1.15 + 1, cy = h / 2;
    // dos balanceos por vuelta de las seis formas: el dibujo cierra el bucle exacto (antes 0,6 rad/s, no cerraba)
    const rot = Math.sin((t * 2 * TAU) / (STAGE * FORMAS.length)) * 0.12;
    // tira de mesas de trabajo: la mas nueva a la izquierda
    const ab = Math.round(h * 0.64), gap = 6, sx = cx + R * 1.3 + 8;
    const slots = Math.max(1, Math.floor((w - sx + gap) / (ab + gap)));
    const slot = pos => [sx + pos * (ab + gap) + ab / 2, h / 2];
    const rt = ab * 0.3;
    const sh = ease(clamp(u / FLY));
    for (let j = 1; j <= slots; j++) {
      const sale = j === slots;
      const pos = sale ? j - 1 : j - 1 + sh;
      const a = sale ? 1 - sh : 1;
      if (a <= 0) continue;
      const [x, y] = slot(pos);
      g.save();
      g.translate(x, y);
      g.scale(lerp(1, 0.7, sh * sale), lerp(1, 0.7, sh * sale));
      g.translate(-x, -y);
      g.globalAlpha = a;
      g.beginPath();
      g.roundRect(x - ab / 2, y - ab / 2, ab, ab, 4);
      g.fillStyle = rgba(k.ink, 0.045);
      g.fill();
      g.strokeStyle = rgba(k.ink, 0.13);
      g.lineWidth = 1;
      g.stroke();
      trazar(g, anclas(forma(n - 1 - j), x, y, rt, 0));
      g.fillStyle = relleno(g, k, x, y, rt, 1);
      g.fill();
      g.restore();
    }
    // la version anterior sale volando hacia la tira mientras la principal se transforma
    {
      const e = out(clamp(u / FLY));
      const [tx, ty] = slot(0);
      g.globalAlpha = e;
      g.beginPath();
      g.roundRect(tx - ab / 2, ty - ab / 2, ab, ab, 4);
      g.fillStyle = rgba(k.ink, 0.045);
      g.fill();
      g.strokeStyle = rgba(k.ink, 0.13);
      g.lineWidth = 1;
      g.stroke();
      g.globalAlpha = 1;
      const x = lerp(cx, tx, e), y = lerp(cy, ty, e) - Math.sin(e * Math.PI) * 5, r = lerp(R, rt, e);
      trazar(g, anclas(forma(n - 1), x, y, r, rot * (1 - e)));
      g.fillStyle = relleno(g, k, x, y, r, 1);
      g.fill();
    }
    // forma principal
    const m = ease(clamp(u / MORPH));
    const f = mezcla(forma(n - 1), forma(n), m);
    const hu = u - MORPH;
    const j = ANCLA[((n % ANCLA.length) + ANCLA.length) % ANCLA.length];
    let tiro = null, env = 0;
    if (hu > 0.35 && hu < 1.45) {
      env = Math.sin((Math.PI * (hu - 0.35)) / 1.1);
      tiro = { j, da: Math.sin((hu - 0.35) * 5.5) * 0.5 * env, dl: 1 + 0.5 * Math.sin((hu - 0.35) * 3.7) * env, add: 0.16 * env };
    }
    const pts = anclas(f, cx, cy, R, rot, tiro);
    trazar(g, pts);
    g.fillStyle = relleno(g, k, cx, cy, R, 0.92);
    g.fill();
    g.strokeStyle = rgba(k.ink, 0.85);
    g.lineWidth = 1;
    g.stroke();
    // anclas: la agarrada va rellena y muestra sus manejadores
    const sel = pts[j];
    if (hu > 0) {
      const a = clamp(hu / 0.25) * (1 - clamp((hu - 1.6) / 0.25));
      g.globalAlpha = a;
      g.strokeStyle = rgba(k.ink, 0.75);
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(sel.ix, sel.iy);
      g.lineTo(sel.ox, sel.oy);
      g.stroke();
      g.fillStyle = rgba(k.c, 1);
      for (const [x, y] of [[sel.ix, sel.iy], [sel.ox, sel.oy]]) {
        g.beginPath();
        g.arc(x, y, 1.6, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    for (const p of pts) {
      const on = p === sel && hu > 0;
      g.fillStyle = on ? rgba(k.c, 1) : rgba(k.bg, 1);
      g.strokeStyle = rgba(k.ink, 0.9);
      g.lineWidth = 0.9;
      g.beginPath();
      g.rect(p.x - 1.6, p.y - 1.6, 3.2, 3.2);
      g.fill();
      g.stroke();
    }
    // cursor de seleccion directa: llega, arrastra el manejador y se aparta
    const rest = [cx + R * 0.95, cy + R * 0.9];
    let cp = rest;
    if (hu > 0 && hu <= 0.35) cp = [lerp(rest[0], sel.ox, out(hu / 0.35)), lerp(rest[1], sel.oy, out(hu / 0.35))];
    else if (hu > 0.35 && hu < 1.45) cp = [sel.ox, sel.oy];
    else if (hu >= 1.45) {
      const q = ease(clamp((hu - 1.45) / 0.35));
      cp = [lerp(sel.ox, rest[0], q), lerp(sel.oy, rest[1], q)];
    }
    g.save();
    g.translate(cp[0], cp[1]);
    g.beginPath();
    [[0, 0], [0, 9], [2.3, 6.8], [3.9, 10.2], [5.3, 9.5], [3.8, 6.3], [6.8, 6.3]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
    g.closePath();
    g.fillStyle = rgba(k.ink, 1);
    g.fill();
    g.strokeStyle = rgba(k.bg, 1);
    g.lineWidth = 0.9;
    g.stroke();
    g.restore();
  };
  draw.quieto = STAGE * 2 + 1.25;
  return draw;
}

/* ---------- Web y SEO: puntuacion y primer puesto ---------- */
function seo() {
  const CYC = 4.8;
  const ROJO = [255, 78, 66], NARANJA = [255, 164, 0];
  const BARRAS = [0.82, 0.64, 0.9];
  const paso = (u, t0) => ease(clamp((u - t0) / 0.4));
  const draw = (g, w, h, t, k) => {
    const u = t % CYC;
    const vis = Math.min(clamp(u / 0.3), 1 - clamp((u - (CYC - 0.45)) / 0.45));
    // anillo de puntuacion, del rojo al verde como en Lighthouse
    const rr = h * 0.4, cx = rr + 3, cy = h / 2;
    const sc = 98 * out(clamp((u - 0.15) / 2.1));
    const col = k.on ? k.c : sc < 50 ? ROJO : sc < 90 ? NARANJA : k.c;
    g.lineWidth = 3.2;
    g.lineCap = 'round';
    g.strokeStyle = rgba(k.ink, 0.1);
    g.beginPath();
    g.arc(cx, cy, rr, 0, TAU);
    g.stroke();
    g.globalAlpha = vis;
    const fin = -Math.PI / 2 + (TAU * sc) / 100;
    if (sc > 0.5) {
      g.strokeStyle = rgba(col, 1);
      g.beginPath();
      g.arc(cx, cy, rr, -Math.PI / 2, fin);
      g.stroke();
      if (sc < 97.5) halo(g, col, cx + Math.cos(fin) * rr, cy + Math.sin(fin) * rr, 7, 0.8 * vis);
    }
    g.fillStyle = rgba(k.ink, 1);
    g.font = `700 ${Math.round(rr * 0.8)}px ${k.mono}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(Math.round(sc)), cx, cy + 0.5);
    // estallido al llegar
    const pb = (u - 2.25) / 0.75;
    if (pb > 0 && pb < 1) {
      g.strokeStyle = rgba(col, (1 - pb) * 0.6);
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(cx, cy, rr + out(pb) * 7, 0, TAU);
      g.stroke();
      g.fillStyle = rgba(col, 1 - pb);
      for (let j = 0; j < 12; j++) {
        const a = (j * TAU) / 12 + 0.26, d = rr + 3 + out(pb) * (j % 2 ? 7 : 10);
        g.beginPath();
        g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.2, 0, TAU);
        g.fill();
      }
    }
    // resultados de busqueda: el sitio sube del cuarto al primer puesto
    const x0 = cx + rr + 11, gap = 3, rh = (h - gap * 3) / 4;
    const site = 3 - paso(u, 0.65) - paso(u, 1.25) - paso(u, 1.85);
    const fila = (pos, ancho, mio, a) => {
      const y = pos * (rh + gap), my = y + rh / 2;
      const fx = x0 + rh * 0.35;
      const bx = x0 + rh * 0.85, bw = (w - 18 - bx) * ancho;
      g.globalAlpha = vis * a;
      if (mio) {
        g.fillStyle = rgba(k.c, 0.1 + 0.08 * (3 - site) / 3);
        g.beginPath();
        g.roundRect(x0 - 3, y - 0.5, w - x0 + 2, rh + 1, 3);
        g.fill();
        halo(g, k.c, fx, my, rh * 0.9, 0.6 * vis);
      }
      g.fillStyle = mio ? rgba(k.c, 1) : rgba(k.ink, 0.22);
      g.beginPath();
      g.arc(fx, my, rh * 0.26, 0, TAU);
      g.fill();
      g.beginPath();
      g.roundRect(bx, y + rh * 0.2, bw, Math.max(2, rh * 0.32), 1.5);
      g.fill();
      g.fillStyle = mio ? rgba(k.c, 0.45) : rgba(k.ink, 0.1);
      g.beginPath();
      g.roundRect(bx, y + rh * 0.64, bw * 0.55, Math.max(1.5, rh * 0.2), 1);
      g.fill();
      g.globalAlpha = 1;
    };
    for (let j = 0; j < 3; j++) fila(j + clamp(j + 1 - site), BARRAS[j], false, 1);
    fila(site, 0.86, true, 1);
    // puesto del sitio, con un destello al llegar al primero
    const y = site * (rh + gap) + rh / 2;
    g.globalAlpha = vis;
    g.fillStyle = rgba(k.c, 1);
    g.font = `600 ${Math.max(7, Math.round(rh * 0.85))}px ${k.mono}`;
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    g.fillText('#' + (Math.round(site) + 1), w - 2, y + 0.5);
    const pc = (u - 2.25) / 0.6;
    if (pc > 0) {
      const sz = 3.2 * back(clamp(pc));
      estrella4(g, w - 17, y - rh * 0.1, sz, sz * 0.3, pc * 0.6);
      g.fill();
    }
    g.globalAlpha = 1;
  };
  draw.quieto = 3.3;
  return draw;
}

/* ---------- Video y 3D: objeto en alambre guiado por la linea de tiempo ---------- */
function render() {
  const LOOP = 6;
  const CORTES = [0, 0.36, 0.72, 1];
  const KF = [0.06, 0.2, 0.31, 0.48, 0.6, 0.79, 0.92];
  const KX = [0.2, 0.9, 0.4, 1.1, 0.3, 0.8, 0.5];
  const KY = [0, 1.4, 0.6, 2.1, 1.2, 2.6, 1.6];
  const malla = (v, e) => ({ v, e });
  // cubo
  const cv = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) cv.push([x * 0.78, y * 0.78, z * 0.78]);
  const ce = [];
  cv.forEach((a, i) => cv.forEach((b, j) => j > i && a.filter((c, n) => c !== b[n]).length === 1 && ce.push([i, j])));
  // icosaedro
  const F = (1 + Math.sqrt(5)) / 2;
  const iv = [];
  for (const a of [-1, 1]) for (const b of [-F, F]) iv.push([0, a, b], [a, b, 0], [b, 0, a]);
  const ie = [];
  iv.forEach((a, i) => iv.forEach((b, j) => j > i && Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 2) < 0.01 && ie.push([i, j])));
  const nrm = Math.hypot(1, F) / 1.05;
  // toro
  const tv = [], te = [], MA = 10, MI = 6;
  for (let i = 0; i < MA; i++) for (let j = 0; j < MI; j++) {
    const a = (i * TAU) / MA, b = (j * TAU) / MI, r = 0.75 + 0.33 * Math.cos(b);
    tv.push([Math.cos(a) * r, 0.33 * Math.sin(b), Math.sin(a) * r]);
    te.push([i * MI + j, i * MI + ((j + 1) % MI)], [i * MI + j, ((i + 1) % MA) * MI + j]);
  }
  const MALLAS = [malla(cv, ce), malla(iv.map(p => p.map(c => c / nrm)), ie), malla(tv, te)];
  const curva = (vals, p) => {
    if (p <= KF[0]) return vals[0];
    for (let i = 0; i < KF.length - 1; i++) if (p < KF[i + 1]) return lerp(vals[i], vals[i + 1], ease((p - KF[i]) / (KF[i + 1] - KF[i])));
    return vals[vals.length - 1];
  };
  const ROJO = [255, 59, 48];
  const onda = i => 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * 0.37 + 1) * 0.7 + Math.sin(i * 0.11) * 0.3);
  const draw = (g, w, h, t, k) => {
    const p = (t % LOOP) / LOOP;
    const ci = p < CORTES[1] ? 0 : p < CORTES[2] ? 1 : 2;
    const dc = (p - CORTES[ci]) * LOOP;
    const rojo = k.on ? k.c : ROJO;
    // visor con marcas de encuadre
    const vw = h, cx = vw / 2, cy = h / 2 - 1;
    g.strokeStyle = rgba(k.ink, 0.35);
    g.lineWidth = 1;
    g.beginPath();
    for (const [x, y, dx, dy] of [[1, 1, 1, 1], [vw - 1, 1, -1, 1], [1, h - 1, 1, -1], [vw - 1, h - 1, -1, -1]]) {
      g.moveTo(x, y + dy * 5);
      g.lineTo(x, y);
      g.lineTo(x + dx * 5, y);
    }
    g.stroke();
    // grabando
    // 14 parpadeos cada 18 s (tres vueltas): asi el video cierra el bucle
    if (Math.sin((t * 14 * TAU) / 18) > -0.3) {
      g.fillStyle = rgba(rojo, 1);
      g.beginPath();
      g.arc(vw - 5, 5, 1.6, 0, TAU);
      g.fill();
    }
    // objeto: rota segun los keyframes y entra con rebote en cada corte
    const sc = 0.55 + 0.45 * back(clamp(dc / 0.45));
    const rx = 0.35 + curva(KX, p) * 0.5, ry = (t * TAU) / 9 + curva(KY, p) * 1.2;
    const cX = Math.cos(rx), sX = Math.sin(rx), cY = Math.cos(ry), sY = Math.sin(ry);
    const D = 3.4, Fz = vw * 0.34 * sc * D;
    const M = MALLAS[ci];
    const pr = M.v.map(([x, y, z]) => {
      const x1 = x * cY + z * sY, z1 = -x * sY + z * cY;
      const y2 = y * cX - z1 * sX, z2 = y * sX + z1 * cX + D;
      return [cx + (x1 * Fz) / z2, cy + (y2 * Fz) / z2, z2];
    });
    g.fillStyle = rgba(k.c, 0.12);
    g.beginPath();
    g.ellipse(cx, h - 6, vw * 0.24 * sc, 2.2, 0, 0, TAU);
    g.fill();
    const atras = new Path2D(), delante = new Path2D();
    for (const [a, b] of M.e) {
      const P = pr[a][2] + pr[b][2] > 2 * D ? atras : delante;
      P.moveTo(pr[a][0], pr[a][1]);
      P.lineTo(pr[b][0], pr[b][1]);
    }
    g.lineWidth = 0.9;
    g.strokeStyle = rgba(k.c, 0.4);
    g.stroke(atras);
    g.lineWidth = 1.15;
    g.strokeStyle = rgba(k.c2, 0.95);
    g.stroke(delante);
    g.fillStyle = rgba(k.ink, 0.9);
    for (const [x, y, z] of pr) if (z < D) g.fillRect(x - 0.7, y - 0.7, 1.4, 1.4);
    // destello de corte
    const fl = (1 - clamp(dc / 0.22)) * 0.22;
    if (fl > 0) {
      g.fillStyle = rgba(k.ink, fl);
      g.fillRect(1, 1, vw - 2, h - 2);
    }
    // linea de tiempo
    const tx = vw + 8, tw = w - tx - 1;
    const X = q => tx + q * tw;
    g.fillStyle = rgba(k.ink, 0.25);
    for (let i = 0; i <= 16; i++) g.fillRect(X(i / 16) - 0.5, 0, 1, i % 4 ? 2 : 4);
    const chH = Math.round(h * 0.26), chY = 6;
    for (let j = 0; j < 3; j++) {
      const a = X(CORTES[j]) + (j ? 1 : 0), b = X(CORTES[j + 1]) - (j < 2 ? 1 : 0);
      g.beginPath();
      g.roundRect(a, chY, b - a, chH, 2.5);
      g.fillStyle = rgba(k.c, j === ci ? 0.55 : 0.25);
      g.fill();
      g.strokeStyle = rgba(k.c, 0.9);
      g.lineWidth = 1;
      g.stroke();
      // icono de la malla de cada clip
      const ix = a + chH * 0.5, iy = chY + chH / 2, s = chH * 0.22;
      g.strokeStyle = rgba(k.ink, j === ci ? 0.9 : 0.5);
      g.beginPath();
      if (j === 0) g.rect(ix - s, iy - s, s * 2, s * 2);
      else if (j === 1) for (let n = 0; n <= 6; n++) g[n ? 'lineTo' : 'moveTo'](ix + Math.cos((n * TAU) / 6 + Math.PI / 6) * s * 1.15, iy + Math.sin((n * TAU) / 6 + Math.PI / 6) * s * 1.15);
      else { g.arc(ix, iy, s * 1.1, 0, TAU); g.moveTo(ix + s * 0.45, iy); g.arc(ix, iy, s * 0.45, 0, TAU); }
      g.stroke();
    }
    // keyframes: se encienden al pasar el cabezal
    const ky = chY + chH + 5;
    for (const kf of KF) {
      const x = X(kf), d = (p - kf) * LOOP;
      const pop = d >= 0 && d < 0.35 ? 1 + 0.9 * (1 - d / 0.35) : 1;
      const s = 2.7 * pop;
      if (d >= 0 && d < 0.35) halo(g, k.c2, x, ky, 7, 1 - d / 0.35);
      g.beginPath();
      g.moveTo(x, ky - s);
      g.lineTo(x + s, ky);
      g.lineTo(x, ky + s);
      g.lineTo(x - s, ky);
      g.closePath();
      if (d >= 0) {
        g.fillStyle = rgba(k.c2, 1);
        g.fill();
      } else {
        g.strokeStyle = rgba(k.ink, 0.45);
        g.lineWidth = 1;
        g.stroke();
      }
    }
    // onda de audio
    const ay = ky + 5, ah = h - ay - 1;
    if (ah > 3) {
      const mid = ay + ah / 2, ph = X(p);
      for (let i = 0, x = tx; x < tx + tw; i++, x += 2.4) {
        const a = onda(i) * ah * 0.5;
        g.fillStyle = rgba(k.c2, x < ph ? 0.75 : 0.22);
        g.fillRect(x, mid - a, 1.4, a * 2);
      }
    }
    // cabezal
    const px = X(p);
    g.fillStyle = rgba(rojo, 1);
    g.fillRect(px - 0.65, 0, 1.3, h);
    g.beginPath();
    g.moveTo(px - 3, 0);
    g.lineTo(px + 3, 0);
    g.lineTo(px + 3, 2.5);
    g.lineTo(px, 5);
    g.lineTo(px - 3, 2.5);
    g.closePath();
    g.fill();
    halo(g, rojo, px, 2, 6, 0.7);
  };
  draw.quieto = 6 * 0.55;
  return draw;
}

const ESCENAS = { automatizacion: flujo, diseno: vector, web: seo, video: render };

export function dibujos({ cards, reduce }) {
  const mono = getComputedStyle(document.documentElement).getPropertyValue('--f-mono').trim() || 'monospace';
  const items = [];
  for (const card of cards) {
    const make = ESCENAS[card.dataset.open];
    const box = card.querySelector('.hc-anim');
    if (!make || !box) continue;
    box.textContent = '';
    // grabado como video (herramientas/grabar/dibujos.cjs): el navegador solo lo decodifica
    // En pantallas pequeñas las cuatro ilustraciones originales caben en
    // lienzos diminutos y no compiten con la sección elegida por la conexión.
    const rec = !matchMedia('(max-width: 760px)').matches && usar('dibujo-' + card.dataset.open);
    if (rec) { demoVideo(box, rec, { porProporcion: true }); continue; }
    const cv = box.appendChild(document.createElement('canvas'));
    const g = cv.getContext('2d');
    if (g) items.push({ card, box, cv, g, w: 0, h: 0, r: 0, draw: make(), pal: null, on: null });
  }
  if (!items.length) return;

  // solo se mide cuando el ResizeObserver avisa: leer clientWidth en cada fotograma, tras las escrituras
  // de estilo de las tarjetas (main.js), forzaba un recalculo de estilo por fotograma
  const vigia = new ResizeObserver(es => es.forEach(e => { const it = items.find(x => x.box === e.target); if (it) it.sucio = true; }));
  items.forEach(it => { it.sucio = true; vigia.observe(it.box); });
  const medir = it => {
    if (!it.sucio) return;
    it.sucio = false;
    const w = it.box.clientWidth, h = it.box.clientHeight;
    // el zoom de la pagina (movil) y la densidad de pantalla, con tope para no pintar de mas
    const r = Math.min(2.5, (devicePixelRatio || 1) * (it.cv.currentCSSZoom || 1));
    if (w === it.w && h === it.h && r === it.r) return;
    Object.assign(it, { w, h, r });
    it.cv.width = Math.max(1, Math.round(w * r));
    it.cv.height = Math.max(1, Math.round(h * r));
  };
  const paleta = it => {
    const on = it.card.classList.contains('on');
    if (it.pal && it.on === on) return it.pal;
    it.on = on;
    const s = getComputedStyle(it.card);
    const c = toRgb(s.getPropertyValue('--c'), [255, 109, 90]);
    const c2 = toRgb(s.getPropertyValue('--c2'), c);
    const osc = [10, 10, 15];
    // tarjeta activa: fondo de color, el dibujo pasa a tinta oscura
    it.pal = on ? { c: osc, c2: osc, ink: osc, bg: c, mono, on } : { c, c2, ink: [244, 241, 234], bg: [12, 22, 40], mono, on };
    return it.pal;
  };
  const dbg = location.search.includes('debug') ? (window.__dibujos = []) : null;
  let t = 0, last = 0, raf = 0, visible = true;
  const pintar = tt => {
    for (const it of items) {
      medir(it);
      if (!it.w || !it.h) continue;
      const g = it.g;
      // se borra el lienzo entero en pixeles: con el ancho CSS redondeado quedaba una columna sin borrar
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, it.cv.width, it.cv.height);
      g.setTransform(it.r, 0, 0, it.r, 0, 0);
      it.draw(g, it.w, it.h, tt ?? t, paleta(it));
    }
  };
  const quieto = () => {
    for (const it of items) {
      medir(it);
      if (!it.w || !it.h) continue;
      it.g.setTransform(1, 0, 0, 1, 0, 0);
      it.g.clearRect(0, 0, it.cv.width, it.cv.height);
      it.g.setTransform(it.r, 0, 0, it.r, 0, 0);
      it.draw(it.g, it.w, it.h, it.draw.quieto, paleta(it));
    }
  };
  const frame = now => {
    if (now - last < 32) { raf = requestAnimationFrame(frame); return; }
    t += Math.min(0.1, (now - last) / 1000);
    last = now;
    const a = dbg && performance.now();
    pintar();
    if (dbg) dbg.push(performance.now() - a);
    raf = requestAnimationFrame(frame);
  };
  const sync = () => {
    const on = visible && !document.hidden && !reduce.matches;
    if (on && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    if (!on && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (reduce.matches) quieto();
  };
  const hero = document.querySelector('.hero');
  if (hero) new IntersectionObserver(([e]) => { visible = e.intersectionRatio > 0; sync(); }, { threshold: [0, 0.01] }).observe(hero);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', sync);
  // al cambiar de tamano, o al llegar las fuentes, se repinta aunque el bucle este parado
  new ResizeObserver(() => (raf ? null : reduce.matches ? quieto() : pintar())).observe(hero || document.body);
  document.fonts?.ready.then(() => (raf ? null : reduce.matches ? quieto() : pintar()));
  // revision: ?debug permite congelar los dibujos en un instante exacto (window.__fijar(segundos))
  if (dbg) window.__fijar = tt => { visible = false; sync(); pintar(tt); };
  // grabador (herramientas/grabar/dibujos.cjs): un fotograma de una escena, con transparencia, a cualquier tamano
  if (/[?&]grabar/.test(location.search)) {
    const lienzo = document.createElement('canvas');
    window.__dibujos = {
      escenas: items.map(it => it.card.dataset.open),
      cuadro(i, tt, w, h, r) {
        const it = items[i];
        lienzo.width = Math.round(w * r);
        lienzo.height = Math.round(h * r);
        const g = lienzo.getContext('2d');
        g.setTransform(r, 0, 0, r, 0, 0);
        g.clearRect(0, 0, w, h);
        it.draw(g, w, h, tt, paleta(it));
        return lienzo.toDataURL('image/png').slice(22);
      },
    };
  }
  pintar();
  sync();
}
