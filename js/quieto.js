// Una sola preferencia de accesibilidad para todas las secciones.
export const reduce = matchMedia('(prefers-reduced-motion: reduce)');
export const soloMov = reduce;

// Fin de un cambio de tamano. El zoom con el touchpad o con ctrl y la rueda, girar el movil o arrastrar el
// borde de la ventana lanzan decenas de 'resize' por segundo; si cada uno vuelve a encajar pantallas y a
// rehacer lienzos, el trabajo se amontona (20 seguidos bloqueaban la pagina mas de 5 s) y el navegador
// puede colgarse. Lo pesado espera a que el tamano lleve 180 ms quieto y se hace una sola vez.
let tRedim = 0;
addEventListener('resize', () => {
  clearTimeout(tRedim);
  tRedim = setTimeout(() => dispatchEvent(new Event('redim-fin')), 180);
}, { passive: true });
export const alAcabarResize = fn => addEventListener('redim-fin', fn);
