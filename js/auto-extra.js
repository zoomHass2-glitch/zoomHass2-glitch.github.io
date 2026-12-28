import { preparar } from './cerca.js';
// Seccion 01, pantallas 1.1 (con los tres pasos), 1.3 y cierre. Estructura tomada de higgsfield.ai/higgsfield-api:
// conecta una vez (codigo real que se escribe solo), catalogo con filtro por area, tres pasos que se
// encienden en orden y un cierre sobre una ola de puntos.
// Todo se para cuando su pantalla no se ve y respeta el movimiento reducido. Solo se anima
// transform y opacity; la ola es un canvas 2D con rectangulos de 1 a 3 px.
import { iconMarkup } from './n8n-canvas.js';
import { ICONS } from './n8n-icons.js';
import { CASOS } from './auto-cinta.js';
import { usar, demoVideo } from './demo-video.js';
import { faqAnim } from './faq-anim.js';

import { reduce } from './quieto.js';
const colorOf = k => (ICONS[k] && ICONS[k].color) || 'oklch(0.9821 0 0)';
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// visible: su pantalla esta en el visor (las aparcadas del deck quedan fuera)
const watch = (el, fn, threshold = 0.25) => new IntersectionObserver(([e]) => fn(e.intersectionRatio > 0), { threshold }).observe(el);

/* ---------- 1.1 Conecta una vez: nodos reales de plantillas de n8n.io ---------- */
// extractos de los nodos tal como estan en cada plantilla (solo se quitan ids y campos largos)
const TABS = [
  {
    k: 'whatsapp', name: 'WhatsApp', type: 'whatsAppTrigger', id: 4966, file: 'whatsapp-agente.json',
    lead: 'Responde en cuanto llega un mensaje',
    desc: 'El disparador escucha los mensajes entrantes y el último nodo envía la respuesta que redactó el agente de IA con la información de tu negocio.',
    code: `// Plantilla 4966, extracto
{
  "name": "when message received",
  "type": "n8n-nodes-base.whatsAppTrigger",
  "parameters": {
    "updates": ["messages"]
  }
},
{
  "name": "Send AI Agent's Answer",
  "type": "n8n-nodes-base.whatsApp",
  "parameters": {
    "operation": "send",
    "textBody": "={{ $json.answer }}"
  }
}`,
  },
  {
    k: 'gmail', name: 'Gmail', type: 'gmailTrigger', id: 4376, file: 'facturas-gmail.json',
    lead: 'Lee cada factura que entra',
    desc: 'Revisa el correo cada minuto, descarga los adjuntos y saca el texto del PDF para que la IA lo pase ordenado a una hoja.',
    code: `// Plantilla 4376, extracto
{
  "name": "Gmail Trigger",
  "type": "n8n-nodes-base.gmailTrigger",
  "parameters": {
    "simple": false,
    "options": { "downloadAttachments": true },
    "pollTimes": { "item": [{ "mode": "everyMinute" }] }
  }
},
{
  "name": "Extract Invoice data",
  "type": "n8n-nodes-base.extractFromFile",
  "parameters": {
    "operation": "pdf"
  }
}`,
  },
  {
    k: 'sheets', name: 'Google Sheets', type: 'googleSheetsTrigger', id: 4448, file: 'bienvenida-sheets.json',
    lead: 'Actúa cuando aparece una fila',
    desc: 'Cada formulario nuevo que cae en la hoja dispara una bienvenida escrita por Gemini y enviada por Gmail al cliente.',
    code: `// Plantilla 4448, extracto
{
  "name": "Trigger on New Client Form Submission",
  "type": "n8n-nodes-base.googleSheetsTrigger",
  "parameters": {
    "event": "rowAdded",
    "pollTimes": { "item": [{ "mode": "everyMinute" }] }
  }
},
{
  "name": "Google Gemini Chat Model",
  "type": "@n8n/n8n-nodes-langchain.lmChatGoogleGemini"
},
{
  "name": "Send Email to Client",
  "type": "n8n-nodes-base.gmail"
}`,
  },
  {
    k: 'gemini', name: 'IA', type: 'googleGemini', id: 8773, file: 'leads-ia.json',
    lead: 'Decide qué lead está caliente',
    desc: 'Un modelo califica cada lead con el método BANT y el Switch lo manda por la ruta de seguimiento que le toca.',
    code: `// Plantilla 8773, extracto
{
  "name": "Score Lead",
  "type": "@n8n/n8n-nodes-langchain.googleGemini",
  "parameters": {
    "modelId": { "value": "models/gemma-3-27b-it" },
    "options": { "temperature": 0 }
  }
},
{
  "name": "Switch",
  "type": "n8n-nodes-base.switch",
  "parameters": {
    "rules": { "values": [{ "outputKey": "hot" }] }
  }
}`,
  },
  {
    k: 'schedule', name: 'Horario', type: 'scheduleTrigger', id: 4893, file: 'resumen-diario.json',
    lead: 'Corre solo a la hora fijada',
    desc: 'A las 18:00 junta el correo del día, la IA lo resume y te llega un solo mensaje con lo importante.',
    code: `// Plantilla 4893, extracto
{
  "name": "Schedule Trigger",
  "type": "n8n-nodes-base.scheduleTrigger",
  "parameters": {
    "rule": { "interval": [{ "triggerAtHour": 18 }] }
  }
},
{
  "name": "Send Message",
  "type": "n8n-nodes-base.gmail",
  "parameters": {
    "subject": "Here's Your Daily Pulse",
    "message": "={{ $json.html[0] }}"
  }
}`,
  },
];

// resaltado: [clase, texto] por pieza
const RX = /(\/\/[^\n]*)|("(?:[^"\\]|\\.)*")(?=(\s*:)?)|(-?\d+(?:\.\d+)?)|\b(true|false|null)\b|([{}[\],:])|(\s+)|(.)/g;
const tokens = code => {
  const out = [];
  for (const m of code.matchAll(RX)) {
    if (m[1]) out.push(['c-com', m[1]]);
    else if (m[2]) out.push([m[3] ? 'c-key' : m[2].startsWith('"=') ? 'c-exp' : 'c-str', m[2]]);
    else if (m[4]) out.push(['c-num', m[4]]);
    else if (m[5]) out.push(['c-bool', m[5]]);
    else if (m[6]) out.push(['c-pun', m[6]]);
    else out.push(['', m[0]]);
  }
  return out;
};
const paint = (tk, n) => {
  let html = '', left = n;
  for (const [c, t] of tk) {
    if (left <= 0) break;
    const s = t.length > left ? t.slice(0, left) : t;
    left -= s.length;
    html += c ? `<span class="${c}">${esc(s)}</span>` : esc(s);
  }
  return html;
};

function conecta(root) {
  const tabsEl = root.querySelector('.cx-tabs');
  const code = root.querySelector('.cx-code code');
  const ln = root.querySelector('.cx-ln');
  const copy = root.querySelector('.cx-copy');
  const f = k => root.querySelector(`[data-c="${k}"]`);
  const toks = TABS.map(t => tokens(t.code));
  const maxLines = Math.max(...TABS.map(t => t.code.split('\n').length));
  root.querySelector('.cx-body').style.setProperty('--lines', maxLines);

  tabsEl.innerHTML = TABS.map((t, i) => `<button class="cx-tab" type="button" role="tab" aria-selected="${i === 0}">
    <span class="cx-ic" style="--icon-color: ${colorOf(t.k)}">${iconMarkup(t.k)}</span>
    <span class="cx-tn"><b>${t.name}</b><small>${t.type}</small></span>
  </button>`).join('');
  const btns = [...tabsEl.children];

  let cur = 0, n = 0, raf = 0, hold = 0, visible = false, open = true, auto = true, last = 0;
  const CPS = 420; // caracteres por segundo
  const total = () => TABS[cur].code.length;

  const render = () => {
    const done = n >= total();
    code.innerHTML = paint(toks[cur], n) + `<span class="cx-caret${done ? ' blink' : ''}"></span>`;
  };
  const select = i => {
    cur = i;
    const t = TABS[i];
    btns.forEach((b, j) => b.setAttribute('aria-selected', String(j === i)));
    f('lead').textContent = t.lead;
    f('desc').textContent = t.desc;
    f('file').textContent = t.file;
    ln.innerHTML = t.code.split('\n').map(() => '<li></li>').join('');
    root.style.setProperty('--tab', i);
    n = reduce.matches ? total() : 0;
    render();
    copy.textContent = 'Copiar';
    play();
  };
  const step = now => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    n = Math.min(total(), n + Math.max(1, Math.round(CPS * dt)));
    render();
    if (n < total()) raf = requestAnimationFrame(step);
    else {
      raf = 0;
      // pasa sola a la siguiente pestana hasta que alguien elige una
      if (auto) hold = setTimeout(() => select((cur + 1) % TABS.length), 5200);
    }
  };
  const halt = () => { cancelAnimationFrame(raf); raf = 0; clearTimeout(hold); };
  const play = () => {
    halt();
    if (!visible || !open) return;
    if (reduce.matches) { n = total(); render(); return; }
    if (n >= total()) { if (auto) hold = setTimeout(() => select((cur + 1) % TABS.length), 5200); return; }
    last = 0;
    raf = requestAnimationFrame(step);
  };

  btns.forEach((b, i) => b.addEventListener('click', () => { auto = false; select(i); }));
  tabsEl.addEventListener('keydown', e => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation(); // el deck usa las flechas para cambiar de pantalla
    auto = false;
    const i = (cur + d + TABS.length) % TABS.length;
    select(i);
    btns[i].focus();
  });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(TABS[cur].code); copy.textContent = 'Copiado'; }
    catch { copy.textContent = 'No se pudo copiar'; }
  });

  select(0);
  watch(root.querySelector('.cx-win'), v => {
    const was = visible;
    visible = v;
    // al volver a la pantalla sigue escribiendo donde se quedo (antes se borraba y empezaba otra vez)
    if (v && !was) { if (reduce.matches) { n = total(); render(); } play(); }
    else if (!v) halt();
  });
  return {
    show() { open = true; play(); },
    hide() { open = false; halt(); },
  };
}

/* ---------- 1.3 Catalogo: las ocho plantillas por area ---------- */
const GRUPOS = [
  { g: 'todos', name: 'Todos', desc: 'Si una tarea se repite, sigue reglas y pasa de una app a otra, se puede automatizar. Toca una tarjeta para ver el flujo completo.' },
  { g: 'finanzas', name: 'Finanzas', ids: [4376, 10581, 5391], desc: 'Facturas leídas con IA, conciliación del banco contra tus facturas y recordatorios de cobro que se redactan solos.' },
  { g: 'ventas', name: 'Ventas y CRM', ids: [8773, 4448], desc: 'Leads calificados con IA, seguimiento automático y una bienvenida personal para cada cliente nuevo.' },
  { g: 'atencion', name: 'Atención al cliente', ids: [4966, 6491], desc: 'Respuestas a cualquier hora por WhatsApp con la información de tu negocio, recordatorios de citas y reseñas.' },
  { g: 'reportes', name: 'Reportes', ids: [4893], desc: 'Lo importante del día resumido por la IA y enviado a tu correo a la hora que elijas.' },
];
const grupoDe = id => GRUPOS.find(x => x.ids && x.ids.includes(id))?.g || 'todos';

/* Visor de plantilla: la tarjeta abre el flujo en grande dentro de la pagina, sin salir a otra web */
const WA = 'https://wa.me/18094162762?text=';
function visor(grid) {
  const dlg = document.createElement('dialog');
  dlg.className = 'ct-view';
  dlg.setAttribute('aria-labelledby', 'ctv-t');
  dlg.innerHTML = `<div class="ctv-in">
    <button class="ctv-x" type="button" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <figure class="ctv-img"><img alt="" width="900" height="563" decoding="async"></figure>
    <div class="ctv-txt">
      <span class="ct-area" data-v="area"></span>
      <h4 id="ctv-t" data-v="sol"></h4>
      <div class="ctv-cols">
        <div><span class="ctv-k">Hoy, a mano</span><p data-v="prob"></p><ol data-v="pasos"></ol></div>
        <div><span class="ctv-k">Con el flujo</span><p data-v="auto"></p></div>
      </div>
      <a class="btn btn-solid" data-v="cta" target="_blank" rel="noopener"><svg><use href="#i-whatsapp"/></svg>Quiero uno así</a>
    </div>
  </div>`;
  document.body.append(dlg);
  const v = k => dlg.querySelector(`[data-v=${k}]`);
  let from = null;
  const open = id => {
    const c = CASOS.find(x => x.id === id);
    if (!c) return;
    const img = dlg.querySelector('img');
    img.src = `assets/img/auto/n8n-${c.id}.webp`;
    img.alt = `Flujo de n8n: ${c.sol}`;
    v('area').textContent = c.area;
    v('sol').textContent = c.sol;
    v('prob').textContent = c.prob;
    v('pasos').innerHTML = c.pasos.map(p => `<li>${p}</li>`).join('');
    v('auto').textContent = `${c.nodos} nodos hacen el recorrido solos cada vez que llega el disparador. Tú solo revisas el resultado.`;
    v('cta').href = WA + encodeURIComponent(`Hola Hassiel, quiero una automatización como esta: ${c.sol}`);
    dlg.showModal();
    dlg.querySelector('.ctv-x').focus();
  };
  const close = () => {
    if (!dlg.open) return;
    if (reduce.matches) { dlg.close(); return; }
    dlg.classList.add('out');
    setTimeout(() => { dlg.classList.remove('out'); dlg.close(); }, 180);
  };
  grid.addEventListener('click', e => {
    const b = e.target.closest('.ct-open');
    if (!b) return;
    from = b;
    open(+b.dataset.id);
  });
  dlg.querySelector('.ctv-x').addEventListener('click', close);
  // clic en el fondo oscuro (fuera de la ficha) cierra
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dlg.addEventListener('close', () => from?.focus({ preventScroll: true }));
  // con el visor abierto, las flechas y la rueda no cambian de pantalla del deck
  for (const t of ['keydown', 'wheel', 'touchmove']) dlg.addEventListener(t, e => { if (e.key !== 'Escape') e.stopPropagation(); }, { passive: true });
}

function catalogo(root) {
  const fl = root.querySelector('.ct-filters');
  const desc = root.querySelector('.ct-desc');
  const grid = root.querySelector('.ct-grid');
  fl.innerHTML = GRUPOS.map((x, i) => `<button class="ct-f" type="button" aria-pressed="${i === 0}" data-g="${x.g}"><span>${x.name}</span><small>${x.ids ? x.ids.length : CASOS.length}</small></button>`).join('');
  grid.innerHTML = CASOS.map(c => `<li class="ct-card" data-g="${grupoDe(c.id)}">
    <button class="ct-open" type="button" data-id="${c.id}" aria-haspopup="dialog">
      <span class="ct-img"><img src="assets/img/auto/n8n-${c.id}-480.webp" srcset="assets/img/auto/n8n-${c.id}-480.webp 480w, assets/img/auto/n8n-${c.id}.webp 900w" sizes="auto, 340px" loading="lazy" alt="" width="900" height="563" decoding="async"></span>
      <span class="ct-txt">
        <span class="ct-area">${GRUPOS.find(x => x.g === grupoDe(c.id)).name}</span>
        <b>${c.sol}</b>
        <span class="ct-meta"><span>${c.nodos} nodos</span><span class="ct-go">Ver el flujo</span></span>
      </span>
    </button>
  </li>`).join('');
  visor(grid);
  const items = [...grid.children];
  const btns = [...fl.children];
  let busy = null;

  const apply = g => {
    const x = GRUPOS.find(y => y.g === g);
    btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.g === g)));
    desc.textContent = x.desc;
    const want = li => g === 'todos' || li.dataset.g === g;
    if (reduce.matches) { items.forEach(li => (li.hidden = !want(li))); return; }
    busy?.forEach(a => a.cancel());
    // FLIP: las que se quedan se deslizan a su sitio nuevo, las que salen se apagan antes
    const z = grid.getBoundingClientRect().width / grid.offsetWidth || 1;
    const first = new Map(items.filter(li => !li.hidden).map(li => [li, li.getBoundingClientRect()]));
    const going = items.filter(li => !li.hidden && !want(li));
    const outs = going.map(li => li.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.94)' }], { duration: 160, easing: 'ease-in', fill: 'forwards' }));
    Promise.all(outs.map(a => a.finished.catch(() => {}))).then(() => {
      outs.forEach(a => a.cancel());
      items.forEach(li => (li.hidden = !want(li)));
      busy = items.filter(li => !li.hidden).map((li, k) => {
        const r = li.getBoundingClientRect();
        const f0 = first.get(li);
        if (f0) {
          const dx = (f0.left - r.left) / z, dy = (f0.top - r.top) / z;
          if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return null;
          return li.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(0.2, 0.9, 0.2, 1)' });
        }
        return li.animate([{ opacity: 0, transform: 'translateY(18px) scale(0.96)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: k * 50, easing: 'cubic-bezier(0.2, 0.9, 0.2, 1)', fill: 'backwards' });
      }).filter(Boolean);
    });
  };
  btns.forEach(b => b.addEventListener('click', () => apply(b.dataset.g)));
  apply('todos');
}

/* ---------- 1.1 Tres pasos (columna izquierda): se encienden en orden la primera vez que se llega; al
   volver siguen encendidos (antes se apagaban y volvian a encenderse) ---------- */
function pasos(root) {
  const st = root.querySelector('.st');
  root.querySelectorAll('.sa-node[data-icon]').forEach(n => {
    n.insertAdjacentHTML('afterbegin', `<i style="--icon-color: ${colorOf(n.dataset.icon)}">${iconMarkup(n.dataset.icon)}</i>`);
  });
  let open = true, visible = false;
  const sync = () => {
    const on = open && visible && !document.hidden;
    if (on) st.classList.add('run');
    st.classList.toggle('st-live', on && !reduce.matches);
  };
  document.addEventListener('visibilitychange', sync);
  watch(st, v => { visible = v; sync(); });
  return { show() { open = true; sync(); }, hide() { open = false; sync(); } };
}

/* ---------- Cierre: ola de puntos en perspectiva ---------- */
// las tres ondas son armonicos de un periodo de 30 s (4, 6 y 3 vueltas): la ola se repite exacta y se
// puede grabar como video en bucle sin costura
const OLA = 30, w0 = (2 * Math.PI) / OLA;
function pintar(g, cv, W, H, dpr, t) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, cv.width, cv.height);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!W) return;
    const COLS = Math.round(Math.min(110, Math.max(46, W / 13)));
    const ROWS = 18;
    const F = H * 0.62; // distancia focal
    const hz = H * 0.08; // horizonte
    const cam = 1.15;
    for (let r = ROWS - 1; r >= 0; r--) {
      const z = 1 + r * 0.42;
      const depth = 1 - r / ROWS;
      for (let c = 0; c < COLS; c++) {
        const x = (c / (COLS - 1) - 0.5) * 7.2;
        const y = 0.2 * Math.sin(x * 1.15 + t * 4 * w0) + 0.13 * Math.sin(z * 1.6 - t * 6 * w0) + 0.06 * Math.sin((x + z) * 3.1 + t * 3 * w0);
        const X = W / 2 + (x * F) / z;
        if (X < -4 || X > W + 4) continue;
        const Y = hz + ((cam - y) * F) / z;
        const crest = (y + 0.39) / 0.78; // 0 valle, 1 cresta
        const s = Math.max(0.8, 3.1 / z);
        g.globalAlpha = Math.min(1, depth * (0.25 + 0.75 * crest));
        g.fillStyle = crest > 0.7 ? '#ff6d5a' : crest > 0.45 ? '#c9a59c' : '#8f8a86';
        g.fillRect(X - s / 2, Y - s / 2, s, s);
      }
    }
    g.globalAlpha = 1;
}
function cierre(scr) {
  // grabada (herramientas/grabar/ola.cjs): el video de la caja de proporcion mas parecida, recortado
  const rec = usar('ola');
  if (rec) {
    const caja = document.createElement('div');
    caja.className = 'ae-wave';
    caja.setAttribute('aria-hidden', 'true');
    scr.append(caja);
    const v = demoVideo(caja, rec, { porProporcion: true, observar: scr });
    return { show: v.show, hide: v.hide };
  }
  const cv = document.createElement('canvas');
  cv.className = 'ae-wave';
  cv.setAttribute('aria-hidden', 'true');
  scr.append(cv); // fuera de .scr-in: no le afecta el zoom del deck
  const g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, raf = 0, t = 0, last = 0, visible = false, open = true;
  const size = () => {
    W = cv.clientWidth;
    H = cv.clientHeight;
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
    draw();
  };
  const draw = () => pintar(g, cv, W, H, dpr, t);
  // grabador (herramientas/grabar/ola.cjs): un fotograma a cualquier tamano, con transparencia
  if (/[?&]grabar/.test(location.search)) {
    const lienzo = document.createElement('canvas');
    window.__ola = { periodo: OLA, cuadro(tt, w, h, r) { lienzo.width = Math.round(w * r); lienzo.height = Math.round(h * r); pintar(lienzo.getContext('2d'), lienzo, w, h, r, tt); return lienzo.toDataURL('image/png').slice(22); } };
  }
  const frame = now => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    t += dt;
    draw();
    raf = requestAnimationFrame(frame);
  };
  const sync = () => {
    const on = open && visible && !document.hidden && !reduce.matches;
    if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  new ResizeObserver(size).observe(cv);
  watch(scr, v => { visible = v; sync(); }, 0.1);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', () => { sync(); draw(); });
  return { show() { open = true; sync(); }, hide() { open = false; sync(); } };
}

export function extra(panel) {
  const parts = [];
  let active = true;
  function montar(selector, init) {
    const el = panel.querySelector(selector);
    if (!el) return;
    preparar(el, () => {
      const part = init(el);
      if (!part) return;
      parts.push(part);
      if (!active) part.hide();
    }, 85);
  }
  montar('[data-conn]', conecta);
  montar('[data-cat]', catalogo);
  montar('[data-steps]', pasos);
  montar('[data-end]', cierre);
  montar('.ae-faq', el => faqAnim(el, reduce));
  return {
    show() { active = true; parts.forEach(x => x.show()); },
    hide() { active = false; parts.forEach(x => x.hide()); },
  };
}
