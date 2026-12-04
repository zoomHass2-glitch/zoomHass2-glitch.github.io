// Luz del raton: un halo suave sobre el fondo que se queda donde esta el puntero, como un hover
// constante (no una estela). Toma el color de la seccion. Sin canvas ni grafica: un degradado que
// se mueve con translate y solo se anima mientras va hacia el puntero. En pantallas tactiles no sale.
export function luz({ reduce }) {
  const el = document.querySelector('.luz');
  if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return null;
  let x = innerWidth * 0.5, y = innerHeight * 0.5, tx = x, ty = y, on = false, run = false;
  const draw = () => {
    const k = reduce.matches ? 1 : 0.2;
    x += (tx - x) * k;
    y += (ty - y) * k;
    el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    run = Math.abs(tx - x) + Math.abs(ty - y) > 0.4;
    if (run) requestAnimationFrame(draw);
  };
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    // en modo ligero no hay halo: es adorno y se repinta con cada movimiento
    if (document.documentElement.classList.contains('ligero')) { if (on) { on = false; el.classList.remove('on'); } return; }
    tx = e.clientX;
    ty = e.clientY;
    if (!on) { on = true; x = tx; y = ty; el.classList.add('on'); }
    if (!run) { run = true; requestAnimationFrame(draw); }
  }, { passive: true });
  return {
    pulse() {},
    tint(color) { el.style.setProperty('--luz-c', color); },
  };
}
