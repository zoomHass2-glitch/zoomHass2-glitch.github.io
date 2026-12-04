// Antelacion de carga. En escritorio la pagina se desplaza dentro de la tira (.tira con overflow), no en la
// ventana: un IntersectionObserver con la ventana de raiz recorta primero contra la tira y su rootMargin no
// sirve de nada, asi que cada video empezaba a bajar cuando ya estaba a la vista. Aqui la raiz es el
// contenedor que de verdad se desplaza; si no lo hay (movil sin deck), la ventana.
export function raizScroll(el) {
  const t = el?.closest?.('.tira');
  if (!t) return null;
  const o = getComputedStyle(t).overflowY;
  return o === 'auto' || o === 'scroll' ? t : null;
}

// llama a fn una sola vez cuando el elemento queda a menos de `pantallas` alturas de la vista (arriba o abajo)
export function alAcercarse(el, fn, pantallas = 2) {
  if (!el) return;
  const m = `${Math.round(pantallas * 100)}% 0px`;
  const o = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    o.disconnect();
    fn();
  }, { root: raizScroll(el), rootMargin: m });
  o.observe(el);
}
