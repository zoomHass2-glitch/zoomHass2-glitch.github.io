// Portadilla de la seccion 01: una cinta que avanza sin fin de izquierda a derecha.
// A la izquierda de la linea, cada tarjeta es un problema de oficina (torcido, desordenado) y flota
// entre restos de trabajo manual (Ctrl+C, #REF!, re: fwd:). Al tocar la linea, la parte que la roza
// se deshace en caracteres de JSON que se sueltan, y al otro lado sale convertida en el lienzo real
// de la plantilla de n8n que lo resuelve.
// Idea tomada del hero de higgsfield.ai/higgsfield-api: alli el video cruza una linea fija y sale
// convertido en ceros y unos.
// Las tarjetas solo animan transform y opacity; los glifos, la linea y las chispas van en dos canvas
// 2D (uno detras de las tarjetas y otro delante), con letras ya pintadas que se copian con drawImage.

// Plantillas reales de n8n.io/workflows/<id>; la captura es su lienzo (sin las notas adhesivas)
export const CASOS = [
  { id: 4376, area: 'Finanzas', prob: 'Facturas que se teclean a mano', pasos: ['Abrir cada correo', 'Descargar el PDF', 'Copiar los datos a Excel'], sol: 'Facturas del correo a Google Sheets, leídas con IA', nodos: 9 },
  { id: 10581, area: 'Contabilidad', prob: 'Conciliar el banco línea por línea', pasos: ['Exportar el extracto', 'Buscar cada factura', 'Marcar lo que cuadra'], sol: 'Conciliación de extracto y facturas con GPT', nodos: 16 },
  { id: 8773, area: 'Ventas', prob: 'Leads que se enfrían sin respuesta', pasos: ['Formulario sin dueño', 'Nadie lo califica', 'Seguimiento tarde'], sol: 'Calificación BANT y seguimiento por WhatsApp o correo', nodos: 12 },
  { id: 4966, area: 'Atención', prob: 'WhatsApp sin contestar fuera de horario', pasos: ['Mensajes de noche', 'Respuestas repetidas', 'Clientes que se van'], sol: 'Bot de WhatsApp que responde con tus documentos', nodos: 13 },
  { id: 6491, area: 'Agenda', prob: 'Citas olvidadas y clientes que no vuelven', pasos: ['Recordar por teléfono', 'Pedir la reseña', 'Volver a escribir'], sol: 'Recordatorios, encuesta y reenganche por SMS', nodos: 10 },
  { id: 4448, area: 'Onboarding', prob: 'Clientes nuevos esperando la bienvenida', pasos: ['Leer el formulario', 'Armar la lista', 'Escribir el correo'], sol: 'Bienvenida personalizada con Gemini al llegar el formulario', nodos: 9 },
  { id: 5391, area: 'Cobros', prob: 'Cobros atrasados que nadie persigue', pasos: ['Revisar la hoja', 'Ver quién debe', 'Escribir uno por uno'], sol: 'Recordatorios de cobro redactados con GPT', nodos: 12 },
  { id: 4893, area: 'Reportes', prob: 'El resumen del día se arma a mano', pasos: ['Leer todo el correo', 'Sacar lo importante', 'Mandarlo al equipo'], sol: 'Resumen diario del correo con GPT-4o, por Gmail', nodos: 9 },
];

// restos de trabajo manual que flotan hacia la linea
const GLIFOS = [
  'Ctrl+C', 'Ctrl+V', '=SUMA(B2:B90)', 'RD$', 're: fwd: re:', 'pendiente', 'factura_final_v3.pdf', '#REF!',
  '¿lo enviaste?', 'copiar', 'pegar', 'otra vez', 'llamar mañana', 'ITBIS 18%', 'sin responder', 'Excel',
  'buscar en el correo', 'recordatorio', '(3) no leídos', 'urgente', 'Ctrl+Z', '=BUSCARV(', 'adjunto.pdf', 'a mano',
];
const CALIENTES = new Set(['#REF!', 'urgente', 'sin responder', 'pendiente', '(3) no leídos']);
const CHARS = '{}[]:,"01=<>/.';
const INK = '#f4f1ea', HOT = '#ff6d5a', CARD = '#15151c';

import { usar, demoVideo } from './demo-video.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');

const probHTML = c => `
  <span class="ap-area">${c.area}</span>
  <b class="ap-prob">${c.prob}</b>
  <ul class="ap-steps">${c.pasos.map(p => `<li>${p}</li>`).join('')}</ul>
  <span class="ap-hand">A mano</span>`;
const flowHTML = c => `
  <img src="assets/img/auto/n8n-${c.id}.webp" alt="" width="900" height="563" decoding="async">
  <span class="ap-badge"><i></i>n8n</span>
  <span class="ap-farea">${c.area}</span>
  <span class="ap-cap"><b>${c.sol}</b><small><span>Plantilla ${c.id}</span><span>${c.nodos} nodos</span></small></span>`;

// numero pseudoaleatorio estable por celda
const hash = (a, b, c = 0) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export function cinta(root) {
  const band = root.querySelector('.ap-band');
  const left = band.querySelector('.ap-left');
  const right = band.querySelector('.ap-right');
  const line = band.querySelector('.ap-line');
  const cvB = band.querySelector('.ap-bg');
  const cvF = band.querySelector('.ap-fx');
  const gB = cvB.getContext('2d');
  const gF = cvF.getContext('2d');

  // lista para lectores de pantalla (la cinta se oculta a ellos)
  const sr = root.querySelector('.ap-sr');
  if (sr) sr.innerHTML = CASOS.map(c => `<li>${c.prob}: ${c.sol} (plantilla ${c.id} de n8n)</li>`).join('');

  let cards = []; // { p, f, k } pares problema/flujo
  const TAG = 26; // franja de las etiquetas
  // V: en movil vertical la cinta es una columna que baja y la linea es horizontal
  const vMode = matchMedia('(max-width: 600px) and (orientation: portrait)');
  let V = false;
  let W = 0, H = 0, CW = 0, CH = 0, SA = 0, SX = 0, pitch = 0, L = 0, LP = 0, LA = 0, X0 = 0, dpr = 1;
  let off = 0, last = 0, raf = 0, visible = false, open = true, clock = 0;

  /* ---------- letras ya pintadas ---------- */
  let sprites = new Map();
  const sprite = (txt, color, px) => {
    const key = txt + color + px + dpr;
    let s = sprites.get(key);
    if (s) return s;
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    const font = `500 ${px}px "Geist Mono", ui-monospace, monospace`;
    g.font = font;
    const w = Math.ceil(g.measureText(txt).width) + 2;
    c.width = Math.max(1, Math.round(w * dpr));
    c.height = Math.round((px + 4) * dpr);
    g.scale(dpr, dpr);
    g.font = font;
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(txt, 1, (px + 4) / 2);
    s = { c, w, h: px + 4 };
    sprites.set(key, s);
    return s;
  };
  document.fonts?.ready.then(() => { sprites = new Map(); if (!raf) place(0); });

  const build = copies => {
    left.replaceChildren();
    right.replaceChildren();
    cards = [];
    for (let r = 0; r < copies; r++)
      CASOS.forEach((c, i) => {
        const p = document.createElement('div');
        p.className = 'ap-card ap-p';
        p.innerHTML = probHTML(c);
        const f = document.createElement('div');
        f.className = 'ap-card ap-f';
        f.innerHTML = flowHTML(c);
        left.append(p);
        right.append(f);
        const k = r * CASOS.length + i;
        // desorden propio de cada tarjeta mientras es problema
        cards.push({ p, f, k, rot: Math.sin(k * 1.7 + 0.4) * 7, dy: Math.cos(k * 2.3) * 0.11 });
      });
  };

  /* ---------- glifos de trabajo manual (detras de las tarjetas) ---------- */
  // un carril por fila (en vertical, por columna): los textos de un carril no se pisan entre si
  let glyphs = [];
  let gi = 0;
  const nextWord = () => GLIFOS[gi++ % GLIFOS.length];
  const seedGlyphs = () => {
    const lanes = V ? Math.max(2, Math.floor((W - 12) / 120)) : Math.max(4, Math.floor((H - TAG - 10) / 22));
    const per = V ? 2 : 1;
    glyphs = [];
    for (let l = 0; l < lanes; l++)
      for (let k = 0; k < per; k++)
        glyphs.push({
          t: nextWord(),
          lane: l,
          lanes,
          al: (LP / per) * k + Math.random() * (LP / per) * 0.8,
          sp: 0.6 + ((l * 7) % 5) * 0.12,
          a: 0.2 + Math.random() * 0.22,
          px: (l * 5) % 7 === 0 ? 13 : 11,
        });
  };

  const measure = () => {
    V = vMode.matches;
    band.classList.toggle('is-v', V);
    // la cinta va de borde a borde de la ventana: las tarjetas salen por el filo de la pantalla y no se
    // cortan en el margen. Margenes negativos en px locales (se descuenta el zoom del deck)
    const par = band.parentElement;
    const pr = par.getBoundingClientRect();
    const pz = par.clientWidth ? pr.width / par.clientWidth : 1;
    band.style.marginLeft = `${(-pr.left / pz).toFixed(2)}px`;
    band.style.marginRight = `${(-(document.documentElement.clientWidth - pr.right) / pz).toFixed(2)}px`;
    // todo en px locales de la cinta: el zoom con el que el deck encaja la pantalla no afecta
    W = band.clientWidth;
    H = band.offsetHeight;
    const probe = left.firstElementChild || null;
    CW = probe ? probe.offsetWidth : 300;
    CH = probe ? probe.offsetHeight : 190;
    SA = V ? CH : CW; // tamano de la tarjeta en el sentido de la marcha
    SX = V ? CW : CH; // y en el otro
    LA = V ? H : W; // largo del recorrido
    pitch = SA + Math.max(18, SA * (V ? 0.14 : 0.09));
    // la linea un poco pasada la mitad: se ve mas camino de problema
    LP = Math.round(V ? H / 2 : W * (W < 700 ? 0.5 : 0.52));
    // posicion fija en el otro sentido: centrada
    X0 = V ? (W - CW) / 2 : TAG + (H - TAG - CH) / 2;
    band.style.setProperty('--lx', LP + 'px');
    for (const [el, prop] of [[left, V ? 'height' : 'width'], [right, V ? 'top' : 'left'], [line, V ? 'top' : 'left']]) {
      el.style.cssText = '';
      el.style[prop] = LP + 'px';
    }
    // nitidez: pixeles del dispositivo por el zoom con el que el deck encaja la pantalla
    const zoom = W ? band.getBoundingClientRect().width / W : 1;
    const nd = Math.min(2.5, Math.max(1, (devicePixelRatio || 1) * zoom));
    if (Math.abs(nd - dpr) > 0.01) { dpr = nd; sprites = new Map(); }
    for (const cv of [cvB, cvF]) {
      cv.width = Math.max(1, Math.round(W * dpr));
      cv.height = Math.max(1, Math.round(H * dpr));
      cv.style.width = W + 'px';
      cv.style.height = H + 'px';
    }
    const copies = Math.max(1, Math.ceil((LA + pitch * 2) / (pitch * CASOS.length)));
    if (cards.length !== copies * CASOS.length) build(copies);
    L = pitch * cards.length;
    seedGlyphs();
  };

  // de (a lo largo, a lo ancho) a (x, y) de la cinta
  const P = (a, b) => (V ? [b, a] : [a, b]);
  const rectAB = (g, a, b, da, db) => (V ? g.rect(b, a, db, da) : g.rect(a, b, da, db));

  const sparks = [];
  const bits = [];
  const emitSparks = n => {
    for (let i = 0; i < n; i++) {
      const along = LP + (Math.random() - 0.3) * 6;
      const across = X0 + Math.random() * SX;
      const va = (Math.random() * 1.4 - 0.2) * 90, vb = (Math.random() - 0.5) * 70;
      sparks.push({ a: along, b: across, va, vb, life: 1, hot: Math.random() < 0.35 });
    }
  };

  const tf = (a, b, rot = 0, sc = 1) => {
    const [x, y] = P(a, b);
    return `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)` + (rot || sc !== 1 ? ` rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})` : '');
  };

  /* ---------- la tarjeta que toca la linea se deshace en caracteres ---------- */
  const CA = 8.6, CB = 12; // celda a lo largo y a lo ancho (px)
  const dissolve = (a, dt, k) => {
    const Z = SA * 0.42; // ancho de la zona que se convierte
    const z0 = Math.max(a, LP - Z);
    if (z0 >= LP) return;
    const g = gF;
    g.save();
    // recorte: la tarjeta (esquinas redondas, dentro del borde) y solo lo que queda antes de la linea
    g.beginPath();
    const [rx, ry] = P(a + 1.5, X0 + 1.5);
    const [rw, rh] = V ? [SX - 3, SA - 3] : [SA - 3, SX - 3];
    g.roundRect(rx, ry, rw, rh, 12.5);
    g.clip();
    g.beginPath();
    rectAB(g, z0, X0, LP - z0, SX);
    g.clip();
    // tapa del color de la tarjeta: el texto de la tarjeta se borra hacia la linea
    const [gx0, gy0] = P(LP - Z, 0), [gx1, gy1] = P(LP - Z * 0.45, 0);
    const grad = g.createLinearGradient(gx0, gy0, gx1, gy1);
    grad.addColorStop(0, 'rgba(21,21,28,0)');
    grad.addColorStop(1, 'rgba(21,21,28,1)');
    g.fillStyle = grad;
    g.beginPath();
    rectAB(g, z0, X0, LP - z0, SX);
    g.fill();
    // rejilla de caracteres pegada a la tarjeta (se mueve con ella)
    const tick = Math.floor(clock * 9);
    const i0 = Math.max(0, Math.floor((z0 - a) / CA));
    const rows = Math.floor((SX - 10) / CB);
    for (let i = i0; a + i * CA < LP; i++) {
      const al = a + i * CA;
      const u = Math.min(1, Math.max(0, (al - (LP - Z)) / Z));
      const p = Math.pow(u, 1.4) * 1.08;
      for (let j = 0; j < rows; j++) {
        const h = hash(i, j, k);
        // algunas celdas parpadean: cambian de caracter a saltos
        const fl = h < 0.18 ? tick : 0;
        if (hash(i, j, k + 7 + fl) > p) continue;
        const hot = h > 0.9;
        const ch = CHARS[Math.floor(hash(i, j, k + 3 + fl) * CHARS.length)];
        const s = sprite(ch, hot ? HOT : INK, 10);
        g.globalAlpha = (hot ? 0.95 : 0.35 + 0.6 * u);
        const [x, y] = P(al, X0 + 5 + j * CB);
        g.drawImage(s.c, x, y, s.w, s.h);
        // las de la punta se sueltan
        if (dt > 0 && u > 0.55 && Math.random() < dt * 0.55 * u) {
          bits.push({ a: al, b: X0 + 5 + j * CB, va: speed() * (Math.random() * 0.9 - 0.45) - 24, vb: (Math.random() - 0.5) * 46, life: 1, ch, hot });
        }
      }
    }
    g.restore();
    g.globalAlpha = 1;
  };

  /* ---------- la linea: siempre encendida, quebrada como un rayo ---------- */
  let jag = [], jagT = 0;
  const drawLine = (crossing, dt) => {
    const g = gF;
    const from = V ? 0 : TAG, to = V ? W : H;
    jagT -= dt;
    if (jagT <= 0 || !jag.length) {
      jagT = crossing ? 0.03 : 0.09;
      jag = [];
      for (let b = from; b <= to + 7; b += 7) {
        const inCard = b > X0 - 8 && b < X0 + SX + 8;
        const amp = crossing ? (inCard ? 4.2 : 1.6) : 1.1;
        jag.push([b, (Math.random() - 0.5) * 2 * amp]);
      }
    }
    const path = () => {
      g.beginPath();
      jag.forEach(([b, d], n) => {
        const [x, y] = P(LP + d, b);
        n ? g.lineTo(x, y) : g.moveTo(x, y);
      });
    };
    // degradado a lo largo: se apaga en los extremos
    const [ax, ay] = P(LP, from), [bx, by] = P(LP, to);
    const fade = (r, gg, b, al) => {
      const gr = g.createLinearGradient(ax, ay, bx, by);
      gr.addColorStop(0, `rgba(${r},${gg},${b},0)`);
      gr.addColorStop(0.12, `rgba(${r},${gg},${b},${al})`);
      gr.addColorStop(0.88, `rgba(${r},${gg},${b},${al})`);
      gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
      return gr;
    };
    g.globalCompositeOperation = 'lighter';
    path();
    g.lineJoin = 'round';
    g.strokeStyle = fade(255, 109, 90, crossing ? 0.32 : 0.16);
    g.lineWidth = crossing ? 9 : 6;
    g.stroke();
    g.strokeStyle = fade(255, 150, 130, crossing ? 0.45 : 0.25);
    g.lineWidth = 3;
    g.stroke();
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = fade(244, 241, 234, crossing ? 1 : 0.85);
    g.lineWidth = 1.4;
    g.stroke();
  };

  const place = dt => {
    let crossing = false;
    const lead = V ? TAG : 0; // en vertical las tarjetas asoman por debajo de la etiqueta
    const sp = speed();

    // fondo: restos de trabajo manual que avanzan hacia la linea
    gB.setTransform(1, 0, 0, 1, 0, 0);
    gB.clearRect(0, 0, cvB.width, cvB.height);
    gB.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const q of glyphs) {
      const s = sprite(q.t, CALIENTES.has(q.t) ? HOT : INK, q.px);
      const len = V ? s.h : s.w;
      q.al += sp * q.sp * dt;
      if (q.al + len > LP - 6) {
        q.t = nextWord();
        q.al = -len - Math.random() * LA * 0.18;
      }
      const fi = Math.min(1, Math.max(0, (q.al + len - lead) / 70));
      const fo = Math.min(1, Math.max(0, (LP - q.al - len) / 110));
      const al = q.a * fi * fo;
      if (al <= 0.01) continue;
      // posicion en el otro sentido: el centro de su carril
      const cell = V ? (W - 12) / q.lanes : (H - TAG - 10) / q.lanes;
      const b0 = V ? 6 + q.lane * cell + Math.max(0, (cell - s.w) / 2) : TAG + 5 + q.lane * cell + (cell - s.h) / 2;
      const [x, y] = P(q.al, b0);
      gB.globalAlpha = al;
      gB.drawImage(s.c, x, y, s.w, s.h);
    }
    gB.globalAlpha = 1;

    gF.setTransform(1, 0, 0, 1, 0, 0);
    gF.clearRect(0, 0, cvF.width, cvF.height);
    gF.setTransform(dpr, 0, 0, dpr, 0, 0);

    for (const c of cards) {
      // posicion: entra por el principio, sale por el final y vuelve a empezar
      const a = ((c.k * pitch + off) % L + L) % L - pitch;
      // cuanto le falta al borde delantero para llegar a la linea (0 = ya la toca)
      const d = Math.min(1, Math.max(0, (LP - (a + SA)) / (LA * (V ? 0.4 : 0.34))));
      const e = d * d * (3 - 2 * d);
      const fadeIn = Math.min(1, Math.max(0, (a + SA - lead) / (V ? SA * 0.7 : LA * 0.22)));
      const fadeOut = Math.min(1, Math.max(0, (LA - lead - a) / (V ? SA * 0.7 : LA * 0.16)));
      if (a < LP && a + SA > LP) {
        crossing = true;
        dissolve(a, dt, c.k % CASOS.length);
      }
      if (a + SA > -2 && a < LP + 2) {
        c.p.style.transform = tf(a, X0 + e * c.dy * (V ? CW * 0.7 : CH), e * c.rot, 1 - e * 0.08);
        c.p.style.opacity = fadeIn.toFixed(3);
        c.p.style.visibility = '';
      } else c.p.style.visibility = 'hidden';
      if (a + SA > LP - 2 && a < LA + 2) {
        c.f.style.transform = tf(a - LP, X0);
        c.f.style.opacity = fadeOut.toFixed(3);
        c.f.style.visibility = '';
      } else c.f.style.visibility = 'hidden';
    }
    line.classList.toggle('on', crossing);

    // caracteres sueltos que se quedan atras flotando
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.life -= dt * 0.8;
      if (b.life <= 0) { bits.splice(i, 1); continue; }
      b.a += b.va * dt;
      b.b += b.vb * dt;
      const s = sprite(b.ch, b.hot ? HOT : INK, 10);
      const [x, y] = P(b.a, b.b);
      gF.globalAlpha = b.life * (b.hot ? 0.9 : 0.6);
      gF.drawImage(s.c, x, y, s.w, s.h);
    }
    if (bits.length > 260) bits.splice(0, bits.length - 260);
    gF.globalAlpha = 1;

    drawLine(crossing, dt);

    // chispas del lado del flujo: solo mientras una tarjeta atraviesa la linea
    if (dt > 0 && crossing) emitSparks(Math.min(6, Math.round(dt * 110)));
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt * 1.6;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      s.a += s.va * dt;
      s.b += s.vb * dt;
      const [x, y] = P(s.a, s.b);
      gF.globalAlpha = s.life;
      gF.fillStyle = s.hot ? HOT : INK;
      gF.fillRect(x, y, s.hot ? 2 : 1.5, s.hot ? 2 : 1.5);
    }
    gF.globalAlpha = 1;
  };

  const speed = () => (V ? 40 : Math.max(46, Math.min(82, W * 0.055)));
  const frame = now => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    clock += dt;
    off += speed() * dt;
    if (off > L * 1000) off -= L * 1000;
    place(dt);
    raf = requestAnimationFrame(frame);
  };

  const run = () => {
    if (raf || enVideo || reduce.matches || !visible || !open) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const sync = () => (visible && open && !reduce.matches ? run() : stop());

  // grabada (herramientas/grabar/cinta.cjs): si la caja tiene la proporcion de una grabacion, va el
  // video y la cinta viva se para; si no (ventanas raras), sigue en vivo
  const rec = usar('cinta');
  const vid = rec && demoVideo(band, rec, { porProporcion: true });
  let enVideo = false;
  const vsync = () => vid && (enVideo && open ? vid.show() : vid.hide());
  const modo = () => {
    if (!vid) return;
    const ar = band.clientWidth / Math.max(1, band.clientHeight);
    const on = Object.values(rec).some(f => f && f.src && Math.abs(Math.log(f.ancho / f.alto / ar)) < 0.1);
    if (on === enVideo) return;
    enVideo = on;
    band.classList.toggle('cinta-vid', on);
    if (on) stop();
    vsync();
    sync();
  };

  const relayout = () => {
    modo();
    measure();
    if (enVideo) return;
    // quieta (movimiento reducido): una tarjeta a medio cruzar la linea
    if (!raf) {
      if (!off) off = LP - SA * 0.62 + pitch * 2;
      place(0);
    }
  };

  build(1);
  relayout();
  // grabador (herramientas/grabar/cinta.cjs): la cinta vuelve a su posicion cada L / velocidad segundos
  if (/[?&]grabar/.test(location.search)) window.__cinta = { periodo: () => L / speed() };
  new ResizeObserver(relayout).observe(band);
  addEventListener('resize', relayout);
  new IntersectionObserver(([e]) => {
    visible = e.intersectionRatio > 0;
    if (visible) relayout();
    sync();
  }, { threshold: [0, 0.01] }).observe(band);
  reduce.addEventListener?.('change', sync);
  vMode.addEventListener?.('change', relayout);

  return {
    show() { open = true; relayout(); sync(); vsync(); },
    hide() { open = false; sync(); vsync(); },
  };
}
