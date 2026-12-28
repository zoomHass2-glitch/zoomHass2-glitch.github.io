import { reduce } from './quieto.js';
/* Menu lateral (solo escritorio con raton): se despliega al acercar el puntero al borde izquierdo y se
   recoge al salir de el. Es una galeria vertical sin fin, como la de identidades (js/arco.js) pero de pie:
   cada panel es la portada de una seccion y la tira se curva hacia la izquierda, como el canto de una rueda
   cuyo eje queda fuera de la ventana: el panel del centro va delante y los de arriba y abajo se retiran,
   giran y se apagan. Avanza sola despacio (tambien con el raton encima), se mueve con la rueda y arrastrando
   (con inercia), y al abrirse deja en el centro la seccion en la que esta el visitante.
   Los enlaces son anclas normales: deck.js las intercepta y lleva a cada seccion. Va con transformaciones CSS
   (sin WebGL) para que funcione igual en equipos sin grafica; en modo ligero no deriva sola. */
const SECCIONES = [
  ['diseno', 'Diseño gráfico'],
  ['video', 'Vídeo y 3D'],
  ['automatizacion', 'Automatización'],
  ['web', 'Web y SEO'],
  ['contacto', 'Contacto'],
];
const N = SECCIONES.length;
const COPIAS = 2;            // dos vueltas de la tira para que nunca se vea el salto al dar la vuelta
const DERIVA = 0.09;         // paneles por segundo que avanza sola
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function menuLateral() {
  if (!matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)').matches) return;
  const nav = document.createElement('nav');
  nav.className = 'menu-lado';
  nav.setAttribute('aria-label', 'Secciones');
  let h = '';
  for (let c = 0; c < COPIAS; c++) {
    SECCIONES.forEach(([id, t], i) => {
      const extra = c ? ' aria-hidden="true" tabindex="-1"' : '';
      h += `<a class="ml-p" href="#${id}" data-i="${i}" style="--mc: var(--mc${i})"${extra}><img data-src="assets/img/menu/${id}.webp" alt="" width="640" height="300" loading="lazy" decoding="async" draggable="false"><span>${t}</span></a>`;
    });
  }
  nav.innerHTML = `<div class="ml-tira">${h}</div>`;
  document.body.append(nav);
  const html = document.documentElement;
  const paneles = [...nav.querySelectorAll('.ml-p')];

  // medidas: alto de panel y paso entre paneles (px CSS), radio de la curva
  let alto = 140, paso = 160, R = 480, mitad = 300;
  const medir = () => {
    const r = paneles[0].getBoundingClientRect();
    alto = paneles[0].offsetHeight || r.height || 140;
    paso = alto + Math.max(14, alto * 0.14);
    mitad = innerHeight / 2;
    R = Math.max(innerHeight * 0.72, paso * 2.6);
  };

  // estado de la tira: off en paneles (puede crecer sin limite), vel en paneles por segundo
  let off = 0, vel = 0, abierto = false, raf = 0, ultimo = 0;
  const drag = { down: false, y: 0, off: 0, t: 0, v: 0, movido: 0 };
  const total = N * COPIAS;

  // warp: velocidad suavizada de la tira (paneles por segundo, con signo), la de la rueda, la inercia o el arrastre
  let vw = 0;
  const imgs = paneles.map(a => a.querySelector('img'));
  const pintar = () => {
    const w = clamp(vw / 6, -1, 1);                       // -1..1: cuanto se deforma la tira
    const curva = 1 + Math.abs(w) * 0.55;                  // corriendo se curva mas (como la galeria de arriba)
    for (let k = 0; k < total; k++) {
      // posicion del panel respecto al centro, en paneles, dentro de [-total/2, total/2)
      let p = ((k - off) % total + total) % total;
      if (p >= total / 2) p -= total;
      const y = p * paso;
      const th = clamp(y / R * curva, -1.25, 1.25);
      const x = R * (Math.cos(th) - 1);
      const s = 0.74 + 0.26 * Math.cos(th * 1.3);
      // estirado en el sentido de la marcha, mas fuerte en el centro; el panel sigue derecho
      const est = 1 + Math.abs(w) * 0.16 * Math.cos(th);
      const lejos = Math.abs(y) / (mitad + alto * 0.5);
      const op = clamp(1.15 - lejos * lejos * 1.1, 0, 1);
      const el = paneles[k];
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${(y - alto / 2).toFixed(1)}px, 0) scale(${(s / Math.sqrt(est)).toFixed(3)}, ${(s * est).toFixed(3)})`;
      el.style.opacity = op.toFixed(3);
      el.style.zIndex = String(100 - Math.round(Math.abs(p) * 10));
      el.style.setProperty('--cerca', clamp(1 - Math.abs(p) * 0.55, 0, 1).toFixed(3));
      // paralaje: la foto, mas alta que su marco, se desplaza dentro de el segun la altura del panel y,
      // al correr, se retrasa contra la marcha
      // la foto mide 124 % del marco: le sobra un 9,7 % de su alto, que es el recorrido maximo
      const par = clamp(clamp(p / 2.2, -1, 1) * 6.5 - w * 3.2, -9.5, 9.5);
      imgs[k].style.transform = `translate3d(0, ${par.toFixed(2)}%, 0)`;
    }
  };

  const frame = t => {
    const dt = Math.min(0.05, (t - (ultimo || t)) / 1000);
    ultimo = t;
    if (!drag.down) {
      const deriva = reduce.matches ? 0 : DERIVA;
      off += (vel + deriva) * dt;
      vel *= Math.pow(0.04, dt);              // inercia: la velocidad se apaga en un segundo y poco
      if (Math.abs(vel) < 0.01) vel = 0;
    }
    const objetivo = drag.down ? drag.v : vel;
    vw += (objetivo - vw) * (1 - Math.pow(0.002, dt));
    if (Math.abs(vw) < 0.005) vw = 0;
    pintar();
    if (abierto || nav.classList.contains('abierto')) raf = requestAnimationFrame(frame);
    else raf = 0;
  };
  const arrancar = () => { if (!raf) { ultimo = 0; raf = requestAnimationFrame(frame); } };

  // marca la seccion en la que esta el visitante (deck.js pone html[data-area])
  const marca = () => paneles.forEach(a => a.hash.slice(1) === html.dataset.area ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
  new MutationObserver(marca).observe(html, { attributes: true, attributeFilter: ['data-area'] });
  marca();

  // al abrir, la seccion actual (o la primera) queda en el centro, por el camino mas corto desde donde estaba
  const centrarActual = () => {
    const i = Math.max(0, SECCIONES.findIndex(([id]) => id === html.dataset.area));
    const base = Math.round((off - i) / N) * N + i;
    off = base; vel = 0;
  };

  let cierre = 0;
  const abre = () => {
    clearTimeout(cierre);
    if (abierto || html.classList.contains('cargando')) return;
    for (const img of imgs) if (!img.src) img.src = img.dataset.src;
    abierto = true;
    medir();
    centrarActual();
    pintar();
    nav.classList.add('abierto');
    arrancar();
  };
  const cierra = (espera = 0) => {
    clearTimeout(cierre);
    cierre = setTimeout(() => {
      if (nav.matches(':focus-within') || drag.down) return;
      abierto = false;
      nav.classList.remove('abierto');
      setTimeout(() => { if (!abierto) { cancelAnimationFrame(raf); raf = 0; } }, 500);
    }, espera);
  };

  // borde sensible a la izquierda de la ventana: 28 px de pantalla; con zoom alejado (--k mayor que 1) crece
  // en px CSS. Se mide al cambiar la ventana, no en cada movimiento del raton
  let borde = 28;
  const medirBorde = () => { borde = 28 * (parseFloat(getComputedStyle(html).getPropertyValue('--k')) || 1); };
  medirBorde();
  addEventListener('resize', () => { medirBorde(); if (abierto) { medir(); pintar(); } }, { passive: true });
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (e.clientX <= borde) abre();
  }, { passive: true });
  nav.addEventListener('pointerenter', abre);
  nav.addEventListener('pointerleave', () => cierra(260));
  html.addEventListener('pointerleave', () => cierra(260));
  nav.addEventListener('focusin', e => {
    abre();
    // con el teclado, el panel enfocado viaja al centro
    const a = e.target.closest('.ml-p');
    if (a && !drag.down) {
      const i = +a.dataset.i;
      off = Math.round((off - i) / N) * N + i;
      vel = 0;
    }
  });
  nav.addEventListener('focusout', () => cierra(0));

  // rueda: mueve la tira y no llega a deck.js (que cambiaria de pantalla)
  nav.addEventListener('wheel', e => {
    e.preventDefault();
    e.stopPropagation();
    const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    vel = clamp(vel + d / paso * 2.2, -9, 9);
    arrancar();
  }, { passive: false });

  // arrastre vertical con inercia; un arrastre de mas de 6 px no cuenta como clic
  nav.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag.down = true; drag.y = e.clientY; drag.off = off; drag.t = performance.now(); drag.v = 0; drag.movido = 0;
    vel = 0;
  });
  addEventListener('pointermove', e => {
    if (!drag.down) return;
    const dy = e.clientY - drag.y;
    drag.movido = Math.max(drag.movido, Math.abs(dy));
    const nuevo = drag.off - dy / paso;
    const now = performance.now(), dtt = Math.max(1, now - drag.t) / 1000;
    drag.v = drag.v * 0.6 + ((nuevo - off) / dtt) * 0.4;
    drag.t = now;
    off = nuevo;
    if (drag.movido > 6) nav.classList.add('arrastrando');
  }, { passive: true });
  addEventListener('pointerup', () => {
    if (!drag.down) return;
    drag.down = false;
    vel = clamp(drag.v, -9, 9);
    setTimeout(() => nav.classList.remove('arrastrando'), 0);
    if (!nav.matches(':hover')) cierra(260);
  });

  nav.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    if (drag.movido > 6) { e.preventDefault(); drag.movido = 0; return; }
    a.blur();
    cierra(120);
  });

  medir();
  pintar();
}
