import { alAcabarResize } from './quieto.js';
// La web como sucesion de pantallas. Cada pantalla ocupa el viewport; la rueda, el gesto
// o el teclado pasan a la siguiente. La pantalla nueva se revela con una mascara hecha de
// un circulo principal y circulos a su alrededor, medio metidos en el, que crecen
// escalonados como una ola y con el borde difuminado, hasta cubrir la pantalla. Dentro,
// cada pieza entra por separado; las de la pantalla anterior salen escalonadas. Todo se
// anima con posicion y opacidad, sin filtros, para que vaya fluido sin tarjeta grafica.
// Si un bloque no cabe, se reduce hasta un minimo y, si aun asi no cabe, se desplaza por
// dentro antes de pasar de pantalla.

const E_IN = 'cubic-bezier(0.49, -0.01, 0.09, 1)';
const E_OUT = 'cubic-bezier(0.55, 0, 0.75, 0.2)';

// curva Bezier de Smart Animate resuelta en JS, para la mascara
function bezier(x1, y1, x2, y2) {
  const f = (t, a, b) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return x => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 18; i++) {
      t = (lo + hi) / 2;
      if (f(t, x1, x2) < x) lo = t; else hi = t;
    }
    return f(t, y1, y2);
  };
}
const easeReveal = bezier(0.49, -0.01, 0.09, 1);

export function deck({ bg, reduce, ensure }) {
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const foot = document.querySelector('.foot');
  const screens = [hero];
  const area = [null];
  for (const p of document.querySelectorAll('.panel')) {
    for (const b of p.querySelectorAll(':scope > *')) {
      screens.push(b);
      area.push(p.id);
    }
  }
  screens.push(foot);
  area.push('contacto');

  for (const s of screens) {
    s.classList.add('scr');
    // velo de color de la seccion: se ve mientras la mascara revela la pantalla
    const veil = document.createElement('i');
    veil.className = 'scr-veil';
    veil.setAttribute('aria-hidden', 'true');
    s.prepend(veil);
    if (s === hero) continue;
    const w = document.createElement('div');
    w.className = 'scr-in';
    while (s.childNodes.length > 1) w.appendChild(s.childNodes[1]);
    s.appendChild(w);
  }
  root.classList.add('deck');

  // Tiras: cada seccion es una tira, sus pantallas seguidas se recorren con scroll normal dentro de un
  // mismo contenedor. Cada una sigue siendo una pantalla: ocupa el alto de la ventana, se encaja con
  // fit() y se activa (is-on) cuando ocupa el centro de la vista. Entre secciones (y desde la portada
  // o hacia el contacto) se pasa con la transicion de siempre. data-tira="no" en un .panel lo deja
  // como pantallas sueltas.
  // Desde el 30-11-2026 toda la web es una sola tira: portada, secciones y contacto se recorren con
  // scroll continuo, sin pausa entre secciones. main y los paneles son display: contents en el deck,
  // asi que basta con meter main y el pie en la tira; cada pantalla sigue en su panel.
  // <html data-tira="secciones"> vuelve a una tira por seccion con la mascara entre ellas.
  const tiraDe = new Map();
  const tiras = [];
  const unica = root.dataset.tira !== 'secciones';
  if (unica) {
    const t = document.createElement('div');
    t.className = 'tira tira-unica';
    t.dataset.area = 'todo';
    const main = document.querySelector('main');
    main.before(t);
    t.append(main);
    if (!main.contains(foot)) t.append(foot);
    t.miembros = screens;
    for (const s of screens) tiraDe.set(s, t);
    tiras.push(t);
  } else for (const p of document.querySelectorAll('.panel')) {
    if (p.dataset.tira === 'no') continue;
    const ms = screens.filter(s => s.parentNode === p);
    if (ms.length < 2) continue;
    const t = document.createElement('div');
    t.className = 'tira';
    t.dataset.area = p.id;
    ms[0].before(t);
    for (const m of ms) { t.append(m); tiraDe.set(m, t); }
    t.miembros = ms;
    tiras.push(t);
  }
  const enTira = s => tiraDe.has(s);
  const caja = s => tiraDe.get(s) || s;

  const n = screens.length;
  // el acento de cada seccion no cambia: se lee una vez. Leerlo al cruzar de seccion obligaba a recalcular
  // los estilos de toda la tira a mitad del desplazamiento (hasta 0,4 s de tiron)
  const colores = new Map();
  const color = id => {
    if (!id) return '#8ca0ff';
    if (!colores.has(id)) colores.set(id, getComputedStyle(document.getElementById(id)).getPropertyValue('--accent').trim() || '#8ca0ff');
    return colores.get(id);
  };
  // se leen todos al arrancar, con los estilos aun limpios (una sola pasada de estilos en vez de una por seccion)
  for (const id of new Set(area)) color(id);
  // escala de la web (--k) y clave del encaje: solo cambian con la ventana o el zoom del navegador (que
  // dispara resize). Se guardan para no forzar estilos y maqueta en cada cambio de pantalla al desplazar
  let medidas = null;
  addEventListener('resize', () => { medidas = null; });
  const escala = () => {
    if (!medidas) {
      const K = parseFloat(getComputedStyle(root).getPropertyValue('--k')) || 1;
      medidas = { K, clave: `${innerWidth}x${hero.clientHeight}x${K}` };
    }
    return medidas;
  };
  const bar = document.querySelector('.progress');

  /* ---------- encajar cada bloque en la pantalla ---------- */
  // Cada encaje cuesta hasta 17 maquetas de la tira entera (unos 66 ms cada una en este portatil): se
  // recuerda para que ventana se encajo cada pantalla y no se repite salvo que cambie la ventana o el
  // contenido (forzar, desde el ResizeObserver)
  // por pasos (generador): cada paso es una prueba de zoom, es decir, una maqueta. fit() los hace seguidos;
  // el encaje previo en tiempo muerto los reparte y cede el hilo entre uno y otro (js: siguiente)
  function* fitPasos(s, forzar = false) {
    const w = s.querySelector(':scope > .scr-in');
    if (!w) return;
    // se parte de la escala de la web (--k: mayor que 1 en ventanas grandes o con el zoom del navegador
    // por debajo del 100 %) y se reduce si el bloque no cabe a lo alto
    // la portada mide siempre 100svh / --kh: no cambia cuando la barra del movil aparece y desaparece
    const { K, clave } = escala();
    if (!forzar && s.dataset.fit === clave) return;
    s.dataset.fit = clave;
    // el cambio de tamano que provoca el propio encaje no debe volver a lanzarlo
    w._roH = undefined;
    // mientras se mide, la pantalla se aisla (su alto ya es fijo: sin is-alta mide 100svh) para que cada
    // prueba de zoom rehaga solo su maqueta y no la de toda la tira
    // una pantalla lejana (content-visibility: hidden) se deja pintar solo durante la medida
    s.style.contain = 'size layout';
    // data-pegar: la pantalla mide lo que su contenido; se encaja en el 74 % de la ventana (en escritorio)
    // para que la pantalla siguiente asome debajo
    if (s.hasAttribute('data-pegar')) s.style.height = Math.round(innerHeight * (innerWidth > 760 ? 0.74 : 1)) + 'px';
    // data-corto: mide lo que su contenido; se encaja como una pantalla entera
    else if (s.hasAttribute('data-corto')) s.style.height = innerHeight + 'px';
    if (!s.classList.contains('is-near')) s.style.contentVisibility = 'visible';
    try { yield* encaja(s, w, K); } finally {
      s.style.contain = '';
      s.style.height = '';
      // lejos, la pantalla reserva este alto (el que recuerda el navegador puede ser de una maqueta anterior
      // y, en movil, donde las pantallas miden lo que su contenido, la tira saltaba al acercarse)
      // (la reserva es del contenido: el relleno de la pantalla se suma aparte)
      const cs = getComputedStyle(s);
      s.style.containIntrinsicBlockSize = Math.max(0, s.offsetHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth)) + 'px';
      s.style.contentVisibility = '';
    }
  }
  // encaje a medias del encaje previo (abajo): si hace falta ya esa pantalla, se termina el que va por la
  // mitad (empezar otro no haria nada: la pantalla ya lleva su clave)
  let aMedias = null;
  const fit = (s, forzar = false) => {
    if (aMedias?.s === s) { const g = aMedias.g; aMedias = null; while (!g.next().done); if (!forzar) return; }
    const g = fitPasos(s, forzar); while (!g.next().done);
  };
  function* encaja(s, w, K) {
    s.style.paddingInline = '';
    s.classList.remove('is-alta');
    w.style.zoom = K === 1 ? '' : K.toFixed(4);
    const cs = getComputedStyle(s);
    const avail = s.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const h0 = w.getBoundingClientRect().height;
    if (h0 > avail + 1) {
      const min = K * (innerWidth < 761 ? 0.85 : 0.66);
      // algunas medidas dependen del viewport y no escalan con el zoom: se ajusta en varias pasadas
      let z = K;
      for (let k = 0; k < 4; k++) {
        const h = w.getBoundingClientRect().height;
        if (h <= avail + 1) break;
        z = Math.max(min, z * (avail / h) * 0.995);
        w.style.zoom = z.toFixed(3);
        if (z === min) break;
        yield;
      }
      // al encoger puede cambiar la maqueta (una rejilla que gana columnas) y sobrar mucho alto:
      // se busca el mayor zoom entre el hallado y K que siga cabiendo. Solo si sobra de verdad (mas del 6 %):
      // casi siempre el primer ajuste deja el bloque a menos de un 1 % del alto y las cuatro maquetas de la
      // busqueda, que eran la mayor parte de los tirones al desplazar, no cambiaban nada a la vista
      const hz = w.getBoundingClientRect().height;
      const cabe = () => w.getBoundingClientRect().height <= avail + 1;
      if (hz <= avail + 1 && hz < avail * 0.94 && z < K * 0.98) {
        let lo = z, hi = K;
        for (let k = 0; k < 4; k++) {
          const mid = (lo + hi) / 2;
          w.style.zoom = mid.toFixed(3);
          if (cabe()) lo = mid; else hi = mid;
          yield;
        }
        w.style.zoom = lo.toFixed(3);
      }
      // dentro de una tira, la pantalla que ni al minimo cabe crece con su contenido: nada de scroll dentro del scroll
      if (tiraDe.has(s) && w.getBoundingClientRect().height > avail + 1) s.classList.add('is-alta');
      return;
    }
    // Si sobra alto, la composicion crece (hasta 1,3 veces la escala) en vez de quedarse pequena en el centro.
    // Solo en escritorio: en tableta y movil las pantallas ya se reparten a su manera.
    if (innerWidth < 1061 || s === hero || s.matches('.foot, [data-grow="no"]')) return;
    const top = Math.min(K * 1.3, K * (avail / h0));
    if (top < K * 1.03) return;
    // el margen lateral se estrecha al crecer, con la misma regla que el CSS (max(gutter, (100vw - maxw) / 2))
    const gut = Math.min(48, Math.max(16, innerWidth * 0.04));
    const pad = z => Math.round(Math.max(gut * K, (innerWidth - 1360 * z) / 2)) + 'px';
    const ok = z => {
      w.style.zoom = z.toFixed(3);
      s.style.paddingInline = pad(z);
      return w.getBoundingClientRect().height <= avail + 1 && w.scrollWidth <= w.clientWidth + 1 && s.scrollWidth <= s.clientWidth + 1;
    };
    if (ok(top)) return;
    let lo = K, hi = top;
    for (let k = 0; k < 4; k++) {
      const mid = (lo + hi) / 2;
      if (ok(mid)) lo = mid; else hi = mid;
      yield;
    }
    if (lo < K * 1.03 || !ok(lo)) {
      s.style.paddingInline = '';
      w.style.zoom = K === 1 ? '' : K.toFixed(4);
    }
  };

  /* ---------- estado ---------- */
  let cur = 0, busy = false;
  // Con la tira unica solo viven RADIO pantallas por encima y por debajo de la actual: las demas
  // conservan su alto pero no se pintan ni animan (content-visibility: hidden en css/style.css),
  // y sus modulos, videos y bucles quedan quietos. Sin esto las 24 pantallas se recalculaban a la vez.
  const RADIO = 2;
  const vive = i => (unica ? Math.abs(i - cur) <= RADIO : i === cur || (!!tiraDe.get(screens[cur]) && tiraDe.get(screens[i]) === tiraDe.get(screens[cur])));
  const setNear = () => {
    const tOn = tiraDe.get(screens[cur]);
    const nuevas = [];
    screens.forEach((s, i) => {
      const vivo = vive(i);
      if (unica && vivo && !s.classList.contains('is-near')) nuevas.push(s);
      s.classList.toggle('is-near', Math.abs(i - cur) <= 1 || vivo);
      s.classList.toggle('is-on', i === cur);
      s.inert = !vivo;
      s.setAttribute('aria-hidden', String(!vivo));
    });
    for (const t of tiras) {
      t.classList.toggle('is-on', t === tOn);
      t.classList.toggle('is-near', t.miembros.some(m => m.classList.contains('is-near')));
    }
    // la que vuelve a pintarse se encaja de nuevo (con la ventana cambiada mientras dormia)
    nuevas.forEach(s => fit(s));
  };
  const vivas = () => (unica ? screens.filter((s, i) => vive(i)) : enTira(screens[cur]) ? caja(screens[cur]).miembros : [screens[cur]]);
  const encajar = () => vivas().forEach(s => fit(s));
  const label = () => {
    if (bar) bar.style.setProperty('--p', (cur / (n - 1)).toFixed(4));
    root.dataset.area = area[cur] || 'inicio';
  };

  /* ---------- piezas que se animan por separado ---------- */
  const pieces = s => {
    if (s === hero) return [...hero.querySelectorAll('.hero-kicker, .hn, .hero-me, .hero-foot, .hero-hint, .orbit .hub-card')];
    const w = s.querySelector(':scope > .scr-in');
    const out = [];
    for (const c of w.children) {
      if (c.matches('.block-head, .foot-main')) out.push(...c.children);
      else if (s.matches('.block') && c.children.length >= 2 && c.children.length <= 12 && !c.matches('[data-whole]')) out.push(...c.children);
      else out.push(c);
    }
    return out.slice(0, 24);
  };

  const anims = new Set();
  const play = (el, kf, opt) => {
    const a = el.animate(kf, opt);
    anims.add(a);
    // las que se quedan congeladas al final (fill forwards) siguen en la lista hasta que se cancelan:
    // si salieran al terminar, nadie las quitaria y la pantalla se quedaria sin esas piezas
    const keep = opt.fill === 'forwards' || opt.fill === 'both';
    a.finished.then(() => keep || anims.delete(a), () => anims.delete(a));
    return a;
  };

  // Mascara de revelado: circulo principal y circulos alrededor con media circunferencia
  // dentro de el. Cada circulo es un degradado radial con el borde suave; el difuminado
  // crece con el tiempo, asi al final no se lee como formas sino como una ola.
  const reveal = (el, ox, oy, dur) => new Promise(done => {
    // la mascara se dibuja en las coordenadas del elemento: si esta escalado (la portada), se pasa a ellas
    const zm = el.currentCSSZoom || 1;
    ox /= zm;
    oy /= zm;
    const W = innerWidth / zm, H = innerHeight / zm;
    const far = Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy));
    const N = 10;
    // la curva de Smart Animate es casi un salto; para la mascara se suaviza la entrada
    const ease = t => 0.35 * easeReveal(t) + 0.65 * (1 - Math.pow(1 - t, 2.4));
    const sats = Array.from({ length: N }, (_, i) => ({
      a: (i / N) * Math.PI * 2 + (Math.random() - 0.5) * 0.5,
      k: 0.42 + Math.random() * 0.2,
      lag: 0.04 + Math.random() * 0.22,
    }));
    // borde difuminado en pixeles: crece con la ola; el alcance final cubre justo la pantalla
    const feather = t => 40 + 260 * t;
    const reach = far + feather(1) + 10;
    const t0 = performance.now();
    const frame = now => {
      const t = Math.min(1, (now - t0) / dur);
      const fw = feather(t);
      const layers = [];
      const add = (x, y, r) => {
        if (r < 1) return;
        layers.push(`radial-gradient(circle ${r.toFixed(0)}px at ${x.toFixed(0)}px ${y.toFixed(0)}px, #000 ${Math.max(0, r - fw).toFixed(0)}px, transparent ${r.toFixed(0)}px)`);
      };
      add(ox, oy, ease(t) * reach);
      for (const c of sats) {
        // cada circulo de alrededor arranca con su propio retraso: la orilla avanza en ola
        const g = ease(Math.min(1, Math.max(0, (t - c.lag) / (1 - c.lag))));
        const Rc = g * reach * 0.8;
        add(ox + Math.cos(c.a) * Rc, oy + Math.sin(c.a) * Rc, Rc * c.k + fw * 0.5);
      }
      const m = layers.join(',') || 'linear-gradient(transparent, transparent)';
      el.style.webkitMaskImage = m;
      el.style.maskImage = m;
      if (t < 1) requestAnimationFrame(frame);
      else {
        el.style.webkitMaskImage = '';
        el.style.maskImage = '';
        done();
      }
    };
    requestAnimationFrame(frame);
  });

  async function go(i, { x = null, y = null, instant = false } = {}) {
    i = Math.max(0, Math.min(n - 1, i));
    if (i === cur || busy) return;
    // dentro de la tira no hay transicion: se desplaza hasta la pantalla y el scroll la activa
    if (enTira(screens[cur]) && caja(screens[cur]) === caja(screens[i])) {
      const T = caja(screens[i]);
      // un salto largo no recorre (ni pinta) todas las pantallas de en medio: llega de golpe a la
      // vecina del destino y solo la ultima pantalla se desliza
      if (unica && !instant && !reduce.matches && Math.abs(i - cur) > RADIO) {
        const d = i > cur ? 1 : -1;
        T.scrollTop = screens[i - d].offsetTop;
      }
      T.scrollTo({ top: screens[i].offsetTop, behavior: instant || reduce.matches ? 'auto' : 'smooth' });
      return;
    }
    busy = true;
    // un video emergente abierto no se queda encima de la pantalla nueva
    document.querySelectorAll('[popover]').forEach(p => { try { p.hidePopover(); } catch {} });
    const a = screens[cur], b = screens[i], dir = i > cur ? 1 : -1;
    const A = caja(a), B = caja(b);
    const prevArea = area[cur];
    b.classList.add('is-near');
    b.scrollTop = 0;
    if (B !== b) {
      B.classList.add('is-near');
      B.miembros.forEach(s => fit(s));
      B.scrollTop = b.offsetTop;
    } else fit(b);
    if (area[i] && area[i] !== prevArea) ensure(area[i]).then(c => c.show?.());
    if (prevArea && area[i] !== prevArea) ensure(prevArea).then(c => c.hide?.());
    bg?.pulse(dir);
    bg?.tint(color(area[i]));
    // el video del retrato solo se decodifica mientras la portada esta en pantalla; se reanuda si
    // aun no habia terminado (se ve una sola vez: play() sobre un video acabado lo reiniciaria)
    const hv = hero.querySelector('video');
    if (hv && hv.dataset.vez !== 'hecho') i === 0 ? hv.play().catch(() => {}) : setTimeout(() => cur !== 0 && hv.pause(), 1200);

    a.classList.add('is-leaving');
    A.classList.add('is-leaving');
    cur = i;
    setNear();
    label();

    if (instant || reduce.matches) {
      if (!instant) {
        play(b, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'linear' });
        play(a, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'linear', fill: 'forwards' });
        await new Promise(r => setTimeout(r, 270));
      }
    } else {
      const W = innerWidth, H = innerHeight;
      // la ola nace donde se hizo clic; con la rueda, del borde por el que se avanza
      const ox = x ?? W * (0.3 + Math.random() * 0.4);
      const oy = y ?? (dir > 0 ? H * 0.92 : H * 0.08);
      B.style.webkitMaskImage = B.style.maskImage = 'linear-gradient(transparent, transparent)';
      b.classList.add('is-revealing');
      pieces(a).forEach((e, k) =>
        play(e, [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: `translate3d(0, ${-dir * 40}px, 0)` },
        ], { duration: 420, delay: Math.min(k * 24, 200), easing: E_OUT, fill: 'forwards' }),
      );
      pieces(b).forEach((e, k) =>
        play(e, [
          { opacity: 0, transform: `translate3d(0, ${dir * 60}px, 0)` },
          { opacity: 1, transform: 'none' },
        ], { duration: 900, delay: 160 + Math.min(k * 55, 500), easing: E_IN, fill: 'backwards' }),
      );
      await reveal(B, ox, oy, 1050);
      b.classList.remove('is-revealing');
    }
    a.classList.remove('is-leaving');
    A.classList.remove('is-leaving');
    watch();
    // las animaciones de salida se quitan para que la pantalla vuelva entera
    for (const x of [...anims]) if (a.contains(x.effect?.target)) x.cancel();
    setTimeout(() => (busy = false), instant || reduce.matches ? 0 : 120);
  }

  /* ---------- entrada: rueda, gesto y teclado ---------- */
  const scroller = (t, s) => {
    for (let e = t; e && e !== s.parentNode; e = e.parentElement) {
      if (e.nodeType !== 1) continue;
      const oy = getComputedStyle(e).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && e.scrollHeight > e.clientHeight + 2) return e;
      if (e === s) break;
    }
    return null;
  };
  const canScroll = (e, d) => (d > 0 ? e.scrollTop + e.clientHeight < e.scrollHeight - 1 : e.scrollTop > 1);

  let acc = 0, lastWheel = 0, needGap = false;
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const s = screens[cur];
    const sc = scroller(e.target, s);
    if (sc && canScroll(sc, e.deltaY)) return;
    // la tira se desplaza como una pagina; al llegar al borde hace falta una pausa antes de pasar,
    // para que la inercia del trackpad no salte de pantalla
    if (enTira(s) && !busy && canScroll(caja(s), e.deltaY)) { lastWheel = performance.now(); needGap = true; return; }
    e.preventDefault();
    // Sobre una tira horizontal, la rueda vertical la recorre; al llegar al final, pasa
    const hx = e.target.closest?.('.reel-strip, .drib-wall, .yt-grid, .reels');
    if (hx && hx.scrollWidth > hx.clientWidth + 2 && !busy) {
      const room = e.deltaY > 0 ? hx.scrollLeft + hx.clientWidth < hx.scrollWidth - 1 : hx.scrollLeft > 1;
      if (room) {
        // rueda de raton (saltos grandes): media tira por vuelta; trackpad: el delta tal cual
        if (Math.abs(e.deltaY) >= 50) hx.scrollBy({ left: Math.sign(e.deltaY) * hx.clientWidth * 0.55, behavior: reduce.matches ? 'auto' : 'smooth' });
        else hx.scrollLeft += e.deltaY * 1.5;
        lastWheel = performance.now();
        needGap = true;
        return;
      }
    }
    const now = performance.now();
    const gap = now - lastWheel;
    lastWheel = now;
    if (busy) { needGap = true; return; }
    if (needGap) { if (gap < 220) return; needGap = false; }
    if (gap > 220) acc = 0;
    acc += e.deltaY;
    if (Math.abs(acc) > 24) {
      const d = Math.sign(acc);
      acc = 0;
      needGap = true;
      go(cur + d);
    }
  }, { passive: false });

  let t0 = null;
  addEventListener('touchstart', e => {
    const s = screens[cur], sc = scroller(e.target, s) || (enTira(s) ? caja(s) : null);
    t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY, top: !sc || sc.scrollTop <= 1, bottom: !sc || !canScroll(sc, 1) };
  }, { passive: true });
  addEventListener('touchend', e => {
    if (!t0) return;
    const dy = t0.y - e.changedTouches[0].clientY, dx = t0.x - e.changedTouches[0].clientX;
    const st = t0;
    t0 = null;
    if (Math.abs(dy) < 56 || Math.abs(dx) > Math.abs(dy)) return;
    if (dy > 0 && st.bottom) go(cur + 1);
    if (dy < 0 && st.top) go(cur - 1);
  }, { passive: true });

  addEventListener('keydown', e => {
    if (e.target.closest('input, textarea, select, [contenteditable], .code, pre')) return;
    const k = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (e.key === 'Home') return (e.preventDefault(), go(0));
    if (e.key === 'End') return (e.preventDefault(), go(n - 1));
    if (!k) return;
    if (e.key === ' ' && e.target.closest('button, a')) return;
    const sc = scroller(e.target === document.body ? screens[cur] : e.target, screens[cur]) || (enTira(screens[cur]) && canScroll(caja(screens[cur]), k) ? caja(screens[cur]) : null) || (screens[cur].scrollHeight > screens[cur].clientHeight + 2 ? screens[cur] : null);
    e.preventDefault();
    if (sc && canScroll(sc, k)) {
      /* el navegador desplaza el documento, no la pantalla: se desplaza aqui para que el teclado no quede atrapado */
      const paso = e.key.startsWith('Arrow') ? Math.min(80, sc.clientHeight * 0.4) : sc.clientHeight * 0.85;
      return sc.scrollBy({ top: k * paso, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    go(cur + k);
  });

  alAcabarResize(() => encajar());

  // en la tira, la pantalla activa es la que ocupa el centro de la vista
  for (const t of tiras) t.addEventListener('scroll', () => {
    if (busy || caja(screens[cur]) !== t) return;
    const ms = t.miembros;
    const y = t.scrollTop + t.clientHeight * 0.5;
    let k = ms.length - 1;
    while (k > 0 && ms[k].offsetTop > y) k--;
    const i = screens.indexOf(ms[k]);
    if (i === cur) return;
    const prev = cur;
    cur = i;
    setNear();
    label();
    cambioDeZona(i, prev);
  }, { passive: true });

  // con el scroll continuo, lo que antes hacia el salto entre secciones pasa al cruzar de una a otra
  const cambioDeZona = (i, prev) => {
    const dir = i > prev ? 1 : -1;
    // la seccion siguiente se prepara antes de llegar, para que no entre vacia
    for (const j of [i - 1, i + 1]) if (area[j]) ensure(area[j]);
    if (area[i] !== area[prev]) {
      if (area[i]) ensure(area[i]).then(c => c.show?.());
      if (area[prev]) ensure(area[prev]).then(c => c.hide?.());
      bg?.pulse(dir);
      bg?.tint(color(area[i]));
    }
    const hv = hero.querySelector('video');
    if (hv && hv.dataset.vez !== 'hecho') i === 0 ? hv.play().catch(() => {}) : hv.pause();
    watch();
  };

  // Transicion de entrada sin bloquear: las piezas de cada pantalla suben y aparecen justo antes de
  // asomar por primera vez. No se rearma: al volver con el scroll la pantalla sigue como estaba (al
  // rearmarse, sus piezas se apagaban y volvian a entrar).
  if (unica && !reduce.matches) {
    const T = tiras[0];
    const vistas = new WeakSet();
    const io = new IntersectionObserver(es => {
      for (const e of es) {
        const s = e.target;
        if (!e.isIntersecting || vistas.has(s) || s === hero) continue;
        vistas.add(s);
        const dir = e.boundingClientRect.top > 0 ? 1 : -1;
        pieces(s).forEach((el, k) =>
          play(el, [
            { opacity: 0, transform: `translate3d(0, ${dir * 56}px, 0)` },
            { opacity: 1, transform: 'none' },
          ], { duration: 820, delay: Math.min(k * 45, 420), easing: E_IN, fill: 'backwards' }),
        );
      }
    }, { root: T, rootMargin: '12% 0px 12% 0px', threshold: 0 });
    // las que ya se ven al cargar no se animan
    requestAnimationFrame(() => {
      const r = T.getBoundingClientRect();
      for (const s of screens) {
        const b = s.getBoundingClientRect();
        if (b.bottom > r.top - r.height * 0.12 && b.top < r.bottom + r.height * 0.12) vistas.add(s);
        io.observe(s);
      }
    });
  }

  /* ---------- navegacion por zonas ---------- */
  // nombres en ingles de las anclas (la version /en los usa en sus enlaces)
  const ALIAS = { design: 'diseno', automation: 'automatizacion', contact: 'contacto' };
  const indexOf = id => {
    id = ALIAS[id] || id;
    if (!id || id === 'top' || id === 'hub') return 0;
    if (id === 'contacto') return n - 1;
    const el = document.getElementById(id);
    if (!el) return -1;
    const s = el.closest('.scr');
    if (s) return screens.indexOf(s);
    return area.indexOf(id);
  };
  const goTo = (id, opts) => {
    const i = indexOf(id);
    if (i >= 0) go(i, opts);
  };
  addEventListener('hashchange', () => goTo(decodeURIComponent(location.hash.slice(1))));
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.closest('.orbit')) return;
    const id = a.getAttribute('href').slice(1);
    if (indexOf(id) < 0) return;
    e.preventDefault();
    goTo(id);
  });

  // los modulos de seccion cambian de tamano al cargar: se vuelve a encajar la actual
  // solo un cambio real del alto del contenido (3 px o mas) vuelve a encajar: el morph de 1.1 movia el
  // alto un pixel con cada tipografia y relanzaba la busqueda entera dos veces por segundo
  const ro = new ResizeObserver(es => es.forEach(e => {
    const w = e.target, s = w.parentNode;
    const h = Math.round(e.contentRect.height), antes = w._roH;
    w._roH = h;
    if (antes === undefined || Math.abs(h - antes) < 3 || !s.classList.contains('is-near')) return;
    fit(s, true);
  }));
  const watch = () => {
    ro.disconnect();
    for (const s of vivas()) {
      const w = s.querySelector(':scope > .scr-in');
      if (w) ro.observe(w);
    }
  };
  watch();
  // pantalla inicial segun el enlace
  setNear();
  label();
  const start = indexOf(decodeURIComponent(location.hash.slice(1)));
  // la URL no refleja la seccion: un enlace con #seccion lleva a ella y despues se limpia
  if (location.hash) setTimeout(() => history.replaceState(null, '', location.pathname + location.search), 0);
  if (start > 0) {
    busy = false;
    go(start, { instant: true });
  } else {
    bg?.tint(color(null));
    // la primera seccion se prepara ya: con el scroll continuo asoma en cuanto se baja
    if (unica && area[1]) ensure(area[1]);
  }

  // Encaje previo: tras la carga, en tiempo muerto, una pantalla cada vez y empezando por las mas
  // cercanas, para que al llegar a cualquiera ya este encajada.
  // Mientras se desplaza la tira tambien avanza, pero solo con las que estan por llegar (hasta 3 pantallas
  // mas alla de las vivas) y de paso en paso (una maqueta de esa pantalla), cediendo el hilo entre uno y
  // otro: si no, la pantalla llegaba sin encajar y setNear la encajaba entera dentro del evento de scroll
  // (con la CPU de un televisor, de 0,25 a 0,45 s de tiron)
  if (unica) {
    let ultimoScroll = 0, pendiente = 0, activo = false;
    const ocioso = window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 8 }), 200));
    const siguiente = () => {
      pendiente = 0;
      const prisa = performance.now() - ultimoScroll < 600;
      const { clave } = escala();
      const falta = screens.filter((s, i) => s !== hero && s.querySelector(':scope > .scr-in') && s.dataset.fit !== clave && (!prisa || Math.abs(i - cur) <= RADIO + 3))
        .sort((a, b) => Math.abs(screens.indexOf(a) - cur) - Math.abs(screens.indexOf(b) - cur));
      if (!falta.length) { if (prisa) pendiente = setTimeout(programar, 600); return; }
      // a pasos de menos de 8 ms cediendo el hilo (desplazando, de uno en uno): una pantalla entera de una
      // vez bloqueaba hasta 0,4 s
      const s = falta[0], g = fitPasos(s);
      aMedias = { s, g };
      pendiente = 1;
      const paso = () => {
        // fit() la termino por su cuenta (setNear)
        if (aMedias?.g !== g) { pendiente = 0; programar(); return; }
        const t = performance.now(), prisa = t - ultimoScroll < 600;
        let r;
        do r = g.next(); while (!r.done && !prisa && performance.now() - t < 8);
        if (r.done) { aMedias = null; pendiente = 0; programar(); } else setTimeout(paso, 0);
      };
      paso();
    };
    const programar = () => {
      if (!activo || pendiente) return;
      pendiente = performance.now() - ultimoScroll < 600 ? setTimeout(siguiente, 0) : ocioso(siguiente, { timeout: 3000 });
    };
    tiras[0].addEventListener('scroll', () => { ultimoScroll = performance.now(); programar(); }, { passive: true });
    // sin desplazar, empieza cuando termina la entrada de la portada (el cargador se va y las tarjetas vuelan
    // unos 5 s): cada encaje bloquea el hilo decenas de milisegundos y, si coincidia con el vuelo, lo trababa.
    // Si se desplaza antes, empieza ya: la portada se esta yendo y lo que llega son las pantallas
    (window.__carga || Promise.resolve()).then(() => {
      setTimeout(() => { activo = true; programar(); }, document.documentElement.classList.contains('quick') ? 1500 : 5600);
      tiras[0].addEventListener('scroll', () => { if (!activo) { activo = true; programar(); } }, { passive: true, once: true });
    });
    alAcabarResize(() => setTimeout(programar, 800));
  }

  // Encaje de las pantallas mas cercanas a la actual (hasta RADIO + 2 a cada lado), de una en una cediendo
  // el hilo entre medias. La carga lo espera como extra: lo pesado se hace mientras ella se ve.
  // Con radio Infinity (calentar) son todas: la carga lo espera como tareas largas (js/main.js), y tras
  // avisa de cada pantalla encajada para que la barra avance. Sin esto, la pantalla que llegaba sin encajar se encajaba en el propio evento de
  // scroll (setNear) y, con la CPU de un televisor, bloqueaba hasta medio segundo en mitad del recorrido.
  const encajarCerca = async (radio = RADIO + 2, tras, hasta = Infinity) => {
    const { clave } = escala();
    // con enlace a una seccion, el desplazamiento hasta ella aun no ha movido cur: se parte del destino
    const c = start > 0 ? start : cur;
    const lista = screens.filter((s, i) => s !== hero && Math.abs(i - c) <= radio && s.querySelector(':scope > .scr-in') && s.dataset.fit !== clave)
      .sort((a, b) => Math.abs(screens.indexOf(a) - c) - Math.abs(screens.indexOf(b) - c));
    // con tope (la carga se va como tarde a los 4,6 s) no empieza una pantalla que no le de tiempo a encajar, estimada por
    // la que mas ha tardado (la primera, 0,2 s: con la CPU de un televisor una pantalla cuesta de 0,1 a 0,2);
    // lo que falte lo hace el encaje previo de arriba, en ratos libres
    let dur = 200;
    for (const s of lista) {
      if (hasta < Infinity && (performance.now() + dur > hasta || !document.documentElement.classList.contains('cargando'))) break;
      const t = performance.now();
      fit(s);
      dur = Math.max(dur, performance.now() - t);
      await new Promise(r => setTimeout(r, 0)); tras?.();
    }
  };
  return {
    go,
    goTo,
    encajarCerca: () => encajarCerca(),
    calentar: (tras, hasta) => encajarCerca(Infinity, tras, hasta),
    porEncajar: () => screens.filter(s => s !== hero && s.querySelector(':scope > .scr-in')).length,
    index: () => cur,
    fitAll: () => encajar(),
  };
}
