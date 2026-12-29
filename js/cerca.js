// Cola de carga unica. Todo lo pesado que se descarga (videos, fotogramas, galerias) pasa por aqui y se
// pide por orden de cercania a lo que se ve, con pocas descargas a la vez para que la que hace falta
// primero no comparta la conexion con otras diez.
// - Urgente: a menos de `pantallas` alturas de la vista. Arranca ya (hasta URG a la vez).
// - Fondo: cuando no hay nada urgente, la cola sigue con lo mas cercano (FONDO a la vez), sin descargar toda la web.
//   Se anticipa a la siguiente pantalla cuando hay desplazamiento.
// - Durante la pantalla de carga, lo que se ve al entrar retiene la carga y lo de las 2 pantallas
//   siguientes la alarga como extra (window.__cargaTarea en js/carga.js). El fondo no empieza hasta que
//   terminan la carga y el evento load.
// En escritorio la pagina se desplaza dentro de la tira (.tira con overflow), no en la ventana: las
// distancias se miden contra ese contenedor.
export function raizScroll(el) {
  const t = el?.closest?.('.tira');
  if (!t) return null;
  const o = getComputedStyle(t).overflowY;
  return o === 'auto' || o === 'scroll' ? t : null;
}

const cx = navigator.connection || {};
const justa = () => !!cx.saveData || /2g|3g/.test(cx.effectiveType || '');
const pequena = matchMedia('(max-width: 760px)');
const URG = justa() ? 2 : 3, FONDO = 1;
const pend = [];
let activos = 0, enCarga = !!window.__carga, prog = 0;
// el fondo espera a la pantalla de carga y tambien al evento load: la carga puede irse por su tope antes de
// que la pagina termine, y cada descarga de fondo que empieza antes de load lo retrasa (con la web entera
// precargandose, el navegador seguia dando la pagina por cargando 20 o 30 s, con la pestana girando)
const cargada = new Promise(r => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
Promise.all([window.__carga, cargada]).then(() => { enCarga = false; pedir(); });

// rectangulo de un elemento, de una lista (union) o de una funcion
const rect = el => {
  const s = el.closest?.('.scr') || el;
  if (s._inicio === undefined) return s.getBoundingClientRect();
  const top = s._inicio - yActual;
  return { top, bottom: top + s._alto };
};
let yActual = 0;
const caja = el => {
  if (typeof el === 'function') return el();
  if (Array.isArray(el)) {
    const r = el.map(rect);
    return { top: Math.min(...r.map(x => x.top)), bottom: Math.max(...r.map(x => x.bottom)) };
  }
  // se mide la pantalla que lo contiene: un elemento dentro de una pantalla lejana (content-visibility)
  // obligaria a maquetar contenido que el navegador se esta saltando
  return rect(el);
};
// distancia a la vista en pantallas (0 si se ve)
const distancia = it => {
  const b = caja(it.el);
  if (b.bottom === 0 && b.top === 0) return 99;
  const H = innerHeight;
  if (pequena.matches && (b.bottom <= 1 || b.top >= H - 1)) return 99;
  if (b.bottom < 0) return -b.bottom / H;
  if (b.top > H) return (b.top - H) / H;
  return 0;
};

// espera a que un video (o imagen) tenga lo suficiente para verse, con un tope
export function esperaMedia(m, ev = 'canplaythrough', tope = 15000) {
  const nivel = { loadedmetadata: 1, loadeddata: 2, canplay: 3, canplaythrough: 4 }[ev] || 4;
  if (!m || m.error || (m.tagName === 'IMG' ? m.complete : m.readyState >= nivel)) return Promise.resolve();
  return new Promise(resolve => {
    const fin = () => {
      clearTimeout(timer);
      m.removeEventListener(ev, fin);
      m.removeEventListener('error', fin);
      resolve();
    };
    const timer = setTimeout(fin, tope);
    m.addEventListener(ev, fin);
    m.addEventListener('error', fin);
  });
}

// La construcción de un bloque pesado no debe ocupar un turno de descarga.
export function preparar(el, fn, margen = 90) {
  if (!el) return;
  const objetivo = el.closest('.scr') || el;
  const io = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    io.disconnect();
    fn(el);
  }, { root: raizScroll(objetivo), rootMargin: Math.round(innerHeight * margen / 100) + 'px 0px' });
  io.observe(objetivo);
}


const lanzar = it => {
  it.ok = true;
  pend.splice(pend.indexOf(it), 1);
  activos++;
  let p;
  try { p = it.fn(); } catch (e) { console.error(e); }
  if (!p || !p.then) p = new Promise(r => setTimeout(r, 1200));
  let done = false;
  const fin = () => { if (done) return; done = true; clearTimeout(timer); activos--; pedir(); };
  const timer = setTimeout(fin, 20000);
  p.then(fin, fin);
  if (enCarga && it.d <= 2.5) window.__cargaTarea?.(p, it.d > 0.05);
};

let prog2 = 0;
function pedir() {
  if (prog2) return;
  prog2 = requestAnimationFrame(() => {
    prog2 = 0;
    if (!pend.length || document.hidden || activos >= URG) return;
    // Un único cálculo por pantalla aunque contenga varias imágenes o vídeos.
    yActual = document.querySelector('.tira-unica')?.scrollTop || 0;
    const medidas = new Map();
    for (const it of pend) {
      const el = it.el.closest?.('.scr') || it.el;
      if (!medidas.has(el)) medidas.set(el, distancia(it));
      it.d = medidas.get(el);
    }
    pend.sort((a, b) => a.d - b.d);
    const extra = enCarga || pequena.matches ? 0 : anticipo();
    for (const it of [...pend]) {
      if (pequena.matches && it.d > 0) break;
      const urgente = it.d <= (enCarga ? 0.02 : Math.min(1, it.pantallas) + extra);
      if (urgente && activos < URG) { lanzar(it); continue; }
      if (enCarga || activos >= FONDO) break;
      if (it.d > (justa() ? 1 : 1.5)) break;
      lanzar(it);
    }
  });
}
// Acotar el adelanto incluso al saltar por ancla y no mezclar el scroll de paneles internos.
document.addEventListener('visibilitychange', pedir);
let vel = 0, yAnt = null, tAnt = 0;
const ADELANTO = .5, ADELANTO_MAX = 1;
const medirVel = e => {
  const t = e.target === document ? document.scrollingElement : e.target;
  if (!t || (t !== document.scrollingElement && !t.classList?.contains('tira'))) return;
  const ahora = performance.now(), y = t.scrollTop;
  if (yAnt !== null && ahora > tAnt) {
    const v = Math.abs(y - yAnt) / innerHeight / ((ahora - tAnt) / 1000);
    // sube enseguida y baja despacio: un tiron entre dos eventos no debe dejar la cola sin anticipacion
    vel = v > vel ? v : vel * 0.8 + v * 0.2;
  }
  yAnt = y; tAnt = ahora;
};
const anticipo = () => (performance.now() - tAnt > 1200 ? 0 : Math.min(ADELANTO_MAX, vel * ADELANTO));

// al desplazarse cambia el orden: se revisa como mucho cuatro veces por segundo
addEventListener('scroll', e => { medirVel(e); if (!prog) prog = setTimeout(() => { prog = 0; pedir(); }, 250); }, { passive: true, capture: true });
addEventListener('resize', () => pedir());

// encola fn (que puede devolver una promesa: la cola espera a que termine para pedir la siguiente)
export function encolar(el, fn, { pantallas = 2.5 } = {}) {
  if (!el || (Array.isArray(el) && !el.length)) return;
  pend.push({ el, fn, pantallas, d: 99, ok: false });
  pedir();
}

// compatibilidad: lo de antes con el nombre de antes
export function alAcercarse(el, fn, pantallas = 2.5) { encolar(el, fn, { pantallas }); }

// Imagenes con loading="lazy" dentro de la tira: la carga diferida del navegador mide contra la ventana y
// la tira las recorta, asi que solo bajaban al verse. Se pasan a la cola, agrupadas por pantalla.
const vistas = new WeakSet();
export function perezosas(raiz = document) {
  const porPantalla = new Map();
  for (const img of raiz.querySelectorAll('.tira img[loading="lazy"]')) {
    if (vistas.has(img)) continue;
    vistas.add(img);
    const s = img.closest('.scr') || img.parentElement;
    if (!porPantalla.has(s)) porPantalla.set(s, []);
    porPantalla.get(s).push(img);
  }
  for (const [s, imgs] of porPantalla) encolar(s, () => {
    imgs.forEach(i => (i.loading = 'eager'));
    return Promise.all(imgs.map(i => esperaMedia(i, 'load', 10000)));
  });
}
