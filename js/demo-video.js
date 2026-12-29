// Demos grabadas como video (herramientas/grabar). La animacion en vivo pinta cada fotograma con la
// CPU; el video solo se decodifica. El elemento conserva su caja: dentro se ocultan las piezas vivas y
// se pone el <video>, con la proporcion de la grabacion de escritorio o de movil segun la ventana.
// ?vivo (o ?grabar) vuelve a las animaciones en vivo; con movimiento reducido tambien se quedan en vivo
// (alli ya se muestran quietas).
import { DEMOS } from './demos-videos.js';
import { alAcercarse, raizScroll, esperaMedia } from './cerca.js';

export const VIVO = /[?&](vivo|grabar)/.test(location.search);
import { soloMov as reduce } from './quieto.js';

// VP9 con canal alfa: Chrome, Edge y Firefox lo pintan con transparencia; Safari no
let alfa = null;
export function soportaAlfa() {
  if (alfa === null) {
    const v = document.createElement('video');
    const ua = navigator.userAgent;
    alfa = !!v.canPlayType('video/webm; codecs="vp09.00.10.08"') && !(/Safari\//.test(ua) && !/(Chrome|Chromium|Edg|Firefox)\//.test(ua));
  }
  return alfa;
}

// usar(nombre): datos de la grabacion si hay que usar video; null si va en vivo
export function usar(nombre) {
  const d = DEMOS[nombre];
  if (VIVO || reduce.matches || !d) return null;
  if (d.alfa && !soportaAlfa()) return null;
  return d;
}

// demoVideo(el, datos, { mq }) : pone el video dentro de el. datos = { d: {src, ancho, alto}, m: {...}, alfa }
// mq: media query del formato movil; observar: elemento cuya visibilidad manda (por defecto el mismo el).
// Devuelve { video, formato, show(), hide(), reiniciar(), irA(t), cambiar(datos) }
// porProporcion: elige, entre los formatos grabados, el de proporcion mas parecida a la caja (en vez de mq)
export function demoVideo(el, datos, { mq = '(max-width: 860px)', clase = '', observar = el, porProporcion = false } = {}) {
  const q = matchMedia(mq);
  const v = document.createElement('video');
  v.className = `demo-vid ${clase}`.trim();
  v.muted = v.loop = v.playsInline = true;
  v.preload = 'none';
  v.disablePictureInPicture = true;
  v.setAttribute('aria-hidden', 'true');
  el.classList.add('es-video');
  el.prepend(v);
  let abierto = true, viendo = false, cargado = false;
  const cercano = () => {
    const ar = el.clientWidth / Math.max(1, el.clientHeight);
    let mejor = datos.d;
    for (const f of Object.values(datos)) if (f && f.src && Math.abs(Math.log(f.ancho / f.alto / ar)) < Math.abs(Math.log(mejor.ancho / mejor.alto / ar))) mejor = f;
    return mejor;
  };
  const formato = () => (porProporcion ? cercano() : q.matches && datos.m ? datos.m : datos.d);
  const poner = () => {
    const f = formato();
    el.style.setProperty('--vid-ar', `${f.ancho} / ${f.alto}`);
    el.style.setProperty('--vid-w', f.ancho);
    // El cartel se pinta al preparar la sección. El archivo de vídeo se
    // solicita después, al entrar en la vista.
    if (/\.webm$/.test(f.src)) {
      const poster = f.src.replace(/\.webm$/, '.webp');
      if (v.getAttribute('poster') !== poster) v.poster = poster;
    }
    if (!cargado) return;
    const src = new URL(f.src, location.href).href;
    // el primer fotograma en WebP (pocos KB) tapa la caja mientras el video llega: sin el quedaba vacia
    if (v.src !== src) v.src = src;
  };
  const sync = () => {
    const on = abierto && viendo && !document.hidden;
    if (on && !cargado) { cargado = true; v.preload = 'auto'; poner(); }
    if (on && v.paused) v.play().catch(() => {});
    else if (!on && !v.paused) v.pause();
  };
  poner();
  q.addEventListener?.('change', () => { poner(); sync(); });
  if (porProporcion) new ResizeObserver(() => poner()).observe(el);
  document.addEventListener('visibilitychange', sync);
  // se precarga una pantalla antes de verse
  alAcercarse(observar, () => { if (!cargado) { cargado = true; v.preload = 'auto'; poner(); } return esperaMedia(v); }, 2.5);
  new IntersectionObserver(([e]) => { viendo = e.isIntersecting; sync(); }, { rootMargin: '-2px 0px', threshold: 0 }).observe(observar);
  return {
    video: v,
    formato,
    show() { abierto = true; sync(); },
    hide() { abierto = false; sync(); },
    reiniciar() { v.currentTime = 0; sync(); },
    irA(t) { v.currentTime = t; sync(); },
    cambiar(nuevos) { datos = nuevos; poner(); sync(); },
  };
}
