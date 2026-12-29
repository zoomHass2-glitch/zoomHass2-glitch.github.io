// Portadilla de la seccion 01: una cinta que avanza sin fin de izquierda a derecha.
// A la izquierda de la linea, cada tarjeta es un problema de oficina (torcido, desordenado) y flota
// entre restos de trabajo manual (Ctrl+C, #REF!, re: fwd:). Al acercarse, sus tres pasos a mano se
// sueltan de la lista como fichas y se colocan en fila; cada ficha se encoge en un nodo a mano y, al
// cruzar la linea, sale convertida en el nodo real de n8n que hace ese paso (Gmail, OpenAI, Sheets...).
// Ya al otro lado el flujo se ejecuta (pulso, cables en verde, "1 item") y se aparta para dejar la
// captura de la plantilla real de n8n que lo resuelve.
// Las tarjetas solo animan transform y opacity; los glifos, las fichas, los nodos y la linea van en dos
// canvas 2D (uno detras de las tarjetas y otro delante), con letras e iconos ya pintados que se copian
// con drawImage.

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
const INK = '#f4f1ea', HOT = '#ff6d5a', CARD = '#15151c';

import { usar, demoVideo } from './demo-video.js';
import { ICONS } from './n8n-icons.js';

import { reduce, alAcabarResize } from './quieto.js';

const probHTML = c => `
  <span class="ap-area">${c.area}</span>
  <b class="ap-prob">${c.prob}</b>
  <ul class="ap-steps">${c.pasos.map(p => `<li>${p}</li>`).join('')}</ul>
  <span class="ap-hand">A mano</span>`;
const flowHTML = c => `
  <img src="assets/img/auto/n8n-${c.id}-480.webp" srcset="assets/img/auto/n8n-${c.id}-480.webp 480w, assets/img/auto/n8n-${c.id}.webp 900w" sizes="340px" alt="" width="900" height="563" decoding="async">
  <span class="ap-badge"><i></i>n8n</span>
  <span class="ap-farea">${c.area}</span>
  <span class="ap-cap"><b>${c.sol}</b><small><span>Plantilla ${c.id}</span><span>${c.nodos} nodos</span></small></span>`;

const TAU = Math.PI * 2;
const ease3 = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// los tres nodos de cada caso: un paso de la lista a mano cada uno ([icono, nombre en el lienzo])
const NODOS = {
  4376: [['gmail', 'Gmail'], ['openai', 'OpenAI'], ['sheets', 'Sheets']],
  10581: [['drive', 'Drive'], ['openai', 'OpenAI'], ['sheets', 'Sheets']],
  8773: [['webhook', 'Formulario'], ['agent', 'Agente IA'], ['whatsapp', 'WhatsApp']],
  4966: [['whatsapp', 'WhatsApp'], ['agent', 'Agente IA'], ['docs', 'Docs']],
  6491: [['calendar', 'Calendar'], ['wait', 'Espera'], ['whatsapp', 'SMS']],
  4448: [['webhook', 'Formulario'], ['gemini', 'Gemini'], ['gmail', 'Gmail']],
  5391: [['sheets', 'Sheets'], ['openai', 'OpenAI'], ['gmail', 'Gmail']],
  4893: [['schedule', 'Cada día'], ['openai', 'GPT-4o'], ['gmail', 'Gmail']],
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
  const TAG = 0; // franja de las etiquetas (ya no hay etiquetas: la cinta usa todo el alto)
  // V: en movil vertical la cinta es una columna que baja y la linea es horizontal
  const vMode = matchMedia('(max-width: 600px) and (orientation: portrait)');
  let V = false;
  let W = 0, H = 0, CW = 0, CH = 0, SA = 0, SX = 0, pitch = 0, L = 0, LP = 0, LA = 0, X0 = 0, dpr = 1;
  let off = 0, last = 0, raf = 0, visible = false, open = true, clock = 0;

  /* ---------- letras ya pintadas ---------- */
  let sprites = new Map();
  const sprite = (txt, color, px, peso = 500) => {
    const key = txt + color + px + peso + dpr;
    let s = sprites.get(key);
    if (s) return s;
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    const font = `${peso} ${px}px "Geist Mono", ui-monospace, monospace`;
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
  document.fonts?.ready.then(() => { sprites = new Map(); if (!raf && visible && !enVideo && cards.length) place(0); });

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
        cards.push({ p, f, k, lis: [...p.querySelectorAll('.ap-steps li')], a: 0, rot: Math.sin(k * 1.7 + 0.4) * 7, dy: Math.cos(k * 2.3) * 0.11 });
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

  const ajustarAncho = () => {
    V = vMode.matches;
    band.classList.toggle('is-v', V);
    // la cinta va de borde a borde de la ventana: las tarjetas salen por el filo de la pantalla y no se
    // cortan en el margen. Margenes negativos en px locales (se descuenta el zoom del deck)
    const par = band.parentElement;
    const pr = par.getBoundingClientRect();
    const pz = par.clientWidth ? pr.width / par.clientWidth : 1;
    band.style.marginLeft = `${(-pr.left / pz).toFixed(2)}px`;
    band.style.marginRight = `${(-(document.documentElement.clientWidth - pr.right) / pz).toFixed(2)}px`;
  };
  const measure = () => {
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
    medirPasos();
  };

  // de (a lo largo, a lo ancho) a (x, y) de la cinta
  const P = (a, b) => (V ? [b, a] : [a, b]);
  const rectAB = (g, a, b, da, db) => (V ? g.rect(b, a, db, da) : g.rect(a, b, da, db));

  const tf = (a, b, rot = 0, sc = 1) => {
    const [x, y] = P(a, b);
    return `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)` + (rot || sc !== 1 ? ` rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})` : '');
  };

  /* ---------- iconos de nodo, pintados una vez a su tamano ---------- */
  const fuentes = new Map(); // clave -> Image cargada
  const iconos = new Map(); // clave+tamano -> canvas
  const fuente = key => {
    if (fuentes.has(key)) return fuentes.get(key);
    const ic = ICONS[key];
    const im = new Image();
    fuentes.set(key, im);
    im.onload = () => { if (!raf && visible && !enVideo && cards.length) place(0); };
    if (ic?.img) im.src = ic.img;
    else if (ic?.svg) im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ic.svg.replace(/currentColor/g, ic.color || '#f4f1ea').replace('<svg ', '<svg width="48" height="48" '));
    return im;
  };
  const icono = (key, px) => {
    const k = key + px + dpr;
    let c = iconos.get(k);
    if (c) return c;
    const im = fuente(key);
    if (!im.complete || !im.naturalWidth) return null;
    c = document.createElement('canvas');
    c.width = c.height = Math.max(1, Math.round(px * dpr));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    iconos.set(k, c);
    return c;
  };

  /* ---------- geometria de la costura, en px de la tarjeta ---------- */
  // tres nodos en fila a lo ancho de la tarjeta; los pasos de la lista (DOM) se miden una vez
  const FX = [0.2, 0.5, 0.8];
  let S = 54, YN = 90, PASOS = [], FS = 10, TINTA = 'rgba(244,241,234,0.7)';
  const medirPasos = () => {
    S = Math.round(Math.min(CH * 0.27, CW * 0.17));
    YN = CH * 0.56;
    const lis = left.firstElementChild ? [...left.firstElementChild.querySelectorAll('.ap-steps li')] : [];
    FS = lis[0] ? parseFloat(getComputedStyle(lis[0]).fontSize) || 10 : 10;
    const card = left.firstElementChild;
    PASOS = lis.map(li => ({ x: li.offsetLeft + (card?.clientLeft || 0), y: li.offsetTop + (card?.clientTop || 0) + li.offsetHeight / 2, h: li.offsetHeight }));
    TINTA = lis[0] ? getComputedStyle(lis[0]).color : TINTA;
  };
  // a lo largo de la marcha, la coordenada del nodo dentro de la tarjeta
  const nodoA = j => (V ? YN : FX[j] * CW);
  const nodoB = j => (V ? FX[j] * CW : YN);

  const sparks = [];
  const emitSparks = (n, b0, b1) => {
    for (let i = 0; i < n; i++)
      sparks.push({ a: LP + (Math.random() - 0.2) * 4, b: b0 + Math.random() * (b1 - b0), va: (Math.random() * 1.2 + 0.1) * 80, vb: (Math.random() - 0.5) * 60, life: 1, hot: Math.random() < 0.5 });
  };

  /* ---------- lado izquierdo: los pasos se sueltan de la lista y se vuelven fichas ---------- */
  const fichas = (g, c, u, Xc, e) => {
    const caso = CASOS[c.k % CASOS.length];
    const pa = ease3((u + 0.8) / 0.45); // se despegan y se colocan sobre su nodo
    c.lis.forEach((li, j) => {
      // cambio en seco: la ficha nace encima del renglon, identica, y el renglon se apaga
      const v = pa > 0 ? '0' : '';
      if (li.style.opacity !== v) li.style.opacity = v;
    });
    if (pa <= 0 || !PASOS.length) return;
    g.save();
    g.beginPath();
    rectAB(g, -40, 0, LP + 40, V ? W : H);
    g.clip();
    const [cx, cy] = P(c.a + SA / 2, Xc + SX / 2);
    g.translate(cx, cy);
    g.rotate((e * c.rot * Math.PI) / 180);
    g.scale(1 - e * 0.08, 1 - e * 0.08);
    g.translate(-CW / 2, -CH / 2);
    for (let j = 0; j < 3; j++) {
      const pz = PASOS[j];
      if (!pz) continue;
      const txt = caso.pasos[j];
      const s = sprite(txt, TINTA, FS, 400);
      const box = FS * 0.85, gap = FS * 0.7;
      // cuanto le falta al nodo para tocar la linea: la ficha se encoge en un nodo a mano (discontinuo)
      const dist = LP - (c.a + nodoA(j));
      const m = ease3(1 - (dist - S * 0.55) / (SA * 0.32));
      const w0 = box + gap + s.w + 14, h0 = Math.max(pz.h + 8, FS + 12);
      // salida: el renglon de la lista; colocada: centrada sobre su nodo; al final: el nodo
      const x0 = pz.x - 7 + w0 / 2, y0 = pz.y;
      // colocadas en escalera que baja hacia la derecha (mismo orden que la lista, no se cruzan), entre el titulo y el sello "A mano"
      const x1 = Math.min(CW - w0 / 2 - 8, Math.max(w0 / 2 + 8, FX[j] * CW)), y1 = CH * (0.52 + 0.12 * j);
      const xa = x0 + (x1 - x0) * pa, ya = y0 + (y1 - y0) * pa;
      const X = xa + (FX[j] * CW - xa) * m, Y = ya + (YN - ya) * m;
      const w = w0 + (S - w0) * m, h = h0 + (S - h0) * m;
      const r = h0 / 2 + (8 - h0 / 2) * m;
      g.globalAlpha = 1;
      g.fillStyle = m > 0.01 ? '#1d1d24' : CARD;
      g.beginPath();
      g.roundRect(X - w / 2, Y - h / 2, w, h, r);
      g.fill();
      g.setLineDash([4, 3]);
      g.lineWidth = 1.2;
      g.strokeStyle = `rgba(244,241,234,${0.58 * Math.min(1, pa * 3)})`;
      g.stroke();
      g.setLineDash([]);
      // contenido: casilla y texto, que se apagan al encogerse
      const ta = Math.max(0, 1 - m * 2.2);
      if (ta > 0) {
        g.globalAlpha = ta;
        const lx = X - w / 2 + 7;
        g.strokeStyle = 'rgba(244,241,234,0.45)';
        g.lineWidth = 1;
        g.strokeRect(lx + 0.5, Y - box / 2 + 0.5, box, box);
        g.drawImage(s.c, lx + box + gap, Y - s.h / 2, s.w, s.h);
      }
      // en el nodo a mano, un signo de mano: tres rayas como un renglon por hacer
      if (m > 0.5) {
        g.globalAlpha = (m - 0.5) * 2 * 0.5;
        g.fillStyle = INK;
        for (let k = 0; k < 3; k++) g.fillRect(X - S * 0.22, Y - S * 0.16 + k * S * 0.16, S * (k === 2 ? 0.26 : 0.44), 1.6);
      }
    }
    g.restore();
    g.globalAlpha = 1;
  };

  /* ---------- lado derecho: el lienzo de n8n con los mismos tres pasos, que se ejecuta ---------- */
  let rejilla = null;
  const OKC = '#5be38a';
  const lienzoN8n = (g, c, u) => {
    const caso = CASOS[c.k % CASOS.length];
    const pa = 1 - ease3((u - 1.42) / 0.16); // al final se aparta y queda la captura de la plantilla real
    if (pa <= 0 || u <= 0) return;
    const ex = ease3((u - 0.86) / 0.36); // la ejecucion recorre los nodos de izquierda a derecha
    g.save();
    g.beginPath();
    rectAB(g, LP, 0, LA - LP + 40, V ? W : H);
    g.clip();
    const [ox, oy] = P(c.a, X0);
    g.translate(ox, oy);
    g.globalAlpha = pa;
    // fondo del editor: gris oscuro con la rejilla de puntos
    if (!rejilla) {
      const t = document.createElement('canvas');
      t.width = t.height = 16;
      const tg = t.getContext('2d');
      tg.fillStyle = '#1a1a1f';
      tg.fillRect(0, 0, 16, 16);
      tg.fillStyle = 'rgba(255,255,255,0.1)';
      tg.fillRect(7, 7, 1.4, 1.4);
      rejilla = g.createPattern(t, 'repeat');
    }
    g.beginPath();
    g.roundRect(1, 1, CW - 2, CH - 2, 13);
    g.fillStyle = rejilla;
    g.fill();
    // cables y su recuento de elementos
    for (let j = 0; j < 2; j++) {
      const xa = FX[j] * CW + S / 2 + 4, xb = FX[j + 1] * CW - S / 2 - 5;
      const ok = ex >= (j + 1) / 2;
      g.strokeStyle = ok ? OKC : 'rgba(200,200,210,0.55)';
      g.lineWidth = ok ? 2 : 1.6;
      g.beginPath(); g.moveTo(xa, YN); g.lineTo(xb, YN); g.stroke();
      g.fillStyle = ok ? OKC : '#8a8a92';
      g.beginPath(); g.arc(xa, YN, 3.2, 0, TAU); g.fill();
      g.fillRect(xb, YN - 5, 3.5, 10);
      if (ok) {
        const s = sprite('1 item', OKC, Math.max(9, FS * 0.9));
        g.drawImage(s.c, (xa + xb) / 2 - s.w / 2, YN - s.h - 4, s.w, s.h);
      }
    }
    // nodos
    const nodos = NODOS[caso.id] || NODOS[4376];
    for (let j = 0; j < 3; j++) {
      const [key, nom] = nodos[j];
      const x = FX[j] * CW, ok = ex >= j / 2 + 0.02;
      g.fillStyle = '#2b2b31';
      g.strokeStyle = ok ? OKC : '#6a6a72';
      g.lineWidth = ok ? 2 : 1.4;
      g.beginPath();
      g.roundRect(x - S / 2, YN - S / 2, S, S, j === 0 ? [S / 2, 8, 8, S / 2] : 8);
      g.fill();
      g.stroke();
      const iz = Math.round(S * 0.5);
      const ic = icono(key, iz);
      if (ic) g.drawImage(ic, x - iz / 2 + (j === 0 ? S * 0.04 : 0), YN - iz / 2, iz, iz);
      if (ok) {
        // la marca verde de nodo ejecutado, abajo a la derecha
        const bx = x + S / 2 - 9, by = YN + S / 2 - 9;
        g.strokeStyle = OKC;
        g.lineWidth = 1.8;
        g.beginPath(); g.moveTo(bx - 4, by); g.lineTo(bx - 1.2, by + 2.8); g.lineTo(bx + 4, by - 3); g.stroke();
      }
      const s = sprite(nom, 'rgba(244,241,234,0.86)', Math.max(9, FS * 0.95));
      g.drawImage(s.c, x - s.w / 2, YN + S / 2 + 5, s.w, s.h);
    }
    // el pulso de la ejecucion
    if (ex > 0 && ex < 1) {
      const px = FX[0] * CW + (FX[2] - FX[0]) * CW * ex;
      g.fillStyle = 'rgba(255,109,90,0.25)';
      g.beginPath(); g.arc(px, YN, 9, 0, TAU); g.fill();
      g.fillStyle = HOT;
      g.beginPath(); g.arc(px, YN, 4, 0, TAU); g.fill();
    }
    g.restore();
    g.globalAlpha = 1;
  };

  /* ---------- la linea: recta y limpia; se enciende donde cruza un nodo ---------- */
  const drawLine = (tramos) => {
    const g = gF;
    const from = V ? 0 : TAG, to = V ? W : H;
    const [ax, ay] = P(LP, from), [bx, by] = P(LP, to);
    const fade = (r, gg, b, al) => {
      const gr = g.createLinearGradient(ax, ay, bx, by);
      gr.addColorStop(0, `rgba(${r},${gg},${b},0)`);
      gr.addColorStop(0.12, `rgba(${r},${gg},${b},${al})`);
      gr.addColorStop(0.88, `rgba(${r},${gg},${b},${al})`);
      gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
      return gr;
    };
    const seg = (b0, b1) => { const [x0, y0] = P(LP, b0), [x1, y1] = P(LP, b1); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); };
    g.globalCompositeOperation = 'lighter';
    seg(from, to);
    g.strokeStyle = fade(255, 109, 90, tramos.length ? 0.3 : 0.16);
    g.lineWidth = 7;
    g.stroke();
    for (const [b0, b1, k] of tramos) {
      seg(b0 - 6, b1 + 6);
      g.strokeStyle = `rgba(255,140,115,${0.55 * k})`;
      g.lineWidth = 12;
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    seg(from, to);
    g.strokeStyle = fade(244, 241, 234, 0.9);
    g.lineWidth = 1.4;
    g.stroke();
    for (const [b0, b1, k] of tramos) {
      seg(b0, b1);
      g.strokeStyle = `rgba(255,255,255,${k})`;
      g.lineWidth = 2.4;
      g.stroke();
    }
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

    const tramos = [];
    for (const c of cards) {
      // posicion: entra por el principio, sale por el final y vuelve a empezar
      const a = ((c.k * pitch + off) % L + L) % L - pitch;
      c.a = a;
      // cuanto le falta al borde delantero para llegar a la linea (0 = ya la toca)
      const d = Math.min(1, Math.max(0, (LP - (a + SA)) / (LA * (V ? 0.4 : 0.34))));
      const e = d * d * (3 - 2 * d);
      const fadeIn = Math.min(1, Math.max(0, (a + SA - lead) / (V ? SA * 0.7 : LA * 0.22)));
      const fadeOut = Math.min(1, Math.max(0, (LA - lead - a) / (V ? SA * 0.7 : LA * 0.16)));
      // u: parte de la tarjeta que ya paso la linea (0 la toca, 1 la cruzo entera)
      const u = (a + SA - LP) / SA;
      const Xc = X0 + e * c.dy * (V ? CW * 0.7 : CH);
      if (a < LP && a + SA > LP) crossing = true;
      if (a + SA > -2 && a < LP + 2) {
        c.p.style.transform = tf(a, Xc, e * c.rot, 1 - e * 0.08);
        c.p.style.opacity = fadeIn.toFixed(3);
        c.p.style.visibility = '';
      } else c.p.style.visibility = 'hidden';
      if (a + SA > LP - 2 && a < LA + 2) {
        c.f.style.transform = tf(a - LP, X0);
        c.f.style.opacity = fadeOut.toFixed(3);
        c.f.style.visibility = '';
      } else c.f.style.visibility = 'hidden';
      if (u > -0.85 && u < 1.05) fichas(gF, c, u, Xc, e);
      else if (c.lis[0]?.style.opacity) c.lis.forEach(li => (li.style.opacity = ''));
      if (u > 0 && u < 1.7) lienzoN8n(gF, c, u);
      // nodos que estan cruzando: la linea se enciende a su altura y suelta chispas
      for (let j = 0; j < 3; j++) {
        const dd = LP - (a + nodoA(j));
        if (Math.abs(dd) < S * 0.6) {
          const b0 = X0 + nodoB(j) - S / 2, b1 = b0 + S;
          const k = 1 - Math.abs(dd) / (S * 0.6);
          tramos.push([b0, b1, k]);
          if (dt > 0) emitSparks(Math.min(3, Math.round(dt * 70 * k + Math.random())), b0, b1);
        }
      }
    }
    line.classList.toggle('on', crossing);

    drawLine(tramos);

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt * 2;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      s.a += s.va * dt;
      s.b += s.vb * dt;
      const [x, y] = P(s.a, s.b);
      gF.globalAlpha = s.life;
      gF.fillStyle = s.hot ? HOT : INK;
      gF.fillRect(x, y, s.hot ? 2 : 1.5, s.hot ? 2 : 1.5);
    }
    if (sparks.length > 160) sparks.splice(0, sparks.length - 160);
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
    if (!cards.length || raf || enVideo || reduce.matches || !visible || !open) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const sync = () => (visible && open && !document.hidden && !reduce.matches ? run() : stop());
  document.addEventListener("visibilitychange", sync);

  // grabada (herramientas/grabar/cinta.cjs): si la caja tiene una proporcion cercana a una grabacion (hasta un
  // 35 %: el video va en cover y la cinta sale por los bordes igual), va el
  // video y la cinta viva se para; si no (ventanas raras), sigue en vivo
  const rec = usar('cinta');
  if (vMode.matches) band.classList.add('is-v');
  const vid = rec && demoVideo(band, rec, { porProporcion: true });
  let enVideo = false;
  const vsync = () => vid && (enVideo && open ? vid.show() : vid.hide());
  const modo = () => {
    if (!vid) return;
    const ar = band.clientWidth / Math.max(1, band.clientHeight);
    const on = Object.values(rec).some(f => f && f.src && Math.abs(Math.log(f.ancho / f.alto / ar)) < 0.3);
    if (on === enVideo) return;
    enVideo = on;
    band.classList.toggle('cinta-vid', on);
    if (on) stop();
    vsync();
    sync();
  };

  const relayout = () => {
    ajustarAncho();
    modo();
    if (enVideo) return;
    if (!cards.length) build(1);
    measure();
    // quieta (movimiento reducido): una tarjeta a medio cruzar la linea
    if (!raf) {
      if (!off) off = LP - SA * 0.35 + pitch * 2;
      place(0);
    }
    sync();
  };

  let pendiente = 0;
  const solicitar = () => {
    if (!pendiente) pendiente = requestAnimationFrame(() => { pendiente = 0; relayout(); });
  };
  // grabador (herramientas/grabar/cinta.cjs): la cinta vuelve a su posicion cada L / velocidad segundos
  if (/[?&]grabar/.test(location.search)) window.__cinta = { periodo: () => L / speed() };
  new ResizeObserver(solicitar).observe(band);
  alAcabarResize(relayout);
  new IntersectionObserver(([e]) => {
    visible = e.intersectionRatio > 0;
    if (visible) solicitar();
    sync();
  }, { threshold: [0, 0.01] }).observe(band);
  reduce.addEventListener?.('change', sync);
  vMode.addEventListener?.('change', relayout);

  return {
    show() { open = true; solicitar(); sync(); vsync(); },
    hide() { open = false; sync(); vsync(); },
  };
}
