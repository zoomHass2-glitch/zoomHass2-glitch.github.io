/* Hilo aparte que pinta los lienzos de las cuatro tarjetas de la portada (js/anillo.js).
   En el hilo principal el lienzo se quedaba a veces esperando a la grafica: con la CPU ocupada, una sola
   imagen llego a bloquear la pagina 2,4 s. Aqui esa espera no frena ni los clics ni el resto de la
   portada. La pagina solo manda medidas, el cursor, el comienzo de cada embestida y cuando parar. */
import { pintarAnillo, envolvente, UP, HOLD, BACK } from './anillo.js';

const st = [];
let marcha = false, quieto = false, encendida = 0, pedido = 0, ultimo = 0;
// reloj comun con la pagina: milisegundos de epoca
const ahora = () => performance.timeOrigin + performance.now();
const pedir = typeof requestAnimationFrame === 'function' ? f => requestAnimationFrame(f) : f => setTimeout(f, 16);
// el cometa se enciende al aterrizar las tarjetas en 0,6 s
const encendido = t => {
  if (quieto) return 1;
  if (!encendida) return 0;
  const k = Math.min(1, (t - encendida) / 600);
  return 1 - (1 - k) * (1 - k);
};
const uno = (s, t, dt) => {
  if (s.t0) {
    const u = t - s.t0;
    if (u >= UP + HOLD + BACK) s.t0 = 0;
    s.hit = s.t0 ? envolvente(Math.max(0, u)) : 0;
  } else s.hit = 0;
  // el brillo sube al 15 % con el raton encima y vuelve al 10 % al salir
  s.ga = dt ? s.ga + ((s.sobre ? 0.15 : 0.1) - s.ga) * Math.min(1, dt / 100) : s.sobre ? 0.15 : 0.1;
  pintarAnillo(s, t, encendido(t), quieto);
};
const cuadro = () => {
  pedido = 0;
  if (!marcha) return;
  const t = ahora(), dt = Math.min(50, t - ultimo);
  ultimo = t;
  for (const s of st) uno(s, t, dt);
  pedido = pedir(cuadro);
};

onmessage = ({ data: m }) => {
  try {
    if (m.t === 'init') {
      m.lienzos.forEach((cv, i) => {
        const x = cv.getContext('2d');
        if (!x || !x.createConicGradient || !x.roundRect) throw new Error('lienzo 2d incompleto');
        st.push({ cv, x, i, k: m.colores[i], w: 0, h: 0, r: 19, d: 1, hit: 0, ga: 0.1, gx: null, gy: null, sobre: false, t0: 0 });
      });
    } else if (m.t === 'tam') {
      // cambiar el tamano borra el lienzo: con el bucle parado se vuelve a pintar
      const s = st[m.i];
      Object.assign(s, { w: m.w, h: m.h, r: m.r, d: m.d });
      if (!marcha) uno(s, ahora(), 0);
    } else if (m.t === 'cursor') {
      const s = st[m.i];
      s.sobre = m.x != null;
      s.gx = m.x;
      s.gy = m.y;
    } else if (m.t === 'golpe') st[m.i].t0 = m.t0;
    else if (m.t === 'encender') encendida = m.t0;
    else if (m.t === 'marcha') {
      marcha = m.on;
      quieto = m.quieto;
      if (marcha && !pedido) { ultimo = ahora(); pedido = pedir(cuadro); }
      if (quieto) for (const s of st) uno(s, ahora(), 0);
    }
  } catch (e) {
    postMessage({ t: 'fallo', msg: String(e) });
  }
};
