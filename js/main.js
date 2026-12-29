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
  let raf = 0, last = 0, visible = false, started = false;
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
    if (now - last < (fino ? 15 : 32)) { raf = requestAnimationFrame(step); return; }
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
      const rx = s.rx.toFixed(2), ry = s.ry.toFixed(2);
      if (rx !== c._rx || ry !== c._ry) {
        c._rx = rx;
        c._ry = ry;
        transformar(c);
      }
      // profundidad: el contenido se adelanta hacia donde se inclina la tarjeta. Se escribe en el icono y
      // el dibujo, no como variable heredada en la tarjeta (eso recalculaba todo su contenido por imagen)
      const pr = `${(s.ry * 0.45).toFixed(1)}px ${(-s.rx * 0.45).toFixed(1)}px`;
      if (pr !== s.pr) { s.pr = pr; for (const e of s.prof) e.style.translate = pr; }
      // sin cursor el brillo queda quieto: moverlo repintaba la tarjeta en cada imagen
      if (!fino || (!s.cur && !s.glareActive)) continue;
      // El brillo solo repinta durante la interacción y vuelve al centro al salir.
      if (!s.cur) {
        s.glareActive = false;
        px = py = .5;
      } else s.glareActive = true;
      // tamano cacheado (ResizeObserver): leer offsetWidth tras escribir estilos forzaba un recalculo por fotograma
      const gx = (px * s.w).toFixed(1), gy = (py * s.h).toFixed(1);
      if (s.gx !== gx) s.g?.style.setProperty('--gx', (s.gx = gx) + 'px');
      if (s.gy !== gy) s.g?.style.setProperty('--gy', (s.gy = gy) + 'px');
    }
    raf = requestAnimationFrame(step);
  };
  const sync = () => {
    const on = started && visible && !document.hidden && !reduce.matches;
    grid?.classList.toggle('quieta', !on);
    if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    // al pararse, la tarjeta que embestia vuelve a su sitio y a su capa
    if (!on && lungeI >= 0) { const s = st[lungeI]; lunge(s, 0); s.c.style.zIndex = s.z0 ?? ''; lungeI = -1; nextLunge = performance.now() + 1200; }
    if (reduce.matches) for (const s of st) { s.c._rx = s.c._ry = 0; transformar(s.c); }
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
