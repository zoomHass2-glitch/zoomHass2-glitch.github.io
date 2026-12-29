// Bloque 4.2: estanteria renderizada en Blender (dos baldas inclinadas 7 grados) con siete trabajos de video
// en sus pantallas, compuesta de antemano en un solo video en bucle (herramientas/grabar/estante.py usa las
// esquinas de js/estante-quads.js). Sin movimiento de scroll: solo se reproduce mientras se ve.
import { alAcercarse, raizScroll, esperaMedia } from './cerca.js';

const RW = 1800, RH = 1600;
// proporcion de cada pantalla (ancho / alto) y el video que lleva
const PANT = [
  { k: 'star', ar: 0.4748, t: 'Each Star, intro' },
  { k: 'dispensador', ar: 0.4748, t: 'Dispensador esmeralda' },
  { k: 'dorada', ar: 0.4748, t: 'Bebida dorada' },
  { k: 'presidente', ar: 0.4748, t: 'Bebida Presidente' },
  { k: 'anillo1', ar: 1.6, t: 'Anillo, primer render' },
  { k: 'anillo3', ar: 1.5, t: 'Anillo, tercer render' },
];

export function estante(bloque, reduce) {
  if (!bloque) return;
  const st = document.createElement('div');
  st.className = 'est-escena';
  const lienzo = document.createElement('div');
  lienzo.className = 'est-lienzo';
  st.append(lienzo);
  // Un solo video con el render y las siete pantallas ya compuestas (herramientas/grabar/estante.py):
  // un decodificador en vez de siete y sin matrix3d, para que vaya fluido en un movil viejo.
  // Version de 720 px en pantallas estrechas, de 1440 px en el resto.
  const k = matchMedia('(max-width: 760px)').matches ? 'm' : 'd';
  const v = document.createElement('video');
  Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none', disablePictureInPicture: true });
  v.setAttribute('muted', '');
  v.setAttribute('playsinline', '');
  v.poster = `assets/img/s4/estante-${k}.webp`;
  v.dataset.src = `assets/video/s4/estante-${k}.mp4`;
  v.className = 'est-todo';
  v.setAttribute('aria-label', 'Estanteria con siete trabajos de video en sus pantallas: ' + PANT.map(p => p.t).join(', ') + ' y Anillo, video B, en un iPhone plegable');
  lienzo.append(v);
  bloque.insertBefore(st, bloque.querySelector(':scope > .scr-in'));

  const medir = () => {
    const W = st.clientWidth, H = st.clientHeight;
    const s = W / H < 1 ? W / RW : Math.max(W / RW, H / RH);
    lienzo.style.transform = `translate(${((W - RW * s) / 2).toFixed(1)}px, ${((H - RH * s) / 2).toFixed(1)}px) scale(${s.toFixed(5)})`;
  };
  new ResizeObserver(medir).observe(st);
  medir();

  const decidir = on => {
    if (on && !document.hidden && !reduce.matches) {
      if (!v.src) v.src = v.dataset.src;
      v.play().catch(() => {});
    } else if (!v.paused) v.pause();
  };
  // empieza a cargar un poco antes de llegar, para que ya este en marcha al verse
  alAcercarse(bloque, () => { if (!v.src) { v.preload = 'auto'; v.src = v.dataset.src; } return esperaMedia(v); }, 2.5);
  let visible = false;
  const sync = () => decidir(visible);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { rootMargin: '-2px 0px' }).observe(bloque);
  reduce.addEventListener?.('change', sync);
  document.addEventListener('visibilitychange', sync);
}
