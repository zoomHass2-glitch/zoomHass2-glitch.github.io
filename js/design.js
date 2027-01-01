// Seccion 02: el monograma real de Illustrator a Photoshop, el tablero de
// marca, iconos con reticula, el proceso, el muro de Dribbble y tutoriales.
import { H_AI } from './h-ai.js';
import { DRIBBBLE } from './data.js';
import { usar, demoVideo } from './demo-video.js';
import { tituloDiseno } from './titulos.js';
import { arcoGaleria } from './arco.js';
import { alAcercarse, esperaMedia, preparar, raizScroll } from './cerca.js';

const NS = 'http://www.w3.org/2000/svg';
import { reduce, soloMov } from './quieto.js';
const STOP = Symbol('stop');
const svgEl = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.append(e);
  return e;
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ---------- 2.1 Del trazo al cromo: Illustrator y despues Photoshop ----------
   El proceso real del logo: en Illustrator se dibuja el contorno con la pluma (el trazado original del
   .ai) y se rellena en negro; se copia y en Photoshop entra como objeto inteligente sobre una capa de
   relleno, y el cromo sale de dos estilos de capa con los valores del .psd: superposicion de degradado
   (negro, blanco, 90 grados) y bisel y relieve (bisel interior, cincelar suave, 60 %, 13 px, contorno de
   brillo Resource Boy 01). Solo cambian atributos del SVG, opacidad y desplazamientos. */
const TOOL_ICONS = {
  sel: '<path d="M5 3l14 7.5-6.2 1.7L9.5 18z" fill="currentColor"/>',
  dsel: '<path d="M5 3l14 7.5-6.2 1.7L9.5 18z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  pen: '<path d="M12 3 6 10l2.5 7h7L18 10z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 3v6.5" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="11" r="1.6" fill="currentColor"/><path d="M8.5 20.5h7" stroke="currentColor" stroke-width="1.6"/>',
  curv: '<path d="M4 18c4-12 12-12 16 0" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="9" r="2" fill="currentColor"/>',
  type: '<path d="M5 5h14M12 5v14M9 19h6" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  line: '<path d="M5 19 19 5" stroke="currentColor" stroke-width="1.6"/>',
  rect: '<rect x="4.5" y="6.5" width="15" height="11" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  brush: '<path d="M18.5 3.5 10 12l2 2 8.5-8.5a1.4 1.4 0 0 0-2-2z" fill="currentColor"/><path d="M9 13c-3 0-4 2-4.5 5.5C8 18 10.5 17 11 15z" fill="currentColor"/>',
  rotate: '<path d="M19 12a7 7 0 1 1-2.1-5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M17.5 3v4.5H13" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  grad: '<rect x="4" y="4" width="16" height="16" rx="1" fill="url(#ai-tg)" stroke="currentColor" stroke-width="1.2"/>',
  drop: '<path d="M14 4l6 6-2 2-1-1-7 7H7v-3l7-7-1-1z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  hand: '<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v6V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 6-6 6-2.5 0-4-1.2-5.5-3.5L4 13.2a1.5 1.5 0 0 1 2.5-1.6z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
  zoom: '<circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m15 15 5 5" stroke="currentColor" stroke-width="1.8"/>',
  move: '<path d="M4 3l12 6.5-5.3 1.5L8 16z" fill="currentColor"/><path d="M17 13v8M13 17h8" stroke="currentColor" stroke-width="1.6"/>',
  marq: '<rect x="4.5" y="5.5" width="15" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.6 2"/>',
  lasso: '<ellipse cx="13" cy="9" rx="7.5" ry="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7.5 12.5c-2.2 2-1.2 5 1.4 5.4L7.5 21" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  crop: '<path d="M7 3v14h14M3 7h14v14" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  eraser: '<path d="M14 4l6 6-9 9H6l-3-3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 9l6 6" stroke="currentColor" stroke-width="1.6"/>',
};
const TOOLS = {
  ai: ['sel', 'dsel', 'pen', 'curv', 'type', 'line', 'rect', 'brush', '|', 'rotate', 'grad', 'drop', '|', 'hand', 'zoom'],
  ps: ['move', 'marq', 'lasso', 'crop', '|', 'drop', 'brush', 'eraser', 'grad', '|', 'pen', 'type', 'dsel', '|', 'hand', 'zoom'],
};
const dTramo = s => `M${s.m}` + s.s.map(c => `C${c[0]},${c[1]} ${c[2]},${c[3]} ${c[4]},${c[5]}`).join('') + 'Z';
const D_H = H_AI.map(dTramo).join('');
const ANCLAS = H_AI.reduce((n, s) => n + s.s.length, 0);

function aiWindow(win) {
  const svg = win.querySelector('.ai-svg');
  const canvasBox = win.querySelector('.ai-canvas');
  const cursor = win.querySelector('.ai-cursor');
  const finalImg = win.querySelector('.ai-final');
  const relleno = win.querySelector('.ps-relleno');
  const fx = win.querySelector('.ps-fx');
  const fxRow = k => fx.querySelector(`[data-fx="${k}"]`);
  const props = k => win.querySelector(`[data-p="${k}"]`);
  const stTool = win.querySelector('.ai-st-tool');
  const stStep = win.querySelector('.ai-st-step');
  const layer = k => win.querySelector(`.ai-layers li[data-l="${k}"]`);
  const toolsEl = win.querySelector('.ai-tools');

  let modo = '';
  const setModo = m => {
    if (m === modo) return;
    modo = m;
    win.classList.toggle('is-ps', m === 'ps');
    toolsEl.innerHTML =
      `<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="ai-tg" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient></defs></svg>` +
      TOOLS[m].map(t => (t === '|' ? '<span class="sep"></span>' : `<span data-t="${t}"><svg viewBox="0 0 24 24">${TOOL_ICONS[t]}</svg></span>`)).join('') +
      '<span class="ai-fs"><i></i><i></i></span>';
  };
  const setTool = (t, nombre) => {
    toolsEl.querySelectorAll('[data-t]').forEach(s => s.classList.toggle('on', s.dataset.t === t));
    stTool.textContent = nombre;
  };
  const capas = (lista, cur = []) =>
    win.querySelectorAll('.ai-layers li[data-l]').forEach(li => {
      li.classList.toggle('on', lista.includes(li.dataset.l));
      li.classList.toggle('cur', cur.includes(li.dataset.l));
    });

  let token = null;
  let running = false;
  let visible = false;
  let open = true;

  // en pausa (fuera de la vista) la secuencia se queda en el paso en que estaba y sigue al volver
  let pausada = false;
  const enEspera = [];
  const wait = ms =>
    new Promise((res, rej) => {
      const my = token;
      const fin = () => (my.dead ? rej(STOP) : res());
      setTimeout(() => (pausada && !my.dead ? enEspera.push(fin) : fin()), ms);
    });
  const seguir = () => {
    pausada = false;
    for (const f of enEspera.splice(0)) f();
  };

  // De coordenadas del SVG a pixeles dentro de .ai-canvas
  function toPx(x, y) {
    const m = svg.getScreenCTM();
    const b = canvasBox.getBoundingClientRect();
    if (!m) return [0, 0];
    // pixeles de pantalla a pixeles sin escalar (la pantalla puede llevar zoom)
    const z = canvasBox.currentCSSZoom || 1;
    return [(m.a * x + m.c * y + m.e - b.left) / z, (m.b * x + m.d * y + m.f - b.top) / z];
  }
  let cur = null, curRaf = 0;
  const moveCursor = (x, y) => {
    cur = [x, y];
    const [px, py] = toPx(x, y);
    cursor.style.translate = `${px - 2}px ${py - 2}px`;
  };
  // el cursor se desliza fotograma a fotograma (requestAnimationFrame, que el reloj del grabador controla)
  // siguiendo la curva que va a trazar; antes saltaba de ancla en ancla con una transicion CSS de 0,12 s
  // seno de ida y vuelta: el pico de velocidad es 1,57 veces la media (con la cubica era el triple)
  const suave = k => (1 - Math.cos(Math.PI * k)) / 2;
  const deslizar = (punto, dur) => {
    cancelAnimationFrame(curRaf);
    if (dur <= 0 || reduce.matches) { moveCursor(...punto(1)); return; }
    const t0 = performance.now();
    const paso = now => {
      const k = Math.min(1, (now - t0) / dur);
      moveCursor(...punto(suave(k)));
      if (k < 1) curRaf = requestAnimationFrame(paso);
    };
    curRaf = requestAnimationFrame(paso);
  };
  const recta = (a, b) => k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const bezier = (p, c) => k => {
    const u = 1 - k, A = u * u * u, Bq = 3 * u * u * k, C = 3 * u * k * k, D = k * k * k;
    return [A * p[0] + Bq * c[0] + C * c[2] + D * c[4], A * p[1] + Bq * c[1] + C * c[3] + D * c[5]];
  };
  const unit = () => 880 / Math.max(1, svg.getBoundingClientRect().width / (svg.currentCSSZoom || 1));

  // caja de transformacion con sus ocho tiradores (y la cruz de "colocar" de Photoshop)
  function caja(b, cruz) {
    const u = unit();
    const g = svgEl('g', { class: 'caja' }, svg);
    svgEl('rect', { class: 'bbox', x: b.x, y: b.y, width: b.width, height: b.height }, g);
    if (cruz) {
      svgEl('line', { class: 'bbox', x1: b.x, y1: b.y, x2: b.x + b.width, y2: b.y + b.height }, g);
      svgEl('line', { class: 'bbox', x1: b.x + b.width, y1: b.y, x2: b.x, y2: b.y + b.height }, g);
    }
    const hs = 7 * u, X = b.x + b.width, Y = b.y + b.height, cx = b.x + b.width / 2, cy = b.y + b.height / 2;
    for (const [hx, hy] of [[b.x, b.y], [cx, b.y], [X, b.y], [X, cy], [X, Y], [cx, Y], [b.x, Y], [b.x, cy]])
      svgEl('rect', { class: 'bbox-h', x: hx - hs / 2, y: hy - hs / 2, width: hs, height: hs }, g);
    return g;
  }

  function reset() {
    setModo('ai');
    svg.innerHTML = `<defs><linearGradient id="ps-deg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>`;
    finalImg.classList.remove('show');
    relleno.classList.remove('on');
    fx.classList.remove('on');
    fx.querySelectorAll('li').forEach(li => li.classList.remove('on', 'sel'));
    win.style.setProperty('--ai-fill', 'linear-gradient(135deg, #fff 45%, #e33 45% 55%, #fff 55%)');
    win.style.setProperty('--ai-stroke', '#111');
    capas(['capa']);
    win.querySelector('[data-l="capa1"]').classList.remove('con-fx');
    props('x').textContent = '0 px';
    props('y').textContent = '0 px';
    props('n').textContent = '0';
    setTool('pen', 'Pluma (P)');
    stStep.textContent = 'Listo';
    cursor.classList.remove('closing');
    cursor.style.opacity = '1';
  }

  // Un trazado del .ai, ancla por ancla: el tramo crece hasta el ancla nueva y se ven sus manejadores
  async function trazar(sub, hechas, ms) {
    const u = unit(), sq = 6 * u;
    const g = svgEl('g', { class: 'shape-g' }, svg);
    const linea = svgEl('path', { class: 'seg' }, g);
    const manejadores = svgEl('g', {}, g);
    const anclas = svgEl('g', { class: 'anclas' }, g);
    const ancla = (x, y) => {
      anclas.lastElementChild?.classList.remove('sel');
      svgEl('rect', { class: 'anc sel', x: x - sq / 2, y: y - sq / 2, width: sq, height: sq }, anclas);
    };
    let d = `M${sub.m}`;
    // el salto hasta el trazado siguiente dura segun la distancia, para que su pico de velocidad sea el
    // mismo que al trazar (antes era fijo y cruzaba 300 px en dos fotogramas)
    const llegar = cur ? Math.min(700, Math.max(260, 2 * Math.hypot(sub.m[0] - cur[0], sub.m[1] - cur[1]))) : 0;
    deslizar(cur ? recta(cur, sub.m) : () => sub.m, llegar);
    await wait(llegar);
    ancla(...sub.m);
    await wait(Math.max(0, ms * 2 - llegar));
    const n = sub.s.length;
    // la pluma recorre todo el trazado a velocidad constante (por distancia, no por ancla: las anclas
    // estan a distancias muy distintas y repartir el tiempo por ancla hacia que el cursor acelerase y
    // frenase sin parar); cada segmento aparece al pasar por su ancla, como en Illustrator
    const tramos = [];
    let total = 0;
    for (let i = 0, p0 = sub.m; i < n; i++) {
      const f = bezier(p0, sub.s[i]);
      let L = 0;
      for (let j = 1, a = p0; j <= 12; j++) { const b = f(j / 12); L += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; }
      tramos.push({ f, L, fin: (total += L) });
      p0 = [sub.s[i][4], sub.s[i][5]];
    }
    const durTotal = n * ms;
    let marcadas = 0;
    const marcar = i => {
      const c = sub.s[i], sig = sub.s[(i + 1) % n];
      const x = c[4], y = c[5];
      d += `C${c[0]},${c[1]} ${c[2]},${c[3]} ${x},${y}`;
      linea.setAttribute('d', d);
      const ultima = i === n - 1;
      if (ultima) cursor.classList.add('closing');
      else ancla(x, y);
      // manejadores del ancla: entrada (c2) y salida (c1 del tramo siguiente)
      manejadores.innerHTML = '';
      if (Math.hypot(c[2] - x, c[3] - y) > 2 || Math.hypot(sig[0] - x, sig[1] - y) > 2) {
        svgEl('path', { class: 'hdl', d: `M${c[2]},${c[3]}L${x},${y}L${sig[0]},${sig[1]}` }, manejadores);
        svgEl('circle', { class: 'hdl-dot', cx: c[2], cy: c[3], r: 2.4 * u }, manejadores);
        svgEl('circle', { class: 'hdl-dot', cx: sig[0], cy: sig[1], r: 2.4 * u }, manejadores);
      }
      const k = hechas + i + 1;
      props('x').textContent = `${Math.round(x)} px`;
      props('y').textContent = `${Math.round(y)} px`;
      props('n').textContent = String(k);
      stStep.textContent = ultima ? 'Trazado cerrado' : `Ancla ${k} de ${ANCLAS}`;
    };
    const my = token;
    await new Promise((res, rej) => {
      cancelAnimationFrame(curRaf);
      let t = 0, antes = performance.now();
      const paso = now => {
        if (my.dead) return rej(STOP);
        // en pausa el reloj de la pluma no corre
        if (!pausada) t += now - antes;
        antes = now;
        const k = reduce.matches ? 1 : Math.min(1, t / durTotal);
        const s = k * total;
        while (marcadas < n && (tramos[marcadas].fin <= s || k >= 1)) marcar(marcadas++);
        const i = Math.min(marcadas, n - 1), tr = tramos[i], ini = tr.fin - tr.L;
        moveCursor(...tr.f(k >= 1 ? 1 : Math.min(1, Math.max(0, (s - ini) / (tr.L || 1)))));
        if (k < 1) curRaf = requestAnimationFrame(paso);
        else res();
      };
      curRaf = requestAnimationFrame(paso);
    });
    await wait(ms);
    cursor.classList.remove('closing');
    manejadores.innerHTML = '';
    linea.setAttribute('d', d + 'Z');
    anclas.lastElementChild?.classList.remove('sel');
    return g;
  }

  async function sequence() {
    reset();
    window.__marca?.('ciclo'); // herramientas/grabar: el video del 2.1 va de una marca a la siguiente
    await wait(700);
    // 1. Illustrator: el contorno original con la pluma
    capas(['capa', 'h'], ['h']);
    const grupos = [];
    let hechas = 0;
    for (const [i, sub] of H_AI.entries()) {
      if (i === 1) capas(['capa', 'h', 'r'], ['r']);
      grupos.push(await trazar(sub, hechas, i === 0 ? 38 : 55));
      hechas += sub.s.length;
    }
    setTool('sel', 'Selección (V)');
    cursor.style.opacity = '0';
    const forma = svgEl('path', { class: 'shape filled', d: D_H }, svg);
    const marco = caja(forma.getBBox());
    capas(['capa', 'h', 'r'], ['h', 'r']);
    stStep.textContent = `${H_AI.length} trazados seleccionados`;
    await wait(900);
    // relleno negro, sin trazo
    forma.classList.add('on');
    for (const g of grupos) g.classList.add('fuera');
    win.style.setProperty('--ai-fill', '#000');
    win.style.setProperty('--ai-stroke', '#0000');
    stStep.textContent = 'Relleno: negro. Trazo: ninguno';
    await wait(1500);
    stStep.textContent = 'Edición > Copiar (Ctrl+C)';
    await wait(1000);

    // 2. Photoshop: capa de relleno y el logo como objeto inteligente
    marco.remove();
    for (const g of grupos) g.remove();
    forma.classList.remove('on');
    setModo('ps');
    setTool('move', 'Mover (V)');
    win.style.setProperty('--ai-fill', '#000');
    win.style.setProperty('--ai-stroke', '#fff');
    capas(['relleno'], ['relleno']);
    relleno.classList.add('on');
    stStep.textContent = 'Nueva capa de relleno > Color uniforme';
    await wait(1200);
    forma.classList.add('on');
    const colocar = caja(forma.getBBox(), true);
    capas(['relleno', 'capa1'], ['capa1']);
    stStep.textContent = 'Pegar como objeto inteligente (Ctrl+V)';
    await wait(1500);
    colocar.classList.add('fuera');
    stStep.textContent = 'Capa 1: objeto inteligente';
    await wait(600);
    // estilos de capa con los valores del .psd
    fx.classList.add('on');
    stStep.textContent = 'Capa > Estilo de capa';
    await wait(900);
    const grad = svgEl('path', { class: 'shape ps-grad', d: D_H }, svg);
    fxRow('degradado').classList.add('on', 'sel');
    getComputedStyle(grad).opacity; // fija el estado inicial para que la transicion se vea
    grad.classList.add('on');
    win.querySelector('[data-l="capa1"]').classList.add('con-fx');
    capas(['relleno', 'capa1', 'fx-deg'], ['capa1']);
    stStep.textContent = 'Degradado: negro a blanco, 90°';
    await wait(2000);
    fxRow('degradado').classList.remove('sel');
    fxRow('bisel').classList.add('on', 'sel');
    finalImg.classList.add('show');
    capas(['relleno', 'capa1', 'fx-deg', 'fx-bisel'], ['capa1']);
    stStep.textContent = 'Bisel y relieve: Resource Boy 01';
    await wait(2600);
    fx.classList.remove('on');
    capas(['relleno', 'capa1', 'fx-deg', 'fx-bisel']);
    stStep.textContent = 'Archivo > Exportar > Exportar como PNG';
    await wait(1400);
    stStep.textContent = 'Exportado: monograma-H.png';
    await wait(4200);
    // se cierra el documento antes de volver a Illustrator, para que el cromo no se cruce con la otra ventana
    stStep.textContent = 'Archivo > Cerrar';
    finalImg.classList.remove('show');
    grad.classList.remove('on');
    forma.classList.remove('on');
    await wait(1500);
  }

  function showFinal() {
    reset();
    setModo('ps');
    setTool('move', 'Mover (V)');
    relleno.classList.add('on');
    finalImg.classList.add('show');
    win.querySelector('[data-l="capa1"]').classList.add('con-fx');
    capas(['relleno', 'capa1', 'fx-deg', 'fx-bisel']);
    cursor.style.opacity = '0';
    stStep.textContent = 'Exportado: monograma-H.png';
  }

  async function run() {
    if (running) return;
    running = true;
    const my = (token = { dead: false });
    try {
      while (!my.dead) await sequence();
    } catch (e) {
      if (e !== STOP) console.error(e);
    }
    running = false;
  }
  const halt = () => {
    if (token) token.dead = true;
    seguir();
  };
  const kick = () => {
    if (!visible || !open) { pausada = true; return; }
    if (reduce.matches) return showFinal();
    seguir();
    if (!running) run();
  };

  win.querySelector('.ai-replay').addEventListener('click', async () => {
    halt();
    while (running) await new Promise(r => setTimeout(r, 30));
    if (reduce.matches) showFinal();
    else run();
  });
  new IntersectionObserver(
    ([e]) => {
      visible = e.intersectionRatio > 0;
      kick();
    },
    { threshold: 0.35 },
  ).observe(win);
  reset();

  return {
    show() {
      open = true;
      kick();
    },
    hide() {
      open = false;
      halt();
    },
  };
}

/* ---------- Tablero de marca ---------- */
function brandBoard(root) {
  const toast = root.querySelector('.sw-toast');
  let tt;
  root.querySelectorAll('.sw').forEach(b =>
    b.addEventListener('click', async () => {
      const hex = b.dataset.hex;
      let ok = true;
      try {
        await navigator.clipboard.writeText(hex);
      } catch {
        ok = false;
      }
      toast.textContent = ok ? `${b.querySelector('span').textContent}, ${hex}, copiado al portapapeles` : `${b.querySelector('span').textContent}: ${hex}`;
      clearTimeout(tt);
      tt = setTimeout(() => (toast.textContent = ''), 2600);
    }),
  );

  const spec = root.querySelector('.type-spec');
  const ax = { wght: 720, wdth: 82 };
  const applyType = () => {
    spec.style.fontWeight = ax.wght;
    spec.style.fontVariationSettings = `'wdth' ${ax.wdth}, 'opsz' 96`;
  };
  root.querySelectorAll('input[data-axis]').forEach(inp =>
    inp.addEventListener('input', () => {
      ax[inp.dataset.axis] = +inp.value;
      root.querySelector(`output[data-o="${inp.dataset.axis}"]`).textContent = inp.value;
      applyType();
    }),
  );
  applyType();

  // carta holografica: se inclina hacia el puntero (como mucho 14 grados) y el brillo la sigue; al salir vuelve
  // a su sitio y el brillo sigue barriendo solo. Un fotograma por movimiento como mucho
  const holo = root.querySelector('.holo');
  if (holo) {
    let raf = 0, px = 0, py = 0;
    const poner = () => {
      raf = 0;
      holo.style.setProperty('--ry', (px * 14).toFixed(2) + 'deg');
      holo.style.setProperty('--rx', (-py * 14).toFixed(2) + 'deg');
      holo.style.setProperty('--bx', (px * 40).toFixed(1) + '%');
    };
    holo.addEventListener('pointermove', e => {
      const r = holo.getBoundingClientRect();
      px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      py = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      holo.classList.add('mira');
      if (!raf) raf = requestAnimationFrame(poner);
    });
    holo.addEventListener('pointerleave', () => { px = py = 0; holo.classList.remove('mira'); if (!raf) raf = requestAnimationFrame(poner); });
  }
}

/* ---------- Iconos propios (reticula de 24 px, trazo de 2 px) ---------- */
const ICON_SET = [
  ['Anillo', '<circle cx="12" cy="15" r="6"/><path d="M9.5 3h5l2 2.6L12 9 7.5 5.6z"/>'],
  ['Diamante', '<path d="M6 4h12l4 5-10 11L2 9z"/><path d="M2 9h20"/><path d="m10 4-2 5 4 11 4-11-2-5"/>'],
  ['Flujo', '<rect x="2" y="9" width="6" height="6" rx="1.5"/><rect x="16" y="3" width="6" height="6" rx="1.5"/><rect x="16" y="15" width="6" height="6" rx="1.5"/><path d="M8 12h2c2.5 0 2.5-6 6-6"/><path d="M10 12c2.5 0 2.5 6 6 6"/>'],
  ['Chat', '<path d="M20.5 11.5a8.5 8.5 0 0 1-12.3 7.6L3.5 20.5l1.4-4.6a8.5 8.5 0 1 1 15.6-4.4z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01"/>'],
  ['Pluma', '<path d="M12 3 5.5 10l3 8h7l3-8z"/><path d="M12 3v7"/><circle cx="12" cy="12" r="2"/><path d="M8 21h8"/>'],
  ['Cámara', '<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h2L9 4h6l1.5 2h2A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><circle cx="12" cy="13" r="4"/>'],
  ['SEO', '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m21 21-5.2-5.2"/><path d="m7 12.5 2.3-2.5 2 2 2.7-3.2"/>'],
  ['Vídeo', '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>'],
];

function iconSet(root) {
  const ul = root.querySelector('.icon-set');
  let grid = '';
  for (let i = 1; i < 24; i++) grid += `<line x1="${i}" y1="0" x2="${i}" y2="24"/><line x1="0" y1="${i}" x2="24" y2="${i}"/>`;
  grid += '<rect x="0" y="0" width="24" height="24" fill="none" style="stroke:var(--line-2);stroke-width:.08"/>';
  grid += '<circle class="key" cx="12" cy="12" r="10"/><rect class="key" x="3" y="3" width="18" height="18" rx="2"/><rect class="key" x="4" y="2" width="16" height="20" rx="2"/><rect class="key" x="2" y="4" width="20" height="16" rx="2"/>';
  ul.innerHTML = ICON_SET.map(
    ([name, body]) => `<li><span class="ic-box"><svg viewBox="0 0 24 24" aria-hidden="true"><g class="grid">${grid}</g><g class="draw">${body}</g></svg></span><small>${name}</small></li>`,
  ).join('');
  ul.querySelectorAll('.draw > *').forEach((el, i, all) => {
    const len = Math.ceil(el.getTotalLength ? el.getTotalLength() : 80) + 1;
    el.style.setProperty('--len', len);
    el.style.setProperty('--d', [...el.parentNode.children].indexOf(el));
  });
  const io = new IntersectionObserver(
    es => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        const items = [...ul.children];
        items.forEach((li, i) => setTimeout(() => li.classList.add('in'), reduce.matches ? 0 : i * 110));
        io.disconnect();
      }
    },
    { threshold: 0.3 },
  );
  io.observe(ul);
  root.querySelector('.grid-toggle').addEventListener('change', e => root.querySelector('.icons-wrap').classList.toggle('show-grid', e.target.checked));
}

/* ---------- Proceso: el render real por tramos ----------
   Cada etapa es un tramo del video del reel (segundos). El video avanza solo mientras se ve;
   la barra marca la etapa y el punto del tramo, y al arrastrarla se recorre el render. */
const PROC = [[0.3, 3.6], [3.6, 7.6], [7.6, 12], [12, 22.3]];
function process(root) {
  const range = root.querySelector('.proc-range');
  const video = root.querySelector('.proc-stage video');
  const steps = [...root.querySelectorAll('.proc-steps li')];
  const toTime = v => {
    const i = Math.min(3, Math.max(0, Math.floor(v - 1)));
    const [a, b] = PROC[i];
    return a + (b - a) * Math.min(1, v - 1 - i);
  };
  const toValue = t => {
    const i = Math.max(0, PROC.findIndex(([a, b]) => t >= a && t < b));
    const [a, b] = PROC[i];
    return 1 + i + Math.min(0.999, (t - a) / (b - a));
  };
  const mark = v => {
    range.value = v;
    const cur = Math.min(4, Math.floor(v));
    steps.forEach(li => li.classList.toggle('on', +li.dataset.s === cur));
  };
  let dragging = false, visible = false;
  const play = () => visible && !dragging && !soloMov.matches && video.play().catch(() => {});
  video.addEventListener('timeupdate', () => {
    if (dragging) return;
    if (video.currentTime >= PROC[3][1]) video.currentTime = PROC[0][0];
    mark(toValue(video.currentTime));
  });
  range.addEventListener('input', () => {
    dragging = true;
    video.pause();
    video.currentTime = toTime(+range.value);
    mark(+range.value);
  });
  range.addEventListener('change', () => {
    dragging = false;
    play();
  });
  steps.forEach(li =>
    li.addEventListener('click', () => {
      video.currentTime = PROC[+li.dataset.s - 1][0];
      mark(+li.dataset.s);
      play();
    }),
  );
  mark(1);
  // el video del proceso empieza a bajar dos pantallas antes de verse
  alAcercarse(root.querySelector('.process'), () => { if (video.preload === 'none') { video.preload = 'auto'; video.currentTime = PROC[0][0]; } return esperaMedia(video, 'canplay'); });
  new IntersectionObserver(
    ([e]) => {
      visible = e.intersectionRatio > 0;
      if (visible) {
        if (video.preload === 'none') {
          video.preload = 'auto';
          video.currentTime = PROC[0][0];
        }
        play();
      } else video.pause();
    },
    { threshold: 0.4 },
  ).observe(root.querySelector('.process'));
}

/* ---------- Identidades: tres columnas que derivan en sentidos opuestos ----------
   Solo las identidades, al doble de su tamano en pantalla, sin enlace ni credito en pantalla. Cada columna lleva sus piezas
   dos veces y se desplaza media altura en bucle (solo transform); al pasar el raton se detiene y la
   pieza se endereza. */
export function muroPiezas(wall, cat) {
  if (!wall) return;
  // pixeles reales de una pieza: un 31 % del ancho en escritorio y un 46 % en movil, por la densidad de pantalla
  const ancho = (innerWidth < 760 ? 0.46 : 0.31) * innerWidth * (devicePixelRatio || 1);
  // pedir 800 px para una pieza de 380 obligaba a reducirla al pintar (lo mas caro sin grafica)
  const paso = [400, 480, 640, 800, 1200].find(w => w >= ancho * 0.95) || 1200;
  const ids = DRIBBBLE.filter(d => d.cat === cat).map(d => ({ ...d, img: d.img.replace(/resize=\d+x\d+/, `resize=${paso}x${paso * 3 / 4}`) }));
  const cols = [[], [], []];
  ids.forEach((d, i) => cols[i % 3].push(d));
  const nombre = d => d.title.split(/ [-:|] | for /)[0];
  const img = (d, alt) => `<img src="${esc(d.img)}" alt="${alt}" loading="lazy" decoding="async" referrerpolicy="no-referrer" width="800" height="600">`;
  // una web propia (d.web) es un boton que la abre dentro de la pagina (web-pop.js); la copia del bucle no recibe el foco
  const pieza = (d, rep) => d.web
    ? `<li class="pieza-web"${rep ? ' aria-hidden="true"' : ''}><button type="button" data-web="${esc(d.web)}" data-title="${esc(nombre(d))}"${rep ? ' tabindex="-1"' : ` aria-label="Abrir la web ${esc(nombre(d))}"`}>${img(d, '')}<span class="pieza-tag">Web en vivo<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></span></button></li>`
    : `<li${rep ? ' aria-hidden="true"' : ''}>${img(d, rep ? '' : esc(nombre(d)))}</li>`;
  wall.innerHTML = cols.map((c, k) => `<ul class="id-col" style="--k:${k}">${c.map(d => pieza(d)).join('')}${c.map(d => pieza(d, true)).join('')}</ul>`).join('');
  wall.querySelectorAll('img').forEach(img => img.addEventListener('error', () => img.closest('li').remove(), { once: true }));
  if (ids.some(d => d.web)) wall.addEventListener('click', e => {
    const b = e.target.closest('button[data-web]');
    if (b) import('./web-pop.js').then(m => m.abrirWeb({ url: b.dataset.web, title: b.dataset.title }, b));
  });
}
// en escritorio con WebGL2 la tira curva (arco.js); si no, el muro de columnas
// La galeria curva crea un contexto WebGL, y esa llamada espera a la grafica: con la portada recien abierta
// (videos, la entrada de las tarjetas) se midieron 5 s de pagina congelada en un portatil Intel HD 520.
// Se monta con el hilo libre, pasada la entrada, o en cuanto su pantalla asoma, lo que llegue antes.
const conCalma = wall => new Promise(fin => {
  let hecho = false;
  const ya = () => { if (hecho) return; hecho = true; io.disconnect(); fin(); };
  const io = new IntersectionObserver(es => es.some(e => e.isIntersecting) && ya(), { root: raizScroll(wall), rootMargin: '25% 0px' });
  io.observe(wall);
  const ocioso = window.requestIdleCallback || (f => setTimeout(f, 200));
  (window.__carga || Promise.resolve()).then(() => setTimeout(() => ocioso(ya, { timeout: 4000 }), 2500));
});
const identidades = async root => {
  const wall = root.querySelector('.id-wall');
  if (!wall) return;
  // en la galeria la pieza central mide unos 470 px de ancho y la foto se amplia 1,18 para derivar dentro:
  // 1000 px bastan con la densidad de lienzo de 1,5 (arco.js) y 800 en pantallas normales. Pedir 1600 obligaba
  // a decodificar y reducir cada foto
  const ids = DRIBBBLE.filter(d => d.cat === 'identidad').map(d => ({ img: d.img.replace(/resize=\d+x\d+/, devicePixelRatio > 1.2 ? 'resize=1000x750' : 'resize=800x600'), alt: d.title.split(/ [-:|] | for /)[0] }));
  // sin grafica real (se sabe en un hilo aparte, window.__glSoftP) va el muro de columnas
  const soft = await window.detectarGrafica();
  if (soft) return muroPiezas(wall, 'identidad');
  await conCalma(wall);
  if (!arcoGaleria(wall, ids, () => muroPiezas(wall, 'identidad'))) muroPiezas(wall, 'identidad');
};

// 2.1 grabado: la misma secuencia como video en bucle (herramientas/grabar/ventana21.cjs). El boton
// Repetir se queda vivo encima y vuelve al principio del video
function aiVideo(win, datos) {
  const d = demoVideo(win, datos);
  const rep = win.querySelector('.ai-replay');
  win.append(rep);
  rep.addEventListener('click', () => d.reiniciar());
  return d;
}

export function init(panel) {
  const win = panel.querySelector('[data-ai]');
  let ai, active = true;
  preparar(win, () => {
    const grab = usar('ventana21');
    ai = grab ? aiVideo(win, grab) : aiWindow(win);
    if (!active) ai.hide();
  });
  preparar(panel.querySelector('.brand-board'), brandBoard);
  preparar(panel.querySelector('.process'), () => process(panel));
  preparar(panel.querySelector('.id-wall'), () => identidades(panel));
  tituloDiseno(panel.querySelector('.panel-head .panel-title'));
  preparar(panel.querySelector('.anim-video'), v => { v.poster = v.dataset.poster; });
  // El reproductor con controles conserva preload="none" hasta que se pulse reproducir.
  return {
    show() { active = true; ai?.show(); },
    hide() { active = false; ai?.hide(); },
  };
}
