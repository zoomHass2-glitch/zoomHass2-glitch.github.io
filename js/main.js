// Entrada: fondo de puntos en canvas 2D, la web como pantallas, carga diferida de
// cada seccion con import() dinamico, inclinacion 3D de las tarjetas y reloj.
// Nada depende de WebGL ni de la tarjeta grafica.
import './vitals.js';
import { portada } from './portada.js';
import { luz } from './luz.js';
import { deck as makeDeck } from './deck.js';
import { dibujos } from './dibujos.js';
import { fondos } from './fondos.js';
import { letras } from './letras.js';
import { menuLateral } from './menu.js';
import { perezosas } from './cerca.js';
import { transformar } from './tarjeta.js';
import { pintarAnillo, envolvente, UP, HOLD, BACK } from './anillo.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
import { reduce } from './quieto.js';
/* ---------- Secciones: cada una se inicia la primera vez que se visita ---------- */
const panels = Object.fromEntries($$('.panel').map(p => [p.id, p]));
const cards = $$('.hub-card');
const loaders = {
  automatizacion: () => import('./automation.js'),
  diseno: () => import('./design.js'),
  web: () => import('./web.js'),
  video: () => import('./video.js'),
};
const ctrls = new Map();
function ensure(id) {
  if (!loaders[id]) return Promise.resolve({});
  if (!ctrls.has(id)) {
    ctrls.set(
      id,
      loaders[id]()
        .then(m => { const ctrl = m.init(panels[id]) || {}; perezosas(panels[id]); return ctrl; })
        .catch(err => {
          console.error(`No se pudo iniciar la sección ${id}`, err);
          return {};
        }),
    );
  }
  return ctrls.get(id);
}


// Una descarga fallida del cargador no debe impedir la navegación.
if (!window.__carga) {
  document.querySelector('.loader')?.remove();
  document.documentElement.classList.remove('cargando');
  window.__carga = Promise.resolve();
}
const bg = luz({ reduce });

// Fondo de ondas: el shader "Waves" grabado como video en bucle (20 s), asi no calcula nada en la grafica.
// Quieto con movimiento reducido y en pausa con la pestaña oculta
const liquid = document.querySelector('.bg-liquid');
if (liquid) {
  let entrada = false;
  // un 3 % mas rapido que la grabacion original
  liquid.defaultPlaybackRate = liquid.playbackRate = 1.03;
  // tambien en pausa mientras un fondo propio de seccion lo tapa (js/fondos.js): no se decodifica para nada
  const quieto = () => !entrada || reduce.matches || document.hidden || document.documentElement.classList.contains('fondo-tapado');
  const sync = () => (quieto() ? liquid.pause() : liquid.play().catch(() => {}));
  addEventListener('fondo-tapado', sync);
  reduce.addEventListener?.('change', sync);
  document.addEventListener('visibilitychange', sync);
  window.__carga.then(() => { entrada = true; sync(); });
}
const deck = makeDeck({ bg, reduce, ensure });
menuLateral();
// Animaciones CSS en bucle (cometas de las tarjetas, cintas, pulsos de n8n): seguian corriendo con su
// pantalla fuera de la vista. Cada pantalla que no se ve lleva .fuera y el CSS las congela.
{
  const tira = document.querySelector('.tira-unica');
  if (tira && 'IntersectionObserver' in window) {
    // y los videos de dentro se pausan: con la pantalla lejos (content-visibility: hidden, js/deck.js) el navegador
    // deja de avisar a los observadores de su interior y algunos (la estanteria, 1440 px) seguian decodificando
    // fuera de la vista hasta el pie. Al volver se reanudan solo los que se pausaron aqui
    const pausar = s => s.querySelectorAll('video').forEach(v => {
      if (!v.paused && !v.controls) { v.dataset.pausaFuera = '1'; v.pause(); }
      else if (v.controls && s.classList.contains('fuera')) v.pause();
    });
    const reanudar = s => {
      if (document.hidden) return;
      s.querySelectorAll('video[data-pausa-fuera]').forEach(v => {
        if (v.closest('.fuera')) return;
        delete v.dataset.pausaFuera;
        if (!v.ended && v.paused) v.play().catch(() => {});
      });
    };
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) reanudar(tira);
      else tira.querySelectorAll('.scr:not(.fuera)').forEach(pausar);
    });
    const marcar = e => {
      const s = e.target, fuera = !e.isIntersecting;
      s.classList.toggle('fuera', fuera);
      if (fuera) pausar(s);
      else reanudar(s);
    };
    const io = new IntersectionObserver(es => es.forEach(marcar), { root: getComputedStyle(tira).overflowY === 'visible' ? null : tira, rootMargin: '0px' });
    tira.querySelectorAll('.scr').forEach(s => io.observe(s));
  }
}
// cada pantalla con su propio fondo calculado (js/fondos.js)
fondos({ reduce });
// titulos con brillo por letra y barrido en cursiva (js/letras.js)
letras({ reduce });
if (location.search.includes('debug')) window.__debug = { bg, deck };

for (const c of cards) c.addEventListener('click', e => deck.goTo(c.dataset.open, { x: e.clientX, y: e.clientY }));

{
  // El deck ya llama a ensure al cambiar de pantalla. Anticipar solo el panel
  // próximo, sin inicializar n8n, galerías y vídeo a la vez en la portada.
  const cerca = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const section = entry.target.closest('.panel');
      if (section) ensure(section.id);
      cerca.unobserve(entry.target);
    }
  }, {rootMargin:innerWidth <= 760 ? '-1px 0px' : '40% 0px'});
  for (const section of Object.values(panels)) {
    if (section.firstElementChild) cerca.observe(section.firstElementChild);
  }
  perezosas();
}

/* ---------- Tarjetas vivas ----------
   Idea tomada de la tarjeta 3D de 21st (be-ui-tilt-card), pero sin esperar al raton: cada tarjeta
   flota sola en 3D con su propio ritmo (curva de Lissajous), un muelle (rigidez 200, amortiguacion
   15, masa 0.3) suaviza todo y con el raton encima la tarjeta mira al cursor. Solo cambia transform
   (sin repintar) y se para cuando la portada no se ve. El icono y el dibujo ya no se desplazan aparte:
   cada desplazamiento en cada imagen era una capa mas que componer.

   El cometa del borde, su resplandor, el brillo y el golpe de luz de la embestida van en un lienzo por
   tarjeta (.hc-ring, debajo del contenido) que pinta un hilo aparte (js/anillo.js, js/anillos-worker.js).
   Aqui solo se mueve la tarjeta. */
{
  const AX = 7, AY = 9, MAX = 12, K = 200, C = 15, M = 0.3;
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const grid = $('.orbit');
  const html = document.documentElement;
  const lienzo = c => {
    const cv = document.createElement('canvas');
    cv.className = 'hc-ring';
    cv.setAttribute('aria-hidden', 'true');
    c.prepend(cv);
    return cv;
  };
  const st = cards.map((c, i) => ({ c, i, rx: 0, ry: 0, vx: 0, vy: 0, cur: null, f: i * 1.7, hit: 0, z0: null, p: { cv: lienzo(c), i, r: 19, d: 1, hit: 0, ga: 0.1, gx: null, gy: null } }));
  // colores del area ya mezclados con transparente (el lienzo no entiende var() ni color-mix). Todas las
  // sondas a la vez, para que el navegador calcule estilos una sola vez
  const MEZCLAS = [['c', '--c', 100], ['c0', '--c', 0], ['c30', '--c', 30], ['c38', '--c', 38], ['c42', '--c', 42], ['d0', '--c2', 0], ['d26', '--c2', 26], ['d55', '--c2', 55]];
  const rgba = v => {
    const m = v.match(/^color\(srgb ([-\d.e]+) ([-\d.e]+) ([-\d.e]+)(?: \/ ([-\d.e]+))?\)$/);
    return m ? `rgba(${Math.round(m[1] * 255)},${Math.round(m[2] * 255)},${Math.round(m[3] * 255)},${m[4] ?? 1})` : v;
  };
  const sondas = st.map(s => MEZCLAS.map(([, v, p]) => {
    const i = document.createElement('i');
    i.style.cssText = `display:none;color:color-mix(in srgb, var(${v}) ${p}%, transparent)`;
    s.c.append(i);
    return i;
  }));
  st.forEach((s, n) => (s.p.k = Object.fromEntries(sondas[n].map((i, j) => [MEZCLAS[j][0], rgba(getComputedStyle(i).color)]))));
  sondas.flat().forEach(i => i.remove());
  // reloj comun con el hilo: milisegundos de epoca
  const epoca = now => performance.timeOrigin + now;

  // hilo aparte si el navegador puede pasarle el lienzo; si no, o si falla, se pinta en el bucle de aqui
  let hilo = null;
  const manda = m => hilo?.postMessage(m);
  const aqui = () => {
    hilo?.terminate();
    hilo = null;
    for (const s of st) {
      const cv = lienzo(s.c);
      s.p.cv.remove();
      s.p.cv = cv;
      s.p.x = cv.getContext('2d');
      medir(s);
    }
    sync();
  };
  if (typeof OffscreenCanvas !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype) {
    try {
      const lienzos = st.map(s => s.p.cv.transferControlToOffscreen());
      hilo = new Worker(new URL('../app/anillos-worker.js?v=1', import.meta.url));
      hilo.onerror = () => queueMicrotask(aqui);
      hilo.onmessage = ({ data }) => { if (data.t === 'fallo') aqui(); };
      hilo.postMessage({ t: 'init', lienzos, colores: st.map(s => s.p.k) }, lienzos);
    } catch {
      hilo = null;
    }
  }
  if (!hilo) for (const s of st) if (!s.p.x) { const cv = lienzo(s.c); s.p.cv.remove(); s.p.cv = cv; s.p.x = cv.getContext('2d'); }

  // el cometa se enciende al aterrizar las tarjetas (html.entrada-hecha, js/portada.js) en 0,6 s
  let encendida = 0;
  const encender = now => {
    if (encendida || !html.classList.contains('entrada-hecha')) return;
    encendida = epoca(now);
    manda({ t: 'encender', t0: encendida });
  };
  const encendido = t => {
    if (reduce.matches) return 1;
    if (!encendida) return 0;
    const k = Math.min(1, (t - encendida) / 600);
    return 1 - (1 - k) * (1 - k);
  };
  const pintar = (s, now) => { if (!hilo && s.p.x) pintarAnillo(s.p, epoca(now), encendido(epoca(now)), reduce.matches); };

  if (fino) for (const s of st) {
    s.c.addEventListener('pointermove', e => {
      const b = s.c.getBoundingClientRect();
      s.cur = [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height];
      // posicion dentro del lienzo, que empieza tras el borde de 1 px
      manda({ t: 'cursor', i: s.i, x: s.cur[0] * s.w - 1, y: s.cur[1] * s.h - 1 });
    });
    s.c.addEventListener('pointerleave', () => { s.cur = null; manda({ t: 'cursor', i: s.i, x: null, y: null }); });
  }
  // el lienzo es la caja de relleno: la tarjeta sin su borde de 1 px. Densidad 2 como maximo
  const medir = s => {
    const p = s.p;
    p.w = s.w - 2;
    p.h = s.h - 2;
    p.r = (parseFloat(getComputedStyle(s.c).getPropertyValue('--hc-r')) || 20) - 1;
    p.d = Math.min(devicePixelRatio || 1, 2);
    if (hilo) manda({ t: 'tam', i: s.i, w: p.w, h: p.h, r: p.r, d: p.d });
    // con el bucle parado, redimensionar borra el lienzo: se vuelve a pintar como estaba
    else if (!raf) pintar(s, performance.now());
  };
  const mide = new ResizeObserver(es => es.forEach(e => {
    const s = st.find(x => x.c === e.target);
    if (!s) return;
    s.w = e.target.offsetWidth;
    s.h = e.target.offsetHeight;
    medir(s);
  }));
  let raf = 0, last = 0, visible = false, started = false;
  for (const s of st) { s.w = s.c.offsetWidth; s.h = s.c.offsetHeight; medir(s); mide.observe(s.c); }
  // Embestida: tras la entrada, una tarjeta cada 2,6 s se lanza hacia el espectador (translateZ
  // 110 px en 180 ms), aguanta 300 ms de frente con un golpe de luz y vuelve en 900 ms. Se salta
  // la que tiene el raton encima. Solo transform y opacidad.
  const LUNGE_AT = 7000, LUNGE_EVERY = 2600, LUNGE_Z = 110;
  // cuenta desde ahora (portada() arranca justo despues) y tras el vuelo de entrada, mas corto con .quick
  let lungeI = -1, lungeT = 0, nextLunge = Infinity;
  // la entrada arranca cuando se va la carga (js/carga.js), con 300 ms de margen o ninguno con .quick
  (window.__carga || Promise.resolve()).then(() => (nextLunge = performance.now() + (document.documentElement.classList.contains('quick') ? LUNGE_AT - 2300 : LUNGE_AT - 2000) + 600));
  const lunge = (s, e) => {
    // e: 0 quieta, 1 en lo mas cerca. El golpe de luz lo pinta el lienzo con s.hit
    s.hit = e;
    s.c._tz = (LUNGE_Z * e).toFixed(1);
    transformar(s.c);
  };
  const step = now => {
    // en pantallas tactiles no hay cursor que seguir: 30 imagenes por segundo bastan para el vaiven
    if (now - last < (fino ? 15 : 32)) { raf = requestAnimationFrame(step); return; }
    let dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    encender(now);
    const t = now / 1000;
    if (lungeI < 0 && now >= nextLunge) {
      // siguiente tarjeta en orden, saltando la que esta bajo el cursor
      let k = 0, i = (st.lastLunge ?? -1);
      do { i = (i + 1) % st.length; k++; } while (st[i].cur && k <= st.length);
      if (!st[i].cur) {
        lungeI = st.lastLunge = i;
        lungeT = now;
        const s = st[i];
        s.z0 = s.c.style.zIndex;
        s.c.style.zIndex = '9';
        // el hilo del lienzo pinta el golpe de luz con la misma curva y el mismo reloj
        manda({ t: 'golpe', i, t0: epoca(now) });
      } else nextLunge = now + 600;
    }
    if (lungeI >= 0) {
      const s = st[lungeI];
      const u = now - lungeT;
      lunge(s, envolvente(u));
      if (u >= UP + HOLD + BACK) {
        lunge(s, 0);
        s.c.style.zIndex = s.z0 ?? '';
        lungeI = -1;
        nextLunge = now + LUNGE_EVERY - (UP + HOLD + BACK);
      }
    }
    for (const s of st) {
      // destino: el cursor si esta encima; si no, el vaivén propio de la tarjeta
      let tx, ty, px, py;
      if (s.cur) {
        [px, py] = s.cur;
        ty = (px - 0.5) * MAX;
        tx = (0.5 - py) * MAX;
      } else {
        tx = AX * Math.sin(t * 0.97 + s.f);
        ty = AY * Math.sin(t * 0.71 + s.f * 1.3);
      }
      // al embestir mira de frente al espectador
      tx *= 1 - s.hit;
      ty *= 1 - s.hit;
      // varios pasos cortos: el muelle es casi critico y con pasos largos se vuelve inestable
      for (let r = dt; r > 0; r -= 1 / 240) {
        const h = Math.min(r, 1 / 240);
        s.vx += ((K * (tx - s.rx) - C * s.vx) / M) * h;
        s.vy += ((K * (ty - s.ry) - C * s.vy) / M) * h;
        s.rx += s.vx * h;
        s.ry += s.vy * h;
      }
      const c = s.c;
      const rx = s.rx.toFixed(2), ry = s.ry.toFixed(2);
      if (rx !== c._rx || ry !== c._ry) {
        c._rx = rx;
        c._ry = ry;
        transformar(c);
      }
      if (hilo) continue;
      // sin hilo aparte el lienzo se pinta aqui. Brillo: sigue al cursor y sube al 15 % en 0,3 s; al salir
      // vuelve a su sitio. Tamano cacheado (ResizeObserver): leer offsetWidth tras escribir estilos forzaba
      // un recalculo por fotograma
      const p = s.p;
      if (s.cur) { p.gx = px * s.w - 1; p.gy = py * s.h - 1; } else p.gx = p.gy = null;
      p.ga += ((s.cur ? 0.15 : 0.1) - p.ga) * Math.min(1, dt / 0.1);
      p.hit = s.hit;
      pintar(s, now);
    }
    raf = requestAnimationFrame(step);
  };
  const sync = () => {
    const on = started && visible && !document.hidden && !reduce.matches;
    grid?.classList.toggle('quieta', !on);
    if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    manda({ t: 'marcha', on, quieto: reduce.matches });
    // al pararse, la tarjeta que embestia vuelve a su sitio y a su capa
    if (!on && lungeI >= 0) {
      const s = st[lungeI];
      lunge(s, 0);
      s.p.hit = 0;
      manda({ t: 'golpe', i: lungeI, t0: 0 });
      pintar(s, performance.now());
      s.c.style.zIndex = s.z0 ?? '';
      lungeI = -1;
      nextLunge = performance.now() + 1200;
    }
    if (reduce.matches) for (const s of st) { s.c._rx = s.c._ry = 0; transformar(s.c); pintar(s, performance.now()); }
  };
  window.__carga.then(() => { started = true; sync(); });
  const hero = $('.hero');
  if (hero) new IntersectionObserver(([e]) => { visible = e.intersectionRatio > 0; sync(); }, { threshold: [0, 0.01] }).observe(hero);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', sync);
  sync();
}

// dibujos de las tarjetas en canvas (js/dibujos.js), uno por area
dibujos({ cards, reduce });

portada({ reduce });
