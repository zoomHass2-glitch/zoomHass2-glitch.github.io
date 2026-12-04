// Movimiento reducido o modo ligero: lo que cada modulo consulta antes de animar.
// Se comporta como matchMedia('(prefers-reduced-motion: reduce)') (matches y evento change), pero tambien
// es verdadero en modo ligero (html.ligero: equipos sin grafica, televisores o la pagina por debajo de ~30
// fps, js/main.js). Asi los bucles decorativos (titulos, cintas, lienzos, tarjetas en orbita) se quedan en
// un fotograma fijo en un equipo lento y la web va fluida aunque el sistema no de para mas.
const mq = matchMedia('(prefers-reduced-motion: reduce)');
const html = document.documentElement;
const fns = new Set();
export const reduce = {
  get matches() { return mq.matches || html.classList.contains('ligero'); },
  addEventListener(tipo, fn) { if (tipo === 'change') fns.add(fn); },
  removeEventListener(tipo, fn) { fns.delete(fn); },
};
const avisar = () => { const ev = { matches: reduce.matches }; fns.forEach(f => { try { f(ev); } catch (e) { console.error(e); } }); };
mq.addEventListener?.('change', avisar);
addEventListener('ligero', avisar);

// activa el modo ligero (una vez) y avisa a quien escuche
export function ligero() {
  if (html.classList.contains('ligero')) return;
  html.classList.add('ligero');
  dispatchEvent(new Event('ligero'));
}

// solo la preferencia del sistema: para los videos que son contenido (demos, retrato, reproductores), que
// siguen en marcha en modo ligero (se decodifican aparte y no cuestan pintado)
export const soloMov = mq;
