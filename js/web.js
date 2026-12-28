import { preparar } from './cerca.js';
import { muroPiezas } from './design.js';
// Seccion 03: editor en vivo, simulador de SEO y autoauditoria de la pagina.
import { onVitals } from './vitals.js';

import { reduce } from './quieto.js';
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const sp = (k, t) => `<span class="tk-${k}">${esc(t)}</span>`;

/* ---------- Resaltado de sintaxis minimo ---------- */
function hlHTML(src) {
  let out = '';
  let last = 0;
  for (const m of src.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)([^<>]*)>/g)) {
    out += esc(src.slice(last, m.index));
    last = m.index + m[0].length;
    if (m[0].startsWith('<!--')) {
      out += sp('com', m[0]);
      continue;
    }
    out += sp('tag', `<${m[1]}${m[2]}`);
    out += m[3].replace(/("[^"]*"|'[^']*')|([^\s="'/]+)|([\s\S])/g, (a, str, name, other) => (str ? sp('str', str) : name ? sp('attr', name) : esc(other)));
    out += sp('tag', '>');
  }
  return out + esc(src.slice(last));
}

function hlCSS(src) {
  let out = '';
  let depth = 0;
  let inVal = false;
  const value = t => esc(t).replace(/#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|rem|em|%|s|ms|deg|vw|vh|fr)?/g, n => `<span class="tk-num">${n}</span>`);
  for (const m of src.matchAll(/\/\*[\s\S]*?\*\/|"[^"\n]*"|'[^'\n]*'|[{}:;]|[^{}:;"'/]+|\//g)) {
    const t = m[0];
    const next = src.slice(m.index + t.length).trimStart()[0];
    if (t.startsWith('/*')) out += sp('com', t);
    else if (t[0] === '"' || t[0] === "'") out += sp('str', t);
    else if (t === '{') {
      depth++;
      inVal = false;
      out += t;
    } else if (t === '}') {
      depth = Math.max(0, depth - 1);
      inVal = false;
      out += t;
    } else if (t === ';') {
      inVal = false;
      out += t;
    } else if (t === ':') {
      if (depth > 0 && !inVal) inVal = true;
      out += t;
    } else if (depth === 0 || (!inVal && next === '{')) out += sp('sel', t);
    else if (!inVal) out += sp('prop', t);
    else out += value(t);
  }
  return out;
}

/* ---------- Plantillas del editor ---------- */
const PRESETS = {
  card: {
    html: `<article class="card">
  <span class="tag">Nuevo</span>
  <h2>Anillo Zafiro</h2>
  <p>Plata 925 y zafiro azul, hecho a mano en Santo Domingo.</p>
  <button>Comprar, RD$ 18,500</button>
</article>`,
    css: `body {
  display: grid;
  place-items: center;
  min-height: 100vh;
  margin: 0;
  background: #0a0a0f;
  font-family: system-ui, sans-serif;
}
.card {
  width: 260px;
  padding: 24px;
  border-radius: 22px;
  background: linear-gradient(160deg, #2b6bff, #ff2ea6);
  color: white;
  box-shadow: 0 30px 60px -20px #ff2ea6;
  transition: transform .3s;
}
.card:hover { transform: translateY(-6px) rotate(-2deg); }
.tag {
  padding: 4px 10px;
  border-radius: 99px;
  background: #c8ff00;
  color: #0a0a0f;
  font-size: 12px;
  font-weight: 700;
}
h2 { margin: 18px 0 6px; font-size: 28px; }
p { margin: 0 0 18px; opacity: .85; }
button {
  width: 100%;
  padding: 12px;
  border: 0;
  border-radius: 12px;
  background: white;
  font-weight: 700;
  cursor: pointer;
}`,
  },
  hero: {
    html: `<header class="hero">
  <p class="kicker">Estudio creativo</p>
  <h1>Ideas que <em>brillan</em></h1>
  <a href="#">Empezar un proyecto</a>
</header>`,
    css: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at 30% 20%, #ff2ea6 0, transparent 40%),
    radial-gradient(circle at 80% 80%, #2b6bff 0, transparent 45%), #0a0a0f;
  color: white;
  font-family: system-ui, sans-serif;
  text-align: center;
}
.kicker { letter-spacing: .3em; text-transform: uppercase; opacity: .7; }
h1 { margin: 8px 0 26px; font-size: 64px; line-height: .95; }
em {
  font-style: normal;
  background: linear-gradient(90deg, #ffd60a, #c8ff00, #00e5ff);
  -webkit-background-clip: text;
  color: transparent;
}
a {
  padding: 14px 26px;
  border-radius: 99px;
  background: white;
  color: #0a0a0f;
  font-weight: 700;
  text-decoration: none;
}`,
  },
  btn: {
    html: `<button class="magic">Haz clic aquí</button>`,
    css: `body {
  display: grid;
  place-items: center;
  min-height: 100vh;
  margin: 0;
  background: #0a0a0f;
}
.magic {
  position: relative;
  padding: 18px 34px;
  border: 0;
  border-radius: 14px;
  background: #0a0a0f;
  color: white;
  font: 700 18px system-ui, sans-serif;
  cursor: pointer;
  isolation: isolate;
  transition: transform .25s;
}
.magic::before {
  content: "";
  position: absolute;
  inset: -3px;
  z-index: -1;
  border-radius: 17px;
  background: linear-gradient(90deg, #ff6d5a, #ff2ea6, #ffd60a, #c8ff00, #00e5ff, #2b6bff);
  animation: hue 3s linear infinite;
}
.magic::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 14px;
  background: #0a0a0f;
}
.magic:hover { transform: scale(1.08); }
@keyframes hue {
  to { filter: hue-rotate(360deg); }
}`,
  },
};

function liveEditor(root) {
  const ta = root.querySelector('.live-ta');
  const code = root.querySelector('.live-hl code');
  const pre = root.querySelector('.live-hl');
  const frame = root.querySelector('.live-frame');
  const tabs = [...root.querySelectorAll('.live-tabs > button[data-file]')];
  const model = { html: PRESETS.card.html, css: PRESETS.card.css };
  let file = 'html';
  let t;

  const paint = () => {
    code.innerHTML = (file === 'html' ? hlHTML(ta.value) : hlCSS(ta.value)) + '\n';
    pre.scrollTop = ta.scrollTop;
  };
  const render = () => {
    frame.srcdoc = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>${model.css}</style></head><body>${model.html}</body></html>`;
  };
  const load = f => {
    file = f;
    tabs.forEach(b => b.setAttribute('aria-selected', String(b.dataset.file === f)));
    ta.value = model[f];
    ta.scrollTop = 0;
    paint();
  };
  ta.addEventListener('input', () => {
    model[file] = ta.value;
    paint();
    clearTimeout(t);
    t = setTimeout(render, 160);
  });
  ta.addEventListener('scroll', () => {
    pre.scrollTop = ta.scrollTop;
    pre.scrollLeft = ta.scrollLeft;
  });
  ta.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || e.shiftKey) return;
    e.preventDefault();
    const s = ta.selectionStart;
    ta.setRangeText('  ', s, ta.selectionEnd, 'end');
    ta.dispatchEvent(new Event('input'));
  });
  tabs.forEach(b => b.addEventListener('click', () => load(b.dataset.file)));
  root.querySelectorAll('[data-preset]').forEach(b =>
    b.addEventListener('click', () => {
      Object.assign(model, PRESETS[b.dataset.preset]);
      load(file);
      render();
    }),
  );
  load('html');
  render();
}

/* ---------- Simulador de SEO ---------- */
const TASKS = [
  { id: 'meta', t: 'Título y descripción con la búsqueda', d: 'La etiqueta title y la meta description dicen lo que la gente busca.', up: 2 },
  { id: 'speed', t: 'Carga en menos de 2,5 s', d: 'Imágenes WebP, carga diferida y menos JavaScript.', up: 1 },
  { id: 'mobile', t: 'Perfecta en el móvil', d: 'Google indexa primero la versión móvil.', up: 1 },
  { id: 'schema', t: 'Datos estructurados', d: 'JSON-LD para que Google muestre estrellas y precios.', up: 1 },
  { id: 'local', t: 'Ficha de Google Business', d: 'Reseñas, horario y ubicación para las búsquedas cercanas.', up: 2 },
  { id: 'content', t: 'Contenido útil y enlaces', d: 'Páginas que responden dudas reales y otras webs que te citan.', up: 1 },
];
const RIVALS = [
  ['Pixel Caribe', 'pixelcaribe.do', 'Diseño de páginas web en Santo Domingo | Pixel Caribe', 'Creamos páginas web modernas para negocios dominicanos. Planes desde RD$ 15,000.'],
  ['Agencia Malecón', 'agenciamalecon.com', 'Agencia de diseño web y marketing digital en RD', 'Diseño web, redes sociales y campañas para empresas en República Dominicana.'],
  ['Web Express', 'webexpress.com.do', 'Páginas web rápidas y económicas | Web Express RD', 'Tu página web lista en 7 días con dominio, hosting y correo incluidos.'],
  ['Diseños Colonial', 'disenoscolonial.do', 'Diseño web profesional en la Zona Colonial', 'Sitios web a medida para restaurantes, hoteles y comercios.'],
  ['Studio Ozama', 'studioozama.com', 'Studio Ozama | Branding y desarrollo web', 'Identidad de marca y desarrollo web para marcas que quieren crecer.'],
  ['Click Santo Domingo', 'clicksd.com.do', 'Diseño de tiendas en línea en Santo Domingo', 'Tiendas en línea con pagos locales y envíos a todo el país.'],
  ['Marca Digital', 'marcadigital.do', 'Marca Digital: agencia de SEO en República Dominicana', 'Posicionamiento web y campañas de Google Ads para pymes.'],
  ['Sitio Rápido', 'sitiorapido.do', 'Plantillas de páginas web para tu negocio', 'Elige una plantilla y publica tu web hoy mismo.'],
];

function seo(root) {
  const ul = root.querySelector('.seo-tasks');
  const ol = root.querySelector('.serp-list');
  root.querySelector('.serp-meta').textContent = 'Simulación. Cerca de 1.240.000 resultados (0,41 segundos)';
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  ul.innerHTML = TASKS.map(
    k => `<li><input type="checkbox" id="seo-${k.id}" data-id="${k.id}"><label for="seo-${k.id}"><span class="bx">${CHECK}</span><b>${k.t}</b><em>+${k.up} ${k.up === 1 ? 'puesto' : 'puestos'}</em><small>${k.d}</small></label></li>`,
  ).join('');

  const done = new Set();
  const me = () => {
    const good = done.has('meta');
    return {
      me: true,
      fav: 'H',
      name: 'Tu web',
      url: 'tuweb.do',
      title: good ? 'Diseño web en Santo Domingo, rápido y optimizado | Tu web' : 'Inicio',
      desc: good ? 'Webs que cargan en menos de 2 segundos y aparecen en Google. Pide tu cotización por WhatsApp y recíbela hoy.' : 'Bienvenidos a nuestra página web. Aquí encontrará información sobre nosotros.',
    };
  };
  const render = () => {
    const ups = TASKS.filter(k => done.has(k.id)).reduce((a, k) => a + k.up, 0);
    const pos = Math.max(1, 9 - ups);
    const list = RIVALS.map(([name, url, title, desc], i) => ({ fav: name[0], name, url, title, desc, i }));
    list.splice(pos - 1, 0, me());
    ol.innerHTML = list
      .map((r, i) => {
        const vt = r.me ? 'serp-me' : `serp-${r.i}`;
        const rich = r.me && done.has('schema');
        return `<li class="${r.me ? 'me' : ''}${rich ? ' rich' : ''}" style="view-transition-name: ${vt}">
          <span class="serp-pos">${i + 1}</span>
          <span class="serp-site"><span class="serp-fav">${r.fav}</span><span>${r.name}<small>https://${r.url}</small></span></span>
          <span class="serp-t">${r.title}</span>
          ${rich ? '<span class="serp-stars">4,9 <span><i></i><i></i><i></i><i></i><i></i></span> 128 reseñas, desde RD$ 25,000</span>' : ''}
          <p class="serp-d">${r.desc}</p>
        </li>`;
      })
      .join('');
  };
  ul.addEventListener('change', e => {
    const id = e.target.dataset.id;
    if (!id) return;
    e.target.checked ? done.add(id) : done.delete(id);
    // la ficha de resultados tiene alto fijo y baja por dentro: se desplaza sola hasta "Tu web" para que se vea subir
    const serp = root.querySelector('.serp');
    const seguir = (suave = true) => {
      const m = ol.querySelector('li.me');
      if (!m || serp.scrollHeight <= serp.clientHeight + 2) return;
      const y = m.getBoundingClientRect().top - serp.getBoundingClientRect().top + serp.scrollTop - (serp.clientHeight - m.offsetHeight) / 2;
      serp.scrollTo({ top: Math.max(0, y), behavior: suave && !reduce.matches ? 'smooth' : 'auto' });
    };
    seguir(false);
    if (document.startViewTransition && !reduce.matches) document.startViewTransition(render).finished.then(() => seguir());
    else (render(), seguir(false));
  });
  render();
}

/* ---------- Autoauditoria ---------- */
const METRICS = [
  { k: 'lcp', name: 'LCP', label: 'Carga del contenido principal', good: 2500, poor: 4000, w: 30, fmt: v => `${(v / 1000).toFixed(2)} s` },
  { k: 'cls', name: 'CLS', label: 'Estabilidad visual', good: 0.1, poor: 0.25, w: 25, fmt: v => v.toFixed(3) },
  { k: 'inp', name: 'INP', label: 'Respuesta a la interacción', good: 200, poor: 500, w: 20, fmt: v => `${Math.round(v)} ms`, wait: 'Toca algo de la página' },
  { k: 'fcp', name: 'FCP', label: 'Primer contenido visible', good: 1800, poor: 3000, w: 15, fmt: v => `${(v / 1000).toFixed(2)} s` },
  { k: 'ttfb', name: 'TTFB', label: 'Respuesta del servidor', good: 800, poor: 1800, w: 10, fmt: v => `${Math.round(v)} ms` },
];
const rate = (m, v) => (v <= m.good ? 'good' : v <= m.poor ? 'ni' : 'poor');
const scoreOf = (m, v) => {
  if (v <= m.good) return 100 - (v / m.good) * 10;
  if (v <= m.poor) return 90 - ((v - m.good) / (m.poor - m.good)) * 40;
  return Math.max(0, 50 - ((v - m.poor) / m.poor) * 50);
};

function features() {
  const S = s => {
    try {
      return CSS.supports(s);
    } catch {
      return false;
    }
  };
  return [
    ['View Transitions', 'startViewTransition' in document, 'startViewTransition()'],
    ['Animaciones guiadas por scroll', S('animation-timeline: scroll()'), 'animation-timeline'],
    ['Selector padre', S('selector(:has(a))'), ':has()'],
    ['Container queries', S('container-type: inline-size'), '@container'],
    ['Propiedades tipadas', 'registerProperty' in CSS, '@property'],
    ['Popover nativo', Object.prototype.hasOwnProperty.call(HTMLElement.prototype, 'popover'), 'popover'],
    ['Contenido oculto buscable', 'onbeforematch' in document.body, 'hidden="until-found"'],
    ['Color en OKLCH', S('color: color-mix(in oklch, red, blue)'), 'color-mix()'],
    ['Fondo de puntos sin tarjeta gráfica', !!document.createElement('canvas').getContext('2d'), 'canvas 2D'],
    ['Máscara de revelado entre pantallas', S('mask-image: radial-gradient(#000, transparent)'), 'mask-image'],
    ['Métricas de rendimiento', typeof PerformanceObserver !== 'undefined' && (PerformanceObserver.supportedEntryTypes || []).includes('event'), 'PerformanceObserver'],
    ['Módulos bajo demanda', true, 'import()'],
  ];
}

function hlJSON(s) {
  return esc(s).replace(/("(?:[^"\\]|\\.)*")(\s*:)?|\b(-?\d+(?:\.\d+)?)\b/g, (a, str, colon, num) =>
    str ? (colon ? `<span class="tk-prop">${str}</span>${colon}` : `<span class="tk-str">${str}</span>`) : `<span class="tk-num">${num}</span>`,
  );
}

function audit(root) {
  const ul = root.querySelector('.audit-metrics');
  const ring = root.querySelector('.as-ring');
  const num = root.querySelector('.as-n');
  ul.innerHTML = METRICS.map(m => `<li data-k="${m.k}"><span>${m.name}<i></i></span><b>...</b><small>${m.label}</small></li>`).join('');

  const CHK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  const NO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  root.querySelector('.audit-feats').innerHTML = features()
    .map(([n, ok, code]) => `<li class="${ok ? 'y' : 'n'}">${ok ? CHK : NO}<span>${n}</span><code>${esc(code)}</code></li>`)
    .join('');

  const ld = document.querySelector('script[type="application/ld+json"]');
  if (ld) {
    try {
      root.querySelector('.ld-code').innerHTML = hlJSON(JSON.stringify(JSON.parse(ld.textContent), null, 2));
    } catch {
      root.querySelector('.ld-code').textContent = ld.textContent.trim();
    }
  }

  let shown = 0;
  let anim = 0;
  const count = to => {
    cancelAnimationFrame(anim);
    const from = shown;
    const t0 = performance.now();
    const f = now => {
      const k = reduce.matches ? 1 : Math.min(1, (now - t0) / 1400);
      shown = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      num.textContent = shown;
      if (k < 1) anim = requestAnimationFrame(f);
    };
    anim = requestAnimationFrame(f);
  };

  return onVitals(v => {
    let sum = 0;
    let wsum = 0;
    for (const m of METRICS) {
      const li = ul.querySelector(`[data-k="${m.k}"]`);
      const val = v[m.k];
      if (val == null) {
        li.querySelector('b').textContent = m.wait ? 'Sin medir' : '...';
        if (m.wait) li.querySelector('small').textContent = `${m.label}. ${m.wait}.`;
        li.removeAttribute('data-s');
        continue;
      }
      li.querySelector('b').textContent = m.fmt(val);
      li.querySelector('small').textContent = m.label;
      li.dataset.s = rate(m, val);
      sum += scoreOf(m, val) * m.w;
      wsum += m.w;
    }
    if (!wsum) return;
    const score = Math.round(sum / wsum);
    ring.style.setProperty('--pct', score);
    ring.style.setProperty('--ring', score >= 90 ? '#0cce6b' : score >= 50 ? '#ffa400' : '#ff4e42');
    count(score);
  });
}

export function init(panel) {
  const live = panel.querySelector('.live'), aud = panel.querySelector('.audit');
  preparar(live, liveEditor);
  preparar(panel.querySelector('.seo'), seo);
  preparar(aud, audit);
  preparar(panel.querySelector('.web-wall'), wall => muroPiezas(wall, 'web'));
  return {};
}
