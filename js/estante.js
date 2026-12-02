// Bloque 4.2: estanteria renderizada en Blender (dos baldas inclinadas 7 grados) con siete trabajos de video
// en sus pantallas. El render lleva las pantallas recortadas; cada video va detras, colocado con una
// homografia sobre las esquinas medidas en el render. Sin movimiento de scroll: solo se reproducen mientras se ven.
import { QUADS_EST } from './estante-quads.js';
import { homografia } from './surface4.js';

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
  const vids = [];
  for (const p of PANT) {
    const w = 600, h = Math.round(600 / p.ar);
    const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none' });
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.poster = `assets/video/s4/est/${p.k}.webp`;
    v.dataset.src = `assets/video/s4/est/${p.k}.mp4`;
    v.setAttribute('aria-label', p.t);
    v.className = 'est-v';
    v.style.width = w + 'px';
    v.style.height = h + 'px';
    // pantallas de telefono: esquinas redondeadas como las del iPhone real (14,5 % del ancho)
    if (p.ar < 1) v.style.borderRadius = Math.round(w * 0.145) + 'px';
    v.style.transform = homografia(w, h, QUADS_EST[p.k]);
    lienzo.append(v);
    vids.push(v);
  }
  // el Duo lleva un solo video partido en sus dos pantallas: un decodificador y dos lienzos
  const duo = document.createElement('video');
  Object.assign(duo, { muted: true, loop: true, playsInline: true, preload: 'none' });
  duo.setAttribute('muted', '');
  duo.dataset.src = 'assets/video/s4/est/anilloB.mp4';
  const mitades = ['anilloB_L', 'anilloB_R'].map((k, i) => {
    const c = document.createElement('canvas');
    c.width = 286;
    c.height = 400;
    c.className = 'est-v';
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', i ? '' : 'Anillo, vídeo B, partido en las dos mitades de un iPhone plegable');
    if (i) c.setAttribute('aria-hidden', 'true');
    c.style.width = '286px';
    c.style.height = '400px';
    c.style.borderRadius = i ? '0 31px 31px 0' : '31px 0 0 31px';
    // sin fondo propio: el borde en perspectiva del lienzo derecho dejaba ver el #05070d de .est-v como una raya en la bisagra
    c.style.background = 'transparent';
    // la mitad izquierda se alarga 3 px de render por debajo de la derecha: tapa la junta de antialiasing en la bisagra
    const q = QUADS_EST[k].map(p => p.slice());
    if (!i) for (const [a, b] of [[0, 1], [3, 2]]) {
      const dx = q[b][0] - q[a][0], dy = q[b][1] - q[a][1], l = Math.hypot(dx, dy);
      q[b] = [q[b][0] + 3 * dx / l, q[b][1] + 3 * dy / l];
    }
    c.style.transform = homografia(286, 400, q);
    lienzo.append(c);
    return c.getContext('2d', { alpha: false });
  });
  const cartel = new Image();
  cartel.src = 'assets/video/s4/est/anilloB.webp';
  // cada mitad de la pantalla real del plegable es 0,714 (ancho / alto): se recorta el borde exterior de cada mitad del video
  const pintarDuo = src => { mitades[0].drawImage(src, 14, 0, 286, 400, 0, 0, 286, 400); mitades[1].drawImage(src, 300, 0, 286, 400, 0, 0, 286, 400); };
  cartel.onload = () => pintarDuo(cartel);
  const porFotograma = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
  const seguirDuo = () => {
    if (duo.paused) return;
    if (porFotograma) duo.requestVideoFrameCallback(() => { pintarDuo(duo); seguirDuo(); });
    else requestAnimationFrame(() => { pintarDuo(duo); seguirDuo(); });
  };
  duo.addEventListener('play', seguirDuo);

  const img = new Image();
  img.className = 'est-img';
  img.alt = '';
  img.decoding = 'async';
  img.src = 'assets/img/s4/estante.webp';
  lienzo.append(img);
  bloque.insertBefore(st, bloque.querySelector(':scope > .scr-in'));

  const medir = () => {
    const W = st.clientWidth, H = st.clientHeight;
    const s = W / H < 1 ? W / RW : Math.max(W / RW, H / RH);
    lienzo.style.transform = `translate(${((W - RW * s) / 2).toFixed(1)}px, ${((H - RH * s) / 2).toFixed(1)}px) scale(${s.toFixed(5)})`;
  };
  new ResizeObserver(medir).observe(st);
  medir();

  const todos = [...vids, duo];
  const decidir = on => {
    for (const v of todos) {
      if (on && !reduce.matches) {
        if (!v.src) v.src = v.dataset.src;
        v.play().catch(() => {});
      } else if (!v.paused) v.pause();
    }
  };
  new IntersectionObserver(([e]) => decidir(e.isIntersecting), { threshold: 0.08 }).observe(bloque);
  reduce.addEventListener?.('change', () => decidir(false));
}
