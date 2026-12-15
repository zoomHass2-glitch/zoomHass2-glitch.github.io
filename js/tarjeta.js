// Transformacion de las tarjetas de la portada, escrita ya compuesta en su transform.
// Antes main.js escribia --rx, --ry y --tz en cada tarjeta y el CSS las usaba dentro de transform: cambiar una
// variable obliga al navegador a recalcular el estilo de todo el contenido de la tarjeta (19 elementos por
// tarjeta y fotograma, casi la mitad del hilo principal en reposo sobre la portada con la CPU de un televisor).
// Escribir transform directamente solo recalcula la tarjeta. Mismos valores y mismo redondeo que antes.
// c._pre: lo que portada.js pone delante (escala y perspectiva de la orbita); sin el, lo mismo que la regla CSS
// (.orbit .hub-card en css/portada.css, perspectiva de 800 px en movil).
const movil = matchMedia('(max-width: 760px) and (orientation: portrait), (max-aspect-ratio: 4/5)');
export const transformar = c => {
  const pre = c._pre ?? (movil.matches ? 'perspective(800px) ' : 'perspective(1000px) ');
  c.style.transform = `${pre}translateZ(${c._tz ?? 0}px) rotateX(${c._rx ?? 0}deg) rotateY(${c._ry ?? 0}deg)`;
};
