/* Lienzo de cada tarjeta de la portada: el cometa de luz que recorre el borde, su resplandor, el golpe de
   luz de la embestida y el brillo que sigue al cursor. Lo pinta el hilo aparte (js/anillos-worker.js) y,
   si el navegador no puede pintar fuera del hilo principal, el propio bucle de js/main.js.

   Antes eran cinco capas por tarjeta (dos cuadrados del 230 % girando, una tapa, el destello y el brillo)
   recortadas por el radio del boton: con la grafica integrada y la CPU ocupada la portada bajaba a unas
   13 imagenes por segundo con pausas de un cuarto de segundo. Con el lienzo, unas 21 en el mismo equipo y
   con la misma carga (medido en Edge a DPR 2 el 01-01-2027). */

// embestida (la misma curva que mueve la tarjeta en main.js): sube en 180 ms, aguanta 300 y vuelve en 900
export const UP = 180, HOLD = 300, BACK = 900;
export const envolvente = u => {
  if (u < UP) { const k = u / UP; return 1 - (1 - k) ** 3; }
  if (u < UP + HOLD) return 1;
  const k = Math.min(1, (u - UP - HOLD) / BACK);
  return 1 - k * k * (3 - 2 * k);
};

// degradado eliptico como radial-gradient(rx ry at cx cy, a, b hasta fin)
const elipse = (x, W, H, cx, cy, rx, ry, a, b, fin) => {
  x.save();
  x.translate(cx, cy);
  x.scale(rx, ry);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, a);
  g.addColorStop(fin, b);
  x.fillStyle = g;
  x.fillRect(-cx / rx, -cy / ry, W / rx, H / ry);
  x.restore();
};

/* s: { cv, x (contexto 2d), i (orden), w, h (caja de relleno en px CSS), r (radio interior), d (densidad),
   k (colores), hit (0 a 1), ga (opacidad del brillo), gx, gy (cursor o null) }
   t: milisegundos de reloj (epoca), igual en los dos hilos. e: encendido del cometa, de 0 a 1. */
export function pintarAnillo(s, t, e, quieto) {
  const W = s.w, H = s.h;
  if (!(W > 0 && H > 0)) return;
  const bw = Math.round(W * s.d), bh = Math.round(H * s.d);
  if (s.cv.width !== bw || s.cv.height !== bh) { s.cv.width = bw; s.cv.height = bh; }
  const x = s.x, k = s.k, r = Math.max(0, s.r);
  x.setTransform(s.d, 0, 0, s.d, 0, 0);
  x.clearRect(0, 0, W, H);
  // una vuelta cada 4,4 s, cada tarjeta un cuarto de vuelta por delante de la anterior
  const a = quieto ? 0 : ((t / 4400 + s.i * 0.25) % 1) * Math.PI * 2;
  if (e > 0) {
    // filo de 2,5 px con el degradado conico que gira (el 0 del CSS es arriba; el del lienzo, a la derecha)
    const g = x.createConicGradient(a - Math.PI / 2, W / 2, H / 2);
    g.addColorStop(0.22, k.d0);
    g.addColorStop(0.30, k.d55);
    g.addColorStop(0.33, k.d0);
    g.addColorStop(0.50, k.c0);
    g.addColorStop(0.74, k.c30);
    g.addColorStop(0.89, k.c);
    g.addColorStop(0.925, '#fff');
    g.addColorStop(0.935, 'rgba(255,255,255,0)');
    x.globalAlpha = e * (0.75 + 0.25 * s.hit);
    x.fillStyle = g;
    x.beginPath();
    x.roundRect(0, 0, W, H, r);
    x.roundRect(2.5, 2.5, W - 5, H - 5, Math.max(0, r - 2.5));
    x.fill('evenodd');
  }
  x.save();
  x.beginPath();
  x.roundRect(0, 0, W, H, r);
  x.clip();
  if (e > 0) {
    // resplandor que acompana la cabeza del cometa y se derrama hacia dentro
    const h = a - 0.474, R = 0.504 * W;
    x.globalAlpha = e;
    elipse(x, W, H, W / 2 + Math.sin(h) * R, H / 2 - Math.cos(h) * R, 0.391 * W, 0.391 * W, k.c38, k.c0, 1);
  }
  if (s.hit > 0) {
    // golpe de luz de la embestida: color del area arriba y el segundo color abajo
    x.globalAlpha = s.hit;
    elipse(x, W, H, W / 2, H * 1.1, W * 1.2, H * 0.6, k.d26, k.d0, 0.7);
    elipse(x, W, H, W / 2, 0, W * 0.9, H * 0.7, k.c42, k.c0, 0.7);
  }
  // brillo: circulo claro al 10 % (15 % con el raton encima) que sigue al cursor
  x.globalAlpha = s.ga;
  elipse(x, W, H, s.gx ?? 0.75 * W, s.gy ?? 0.75 * W, 0.75 * W, 0.75 * W, 'rgb(236,242,255)', 'rgba(236,242,255,0)', 1);
  x.restore();
  x.globalAlpha = 1;
}
