import { alAcabarResize } from './quieto.js';
// Portada: entrada animada, orbita de las cuatro tarjetas alrededor del retrato, paralaje y botones con iman.
// Composicion y tiempos sacados del segundo cerebro (notas de AyzZ The Designer).
import { encolar, esperaMedia } from './cerca.js';
import { transformar } from './tarjeta.js';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// La entrada espera a que se vaya la pantalla de carga (js/carga.js): asi el retrato ya esta descargado
export function portada(o) {
  (window.__carga || Promise.resolve()).then(() => portadaYa(o));
}

function portadaYa({ reduce }) {
  const root = document.documentElement;
  const hero = $('.hero');
  if (!hero) return;
  const T = root.classList.contains('quick') ? 0 : 300;

  // Letras del nombre, cada una dentro de su mascara
  const hn = $('.hn');
  hn.innerHTML = [...hn.textContent].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');

  // Retrato: el video se reproduce en cada visita, una sola vez (sin bucle), y se queda quieto en su
  // ultimo fotograma; al volver a la portada no se reinicia. Con movimiento reducido o en Safari (no
  // reproduce WebM con transparencia) queda la imagen fija.
  const me = $('.hero-me');
  let video = $('.hero-video');
  const ua = navigator.userAgent;
  const safari = /safari/i.test(ua) && !/chrome|chromium|android|crios|fxios|edg/i.test(ua);
  if (video) video.loop = false;
  if (video && (matchMedia('(prefers-reduced-motion: reduce)').matches || safari || video.dataset.lento || !video.canPlayType('video/webm; codecs="vp9"'))) {
    const img = new Image();
    img.src = video.getAttribute('poster');
    img.alt = '';
    img.decoding = 'async';
    video.replaceWith(img);
    video = null;
  } else if (video) {
    // se descarga ya, pero arranca cuando se levanta la carga: asi no se pierde el principio del gesto
    // (sin load(): reiniciaba la seleccion de recurso y el video se descargaba dos veces enteras)
    if (video.dataset.diferir) { const v = video; encolar(v, () => { v.preload = 'auto'; return esperaMedia(v); }); }
    else video.preload = 'auto';
    // el video ya trae el desvanecido de abajo en su transparencia: la mascara CSS solo hace falta para
    // el cartel; mantenerla sobre el video en movimiento la recalculaba en cada fotograma
    video.addEventListener('play', () => { video.dataset.vez = 'reproduciendo'; video.classList.add('suena'); }, { once: true });
    // al terminar se queda en el ultimo fotograma: nada vuelve a llamar a play()
    video.addEventListener('ended', () => {
      video.dataset.vez = 'hecho';
      video.pause();
    });
  }

  requestAnimationFrame(() => root.classList.add('go'));
  // La entrada se ve una vez. Al irse de la portada el deck la aparca y, al volver, las animaciones CSS
  // arrancaban de nuevo (el retrato volvia a deslizarse del centro a la derecha): se apagan al terminar.
  setTimeout(() => root.classList.add('entrada-hecha'), T + 4300);

  // Curva de la casa (0.49, -0.01, 0.09, 1) resuelta por biseccion
  const bez = (x1, y1, x2, y2) => t => {
    const cx = s => 3 * x1 * s * (1 - s) ** 2 + 3 * x2 * s * s * (1 - s) + s ** 3;
    let lo = 0, hi = 1;
    for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; cx(m) < t ? (lo = m) : (hi = m); }
    const s = (lo + hi) / 2;
    return 3 * y1 * s * (1 - s) ** 2 + 3 * y2 * s * s * (1 - s) + s ** 3;
  };

  // Retrato: velocidad normal durante la entrada; ya colocado, baja a camara lenta
  // (el video va a 24 fps durante la entrada, que es lo que el procesador decodifica mientras vuelan
  // las tarjetas, y a 48 fps desde el segundo 3,8: el tramo lento sigue fluido a 0,45x)
  const t0 = performance.now();
  const SLOW_AT = T + 4000;
  const hv = video;
  // solo si la portada esta en pantalla (con un enlace a una seccion se entra directo alli)
  if (hv) setTimeout(() => (root.dataset.area || 'inicio') === 'inicio' && hv.play().catch(() => {}), T);
  if (hv && !reduce.matches) {
    setTimeout(() => {
      const r0 = performance.now();
      const ramp = now => {
        const k = Math.min(1, (now - r0) / 1600);
        hv.playbackRate = 1 - 0.55 * (1 - (1 - k) ** 3);
        if (k < 1) requestAnimationFrame(ramp);
      };
      requestAnimationFrame(ramp);
    }, SLOW_AT);
  } else if (hv) hv.playbackRate = 0.45;

  // Tarjetas en dos tiempos.
  // 1. Orbita: entran rapidas y desenfocadas (CSS) girando deprisa alrededor del retrato centrado.
  // 2. Cuando el retrato se desliza a la derecha, la orbita vuelve a acelerar (mas que al entrar) y
  //    las tarjetas se sueltan una a una: cada una sale desde su punto de la orbita, que sigue
  //    girando, y frena hasta su sitio en una rejilla escalonada de 2 por 2. Quietas, el bucle para.
  const items = $$('.orbit .hub-card');
  const shades = items.map(c => c.appendChild(Object.assign(document.createElement('i'), { className: 'hc-shade' })));
  const zs = items.map(() => '');
  const APPEAR = T + 900;
  const SPLIT = T + 2400; // el retrato empieza a deslizarse
  const SPIN_UP = 260; // lo que tarda la orbita en volver a acelerar
  const SPIN2 = 72; // velocidad extra (la entrada usa 34): una vuelta en unos 0,8 s
  const FIRST = SPLIT + 380, GAP = 240, FLY = 820; // salida de la primera, separacion y vuelo
  const flyEase = bez(0.16, 1, 0.3, 1); // sale rapida y frena mucho al final
  let W = 0, H = 0, cw = 0, ch = 0;
  let meBox = null, slots = null;
  const introEnd = t0 + T + 4300;
  const nameEl = $('.hn'), footEl = $('.hero-foot');
  // La portada se escala entera con zoom (--kh): los rectangulos en pantalla vienen escalados y
  // translate trabaja sin escalar, asi que todo lo que sale de getBoundingClientRect se divide por Z
  const zoomOf = () => hero.currentCSSZoom || parseFloat(getComputedStyle(hero).zoom) || 1;
  let Z = 1;
  const mobQ = matchMedia('(max-width: 760px) and (orientation: portrait), (max-aspect-ratio: 4/5)');
  const measure = () => {
    meBox = null;
    Z = zoomOf();
    W = hero.clientWidth;
    H = hero.clientHeight;
    cw = items[0].offsetWidth;
    ch = Math.max(...items.map(c => c.offsetHeight));
    slots = null;
  };
  // rejilla final, calculada con el sitio donde acaba el retrato (derecha, 94 % del alto)
  const layout = () => {
    const fw = H * 0.94 * (720 / 1280);
    const fx = W - W * 0.02 - fw;
    const xMax = fx + fw * 0.04 - 24;
    const xMin = parseFloat(getComputedStyle(hero).getPropertyValue('--gutter')) || 48;
    const hr = hero.getBoundingClientRect();
    // borde derecho real del texto (el contenedor puede ser mas ancho que lo que se ve)
    const right = el => (Math.max(...[...el.children].map(c => c.getBoundingClientRect().right), 0) - hr.left) / Z;
    const nb = (nameEl.getBoundingClientRect().bottom - hr.top) / Z;
    const ft = (footEl.getBoundingClientRect().top - hr.top) / Z;
    const G = 16, DY = 44;
    const sx = Math.min(1, (xMax - xMin) / (2 * cw + G));
    // el nombre y el pie solo limitan la rejilla si quedan encima o debajo de ella;
    // en ventanas bajas la rejilla se aparta a la derecha y usa casi todo el alto
    const left0 = xMax - (2 * cw * sx + G);
    const yMin = left0 < right(nameEl) + 24 ? nb + 32 : 96;
    const yMax = left0 < right(footEl) + 24 ? ft - 32 : H - 40;
    const sc = Math.min(sx, (yMax - yMin) / (2 * ch + G + DY));
    const w = cw * sc, h = ch * sc;
    const left = xMax - (2 * w + G);
    const top = yMin + Math.max(0, (yMax - yMin - (2 * h + G + DY)) / 2);
    return items.map((c, i) => {
      const col = i % 2, row = i >> 1;
      const x = left + col * (w + G), y = top + row * (h + G) + col * DY;
      // translate mueve la caja sin escalar; scale encoge desde el centro
      return { x: x - (cw - w) / 2, y: y - (ch - h) / 2, s: sc };
    });
  };
  measure();
  alAcabarResize(measure);
  const LAP = 56000;
  let ang = 0, speed = 1, target = 1, last = performance.now(), visible = true, tilt = 0, tiltT = 0;
  let flat = false, done = false;
  const put = (i, x, y, s, shade, z) => {
    const c = items[i];
    c.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    // la inclinacion y el avance los pone main.js (js/tarjeta.js compone el transform entero)
    c._pre = `scale(${s.toFixed(3)}) perspective(1000px) `;
    transformar(c);
    shades[i].style.opacity = shade.toFixed(3);
    if (z !== zs[i]) c.style.zIndex = zs[i] = z;
  };
  // el retrato se mide una sola vez por fotograma y antes de escribir estilos: medirlo por tarjeta,
  // entre escrituras, obligaba a recalcular el diseno cuatro veces por fotograma y el vuelo daba tirones
  const medirMe = now => {
    if (meBox && now >= introEnd) return;
    const mr = me?.getBoundingClientRect();
    const hr = hero.getBoundingClientRect();
    meBox = mr && { x: (mr.left - hr.left) / Z, y: (mr.top - hr.top) / Z, w: mr.width / Z, h: mr.height / Z };
  };
  const orbitAt = i => {
    const r = meBox;
    const ok = r && r.w > 0;
    const rx = Math.min(W * 0.24, 360);
    const ry = H * 0.09;
    const pcx = ok ? r.x + r.w / 2 : W * 0.68;
    const cx = Math.max(24 + cw / 2 + rx, Math.min(pcx, W - 24 - cw / 2 - rx));
    const cy = ok ? r.y + r.h * 0.62 : H * 0.6;
    const th = ang + i * (Math.PI / 2) + Math.PI / 4;
    const d = Math.sin(th);
    const k = (d + 1) / 2;
    return { x: cx + rx * Math.cos(th) - cw / 2, y: cy + (ry + tilt) * d - ch / 2, s: 0.72 + 0.28 * k, sh: (1 - k) * 0.55, z: d > -0.05 ? '4' : '1' };
  };
  const place = now => {
    // En movil las tarjetas van en rejilla (CSS): se limpia la orbita una vez
    if (mobQ.matches) {
      if (!flat) items.forEach((c, i) => { c.style.translate = ''; c.style.zIndex = zs[i] = ''; c._pre = null; transformar(c); shades[i].style.opacity = 0; });
      flat = true;
      done = true;
      return;
    }
    flat = false;
    const t = now - t0;
    if (!slots) slots = layout();
    medirMe(now);
    items.forEach((c, i) => {
      const g = slots[i];
      if (reduce.matches) return put(i, g.x, g.y, g.s, 0, '4');
      const t1 = t - FIRST - i * GAP;
      const o = orbitAt(i);
      if (t1 <= 0) return put(i, o.x, o.y, o.s, o.sh, o.z);
      // vuelo: mezcla entre su punto de la orbita (que sigue girando) y su sitio; asi sale con la
      // velocidad que llevaba y la curva la frena al llegar
      const k = flyEase(Math.min(1, t1 / FLY));
      put(i, o.x + (g.x - o.x) * k, o.y + (g.y - o.y) * k, o.s + (g.s - o.s) * k, o.sh * (1 - k), k < 1 ? '6' : '5');
      // capas: orbita detras 1, orbita delante 4, ya colocada 5, en vuelo 6 (lo que aterriza nunca queda bajo la orbita)
    });
    done = reduce.matches || t > FIRST + 3 * GAP + FLY;
  };
  const frame = now => {
    const dt = Math.min(64, now - last);
    last = now;
    speed += (target - speed) * 0.06;
    tilt += (tiltT - tilt) * 0.06;
    // giro rapido al aparecer que se frena solo
    const ta = now - t0 - APPEAR;
    const boost = ta > 0 ? 34 * Math.exp(-ta / 420) : 34;
    // segundo acelerón al cambiar de composicion, con arranque suave
    const ts = Math.min(1, Math.max(0, (now - t0 - SPLIT) / SPIN_UP));
    const boost2 = SPIN2 * ts * ts * (3 - 2 * ts);
    if (!reduce.matches) ang += (dt / LAP) * Math.PI * 2 * (speed + boost + boost2);
    place(now);
    if (visible && !done) requestAnimationFrame(frame);
  };
  place(performance.now());
  requestAnimationFrame(frame);
  // al cambiar el tamano de la ventana la rejilla se recoloca
  alAcabarResize(() => {
    if (!done) return;
    if (mobQ.matches) { place(performance.now()); return; }
    place(performance.now());
  });
  // con la fuente de reserva el nombre es mas ancho y la rejilla se encogeria para no taparlo:
  // al cargar las fuentes se vuelve a medir y, si ya estaba quieta, se recoloca
  document.fonts?.ready.then(() => {
    measure();
    if (done) place(performance.now());
  });
  new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.intersectionRatio > 0;
    if (!visible || was) return;
    if (hv?.dataset.diferir && !hv.dataset.vez && !hv.ended) hv.play().catch(() => {});
    // al cargar en otra pantalla la portada estaba oculta y se midio con 0 x 0: se mide de nuevo al verla
    measure();
    if (done) return place(performance.now());
    last = performance.now();
    requestAnimationFrame(frame);
  }, { threshold: [0, 0.01] }).observe(hero);
  for (const c of items) {
    c.addEventListener('pointerenter', () => (target = 0));
    c.addEventListener('pointerleave', () => (target = 1));
    c.addEventListener('focus', () => (target = 0));
    c.addEventListener('blur', () => (target = 1));
  }

  // Paralaje con el raton y botones con iman
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce.matches) {
    // en modo ligero (televisores, equipos justos) sin paralaje ni botones con iman: son adornos
    const ligero = () => document.documentElement.classList.contains('ligero');
    hero.addEventListener('pointermove', e => {
      if (ligero()) return;
      const nx = e.clientX / innerWidth - 0.5;
      const ny = e.clientY / innerHeight - 0.5;
      hn.style.setProperty('--px', `${(-nx * 28).toFixed(1)}px`);
      tiltT = ny * 40;
    });
    for (const b of $$('.magnet')) {
      b.addEventListener('pointermove', e => {
        if (ligero()) return;
        const r = b.getBoundingClientRect();
        b.style.setProperty('--mx2', `${((e.clientX - r.left - r.width / 2) * 0.3).toFixed(1)}px`);
        b.style.setProperty('--my2', `${((e.clientY - r.top - r.height / 2) * 0.4).toFixed(1)}px`);
      });
      b.addEventListener('pointerleave', () => {
        b.style.setProperty('--mx2', '0px');
        b.style.setProperty('--my2', '0px');
      });
    }
  }
}
