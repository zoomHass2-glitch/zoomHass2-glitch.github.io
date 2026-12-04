// Cola de carga unica. Todo lo pesado que se descarga (videos, fotogramas, galerias) pasa por aqui y se
// pide por orden de cercania a lo que se ve, con pocas descargas a la vez para que la que hace falta
// primero no comparta la conexion con otras diez.
// - Urgente: a menos de `pantallas` alturas de la vista. Arranca ya (hasta URG a la vez).
// - Fondo: cuando no hay nada urgente, la cola sigue con lo mas cercano (FONDO a la vez), asi la web entera
//   acaba precargada. Con ahorro de datos o red 2g/3g el fondo se limita a 4 pantallas.
// - Durante la pantalla de carga, lo que se ve al entrar retiene la carga y lo de las 2 pantallas
//   siguientes la alarga como extra (window.__cargaTarea en js/carga.js).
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
const URG = 3, FONDO = 2;
const pend = [];
let activos = 0, enCarga = !!window.__carga, prog = 0;
(window.__carga || Promise.resolve()).then(() => { enCarga = false; pedir(); });

// rectangulo de un elemento, de una lista (union) o de una funcion
const caja = el => {
  if (typeof el === 'function') return el();
  if (Array.isArray(el)) {
    const r = el.map(e => (e.closest?.('.scr') || e).getBoundingClientRect());
    return { top: Math.min(...r.map(x => x.top)), bottom: Math.max(...r.map(x => x.bottom)) };
  }
  // se mide la pantalla que lo contiene: un elemento dentro de una pantalla lejana (content-visibility)
  // obligaria a maquetar contenido que el navegador se esta saltando
  return (el.closest?.('.scr') || el).getBoundingClientRect();
};
// distancia a la vista en pantallas (0 si se ve)
const distancia = it => {
  const b = caja(it.el);
  if (b.bottom === 0 && b.top === 0) return 99;
  const H = innerHeight;
  if (b.bottom < 0) return -b.bottom / H;
  if (b.top > H) return (b.top - H) / H;
  return 0;
};

// espera a que un video (o imagen) tenga lo suficiente para verse, con un tope
export function esperaMedia(m, ev = 'canplaythrough', tope = 15000) {
  return new Promise(r => {
    if (!m) return r();
    if (m.tagName === 'IMG') { if (m.complete && m.naturalWidth) return r(); m.addEventListener('load', r, { once: true }); m.addEventListener('error', r, { once: true }); }
    else {
      const nivel = { loadedmetadata: 1, loadeddata: 2, canplay: 3, canplaythrough: 4 }[ev] || 4;
      if (m.readyState >= nivel) return r();
      m.addEventListener(ev, r, { once: true });
      m.addEventListener('error', r, { once: true });
    }
    setTimeout(r, tope);
  });
}

const lanzar = it => {
  it.ok = true;
  pend.splice(pend.indexOf(it), 1);
  activos++;
  let p;
  try { p = it.fn(); } catch (e) { console.error(e); }
  if (!p || !p.then) p = new Promise(r => setTimeout(r, 1200));
  const fin = () => { activos--; pedir(); };
  Promise.race([p, new Promise(r => setTimeout(r, 20000))]).then(fin, fin);
  if (enCarga && it.d <= 2.5) window.__cargaTarea?.(p, it.d > 0.05);
};

let prog2 = 0;
function pedir() {
  if (prog2) return;
  prog2 = requestAnimationFrame(() => {
    prog2 = 0;
    if (!pend.length) return;
    for (const it of pend) it.d = distancia(it);
    pend.sort((a, b) => a.d - b.d);
    for (const it of [...pend]) {
      const urgente = it.d <= it.pantallas;
      if (urgente && activos < URG) { lanzar(it); continue; }
      if (enCarga || activos >= FONDO) break;
      if (justa() && it.d > 4) break;
      lanzar(it);
    }
  });
}
// al desplazarse cambia el orden: se revisa como mucho cuatro veces por segundo
addEventListener('scroll', () => { if (!prog) prog = setTimeout(() => { prog = 0; pedir(); }, 250); }, { passive: true, capture: true });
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
