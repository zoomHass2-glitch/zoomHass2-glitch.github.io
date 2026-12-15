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

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
import { reduce, ligero } from './quieto.js';
// Sin grafica (WebGL por software: el navegador tambien pinta por software) la web pasa a modo ligero en
// cuanto se sabe, antes de que nada se mueva: los adornos se quedan quietos y lo pesado no se repinta
window.__glSoftP?.then(soft => { if (soft) ligero(); });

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
        .then(m => m.init(panels[id]) || {})
        .catch(err => {
          console.error(`No se pudo iniciar la sección ${id}`, err);
          return {};
        }),
    );
  }
  return ctrls.get(id);
}


const bg = luz({ reduce });

// Fondo de ondas: el shader "Waves" grabado como video en bucle (20 s), asi no calcula nada en la grafica.
// Quieto con movimiento reducido y en pausa con la pestaña oculta
const liquid = document.querySelector('.bg-liquid');
if (liquid) {
  liquid.preload = 'auto';
  // un 3 % mas rapido que la grabacion original
  liquid.defaultPlaybackRate = liquid.playbackRate = 1.03;
  // tambien en pausa mientras un fondo propio de seccion lo tapa (js/fondos.js): no se decodifica para nada
  // y en modo ligero se queda quieto en su imagen: son las ondas de adorno, no contenido
  const quieto = () => reduce.matches || document.hidden || document.documentElement.classList.contains('fondo-tapado') || document.documentElement.classList.contains('ligero');
  const sync = () => (quieto() ? liquid.pause() : liquid.play().catch(() => {}));
  addEventListener('fondo-tapado', sync);
  addEventListener('ligero', sync);
  reduce.addEventListener?.('change', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
}
const deck = makeDeck({ bg, reduce, ensure });
// las pantallas cercanas a la de entrada se encajan con la carga delante: es trabajo pesado que asi no se ve
window.__cargaTarea?.(deck.encajarCerca?.(), true);
menuLateral();
// Animaciones CSS en bucle (cometas de las tarjetas, cintas, pulsos de n8n): seguian corriendo con su
// pantalla fuera de la vista. Cada pantalla que no se ve lleva .fuera y el CSS las congela.
{
  const tira = document.querySelector('.tira-unica');
  if (tira && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('fuera', !e.isIntersecting)), { root: getComputedStyle(tira).overflowY === 'visible' ? null : tira, rootMargin: '15% 0px' });
    tira.querySelectorAll('.scr').forEach(s => io.observe(s));
  }
}
// Vigilante: un segundo despues de quitarse la carga mide tres segundos de fotogramas. Si la mediana pasa de
// 50 ms (menos de 20 fps, como en un televisor), activa el modo ligero y avisa (el robot 3D se apaga)
(window.__carga || Promise.resolve()).then(() => setTimeout(() => {
  const html = document.documentElement;
  if (html.classList.contains('ligero') || document.hidden) return;
  const t = [];
  let prev = performance.now();
  const fin = prev + 3000;
  const medir = now => {
    t.push(now - prev);
    prev = now;
    if (now < fin) return requestAnimationFrame(medir);
    if (document.hidden || t.length < 5) return;
    t.sort((a, b) => a - b);
    // por debajo de ~30 fps de mediana (antes 20): un equipo lento ya da tirones a esa velocidad
    if (t[t.length >> 1] > 34) ligero();
  };
  requestAnimationFrame(medir);
}, 1000));
// Y mientras se usa: si en 4 s seguidos con la pagina moviendose mas de un tercio de los fotogramas pasan
// de 60 ms (tirones visibles al bajar), tambien pasa a modo ligero
(window.__carga || Promise.resolve()).then(() => {
  let prev = 0, n = 0, malos = 0, inicio = 0;
  const vigila = now => {
    if (document.documentElement.classList.contains('ligero')) return;
    requestAnimationFrame(vigila);
    if (document.hidden) { prev = 0; return; }
    if (prev) {
      const dt = now - prev;
      if (dt < 1000) { n++; if (dt > 60) malos++; }
      if (!inicio) inicio = now;
      if (now - inicio > 4000) {
        if (n > 20 && malos / n > 0.33) ligero();
        n = malos = 0; inicio = now;
      }
    }
    prev = now;
  };
  setTimeout(() => requestAnimationFrame(vigila), 5000);
});
// robot de la portada: despues de la intro y con el navegador libre, para no frenar la entrada
(window.__carga || Promise.resolve()).then(() => setTimeout(() => {
  const ir = () => import('./arco.js').then(m => m.robotSpline(document.querySelector('#hub')));
  'requestIdleCallback' in window ? requestIdleCallback(ir, { timeout: 3000 }) : ir();
}, document.documentElement.classList.contains('quick') ? 1200 : 5000));
// cada pantalla con su propio fondo calculado (js/fondos.js)
fondos({ reduce });
// titulos con brillo por letra y barrido en cursiva (js/letras.js)
letras({ reduce });
if (location.search.includes('debug')) window.__debug = { bg, deck };

for (const c of cards) c.addEventListener('click', e => deck.goTo(c.dataset.open, { x: e.clientX, y: e.clientY }));

// Orden de carga: primero la seccion por la que se entra (la del enlace, o la primera si se entra por la
// portada), luego sus vecinas hacia fuera. Con la pantalla de carga delante se inician todas y despues se
// encajan todas las pantallas (deck.calentar), como tareas largas de la carga (js/carga.js): en un equipo
// lento iniciar una seccion costaba hasta 0,7 s y encajar una pantalla hasta 0,5 s, y si ocurria al bajar
// trababa el primer recorrido. Si la carga se va antes (su tope o una visita rapida), lo que falte sigue
// una cosa cada vez con el navegador libre. Cada seccion pasa sus imagenes a la cola de carga.
{
  const ids = Object.keys(panels).filter(id => loaders[id]);
  const destino = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  const entrada = Math.max(0, ids.indexOf(destino?.closest?.('.panel')?.id));
  const orden = ids.map((id, i) => [id, Math.abs(i - entrada) + (i < entrada ? 0.5 : 0)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const libre = () => new Promise(r => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 300)));
  const cargando = () => document.documentElement.classList.contains('cargando');
  // todas las tareas se registran ya: si se registraran al empezar cada una, entre una y otra no quedaria
  // ninguna pendiente y la carga se iria a medias
  const tarea = () => { let r = () => {}; if (cargando()) window.__cargaTarea?.(new Promise(x => (r = x)), false, true); return r; };
  const avisos = orden.map(tarea), avisosEncaje = Array.from({ length: deck.porEncajar?.() || 1 }, tarea);
  // la carga sale como tarde a los 4,6 s desde que se abrio la pagina (js/carga.js) y no puede cortar un paso
  // a medias: un paso que no cabe antes de los 4,4 s se deja para despues, y la carga deja de esperar lo que falta
  // Cada paso se estima por lo que tardaron los anteriores y por su peso (medido con la CPU frenada 6 veces:
  // Automatizacion, con el lienzo de n8n, cuesta unos 0,6 s; Video la mitad; Diseno y Web, menos)
  const TOPE = 4400, PESO = { automatizacion: 1, video: 0.6, diseno: 0.3, web: 0.3 };
  let unidad = 0;
  const soltar = () => { avisos.forEach(r => r()); avisosEncaje.forEach(r => r()); };
  // los modulos de todas las secciones se piden ya, a la vez (index.html ademas los precarga): pedirlos
  // uno detras de otro, cada uno al terminar de iniciarse el anterior, dejaba la carga esperando a la red
  for (const id of orden) loaders[id]().catch(() => {});
  (async () => {
    for (let k = 0; k < orden.length; k++) {
      const id = orden[k];
      const peso = PESO[id] || 1;
      if (cargando() && performance.now() + unidad * peso > TOPE) { soltar(); await window.__carga; }
      // ya sin carga: en ratos libres, sin pisar la entrada de la portada
      if (!cargando()) await libre();
      const t = performance.now();
      await ensure(id).then(() => perezosas(panels[id]));
      unidad = Math.max(unidad, (performance.now() - t) / peso);
      avisos[k]();
    }
    // con la carga ya ida, el encaje previo de js/deck.js (en tiempo muerto) se ocupa de las pantallas.
    // Una tarea por pantalla; las que ya estaban encajadas (deck.encajarCerca) se dan por hechas al final
    let i = 0;
    if (cargando()) await deck.calentar(() => avisosEncaje[i++]?.(), TOPE);
    avisosEncaje.forEach(r => r());
  })();
  perezosas();
}

/* ---------- Tarjetas vivas ----------
   Idea tomada de la tarjeta 3D de 21st (be-ui-tilt-card), pero sin esperar al raton: cada tarjeta
   flota sola en 3D con su propio ritmo (curva de Lissajous), un muelle (rigidez 200, amortiguacion
   15, masa 0.3) suaviza todo, el brillo acompana la inclinacion y el dibujo y el icono se desplazan
   un poco mas que la tarjeta para dar profundidad. Con el raton encima la tarjeta mira al cursor.
   Solo cambia transform y translate (sin repintar) y se para cuando la portada no se ve. */
{
  const AX = 7, AY = 9, MAX = 12, K = 200, C = 15, M = 0.3;
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const grid = $('.orbit');
  const st = cards.map((c, i) => {
    // capa del cometa del borde y tapa que deja ver solo un filo de 2 px
    c.insertAdjacentHTML('afterbegin', '<span class="hc-beam" aria-hidden="true"></span><span class="hc-cover" aria-hidden="true"></span><span class="hc-beam hc-halo" aria-hidden="true"></span><span class="hc-flash" aria-hidden="true"></span>');
    return { c, g: c.querySelector('.hc-glare'), haz: c.querySelector('.hc-beam:not(.hc-halo)'), golpe: c.querySelector('.hc-flash'), prof: [...c.querySelectorAll('.hc-icon, .hc-anim')], rx: 0, ry: 0, vx: 0, vy: 0, cur: null, f: i * 1.7, hit: 0, z0: null };
  });
  if (fino) for (const s of st) {
    s.c.addEventListener('pointermove', e => {
      const b = s.c.getBoundingClientRect();
      s.cur = [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height];
    });
    s.c.addEventListener('pointerleave', () => (s.cur = null));
  }
  const mide = new ResizeObserver(es => es.forEach(e => { const s = st.find(x => x.c === e.target); if (s) { s.w = e.target.offsetWidth; s.h = e.target.offsetHeight; } }));
  for (const s of st) { s.w = s.c.offsetWidth; s.h = s.c.offsetHeight; mide.observe(s.c); }
  let raf = 0, last = 0, visible = true;
  // Embestida: tras la entrada, una tarjeta cada 2,6 s se lanza hacia el espectador (translateZ
  // 110 px en 180 ms), aguanta 300 ms de frente con un golpe de luz y vuelve en 900 ms. Se salta
  // la que tiene el raton encima. Solo transform y opacidad.
  const LUNGE_AT = 7000, LUNGE_EVERY = 2600, UP = 180, HOLD = 300, BACK = 900, LUNGE_Z = 110;
  // cuenta desde ahora (portada() arranca justo despues) y tras el vuelo de entrada, mas corto con .quick
  let lungeI = -1, lungeT = 0, nextLunge = Infinity;
  // la entrada arranca cuando se va la carga (js/carga.js), con 300 ms de margen o ninguno con .quick
  (window.__carga || Promise.resolve()).then(() => (nextLunge = performance.now() + (document.documentElement.classList.contains('quick') ? LUNGE_AT - 2300 : LUNGE_AT - 2000) + 600));
  const lunge = (s, e) => {
    // e: 0 quieta, 1 en lo mas cerca
    s.hit = e;
    s.c._tz = (LUNGE_Z * e).toFixed(1);
    // el golpe de luz va en la opacidad del cometa y del destello, escrita en cada uno: como variable heredada
    // (--hit) recalculaba todo el contenido de la tarjeta en cada fotograma de la embestida. En reposo
    // (e = 0) se quita y manda el CSS, que da lo mismo (0,75 y 0)
    const h = e.toFixed(3);
    if (s.haz) s.haz.style.opacity = e > 0 ? String(0.75 + h * 0.25) : '';
    if (s.golpe) s.golpe.style.opacity = e > 0 ? h : '';
    transformar(s.c);
  };
  const envelope = u => {
    if (u < UP) { const k = u / UP; return 1 - (1 - k) ** 3; }
    if (u < UP + HOLD) return 1;
    const k = Math.min(1, (u - UP - HOLD) / BACK);
    return 1 - k * k * (3 - 2 * k);
  };
  const step = now => {
    // en pantallas tactiles no hay cursor que seguir: 30 imagenes por segundo bastan para el vaiven
    if (!fino && now - last < 32) { raf = requestAnimationFrame(step); return; }
    let dt = Math.min(0.05, (now - last) / 1000);
    last = now;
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
      } else nextLunge = now + 600;
    }
    if (lungeI >= 0) {
      const s = st[lungeI];
      const u = now - lungeT;
      lunge(s, envelope(u));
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
      c._rx = s.rx.toFixed(2);
      c._ry = s.ry.toFixed(2);
      transformar(c);
      // profundidad: el contenido se adelanta hacia donde se inclina la tarjeta. Se escribe en el icono y
      // el dibujo, no como variable heredada en la tarjeta (eso recalculaba todo su contenido por imagen)
      const pr = `${(s.ry * 0.45).toFixed(1)}px ${(-s.rx * 0.45).toFixed(1)}px`;
      if (pr !== s.pr) { s.pr = pr; for (const e of s.prof) e.style.translate = pr; }
      // sin cursor el brillo queda quieto: moverlo repintaba la tarjeta en cada imagen
      if (!fino) continue;
      // brillo: en el cursor, o del lado que la inclinacion levanta hacia la luz
      if (!s.cur) { px = 0.5 + (s.ry / MAX) * 0.9; py = 0.5 - (s.rx / MAX) * 0.9; }
      // tamano cacheado (ResizeObserver): leer offsetWidth tras escribir estilos forzaba un recalculo por fotograma
      s.g?.style.setProperty('--gx', `${(px * s.w).toFixed(1)}px`);
      s.g?.style.setProperty('--gy', `${(py * s.h).toFixed(1)}px`);
    }
    raf = requestAnimationFrame(step);
  };
  const sync = () => {
    // en modo ligero las tarjetas se quedan quietas: el vaiven es adorno y cuesta un recalculo por imagen
    const on = visible && !document.hidden && !reduce.matches && !document.documentElement.classList.contains('ligero');
    grid?.classList.toggle('quieta', !on);
    if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    // al pararse, la tarjeta que embestia vuelve a su sitio y a su capa
    if (!on && lungeI >= 0) { const s = st[lungeI]; lunge(s, 0); s.c.style.zIndex = s.z0 ?? ''; lungeI = -1; nextLunge = performance.now() + 1200; }
    if (reduce.matches) for (const s of st) { s.c._rx = s.c._ry = 0; transformar(s.c); }
  };
  const hero = $('.hero');
  if (hero) new IntersectionObserver(([e]) => { visible = e.intersectionRatio > 0; sync(); }, { threshold: [0, 0.01] }).observe(hero);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', sync);
  addEventListener('ligero', sync);
  sync();
}

// dibujos de las tarjetas en canvas (js/dibujos.js), uno por area
dibujos({ cards, reduce });

portada({ reduce });
