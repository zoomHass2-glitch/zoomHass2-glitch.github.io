/* Menu lateral (solo escritorio con raton): se despliega al acercar el puntero al borde izquierdo y se
   recoge al salir de el. Lista grande; la entrada bajo el raton toma el color de su seccion y las demas se apagan.
   Los enlaces son anclas normales: deck.js las intercepta y lleva a cada seccion. */
const SECCIONES = [
  ['diseno', 'Diseño gráfico'],
  ['video', 'Vídeo'],
  ['automatizacion', 'Automatización'],
  ['web', 'Web y SEO'],
  ['contacto', 'Contacto'],
];

export function menuLateral() {
  if (!matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)').matches) return;
  const nav = document.createElement('nav');
  nav.className = 'menu-lado';
  nav.setAttribute('aria-label', 'Secciones');
  nav.innerHTML = `<ul>${SECCIONES.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ul>`;
  document.body.append(nav);
  const html = document.documentElement;
  // marca la seccion en la que esta el visitante (deck.js pone html[data-area])
  const marca = () => nav.querySelectorAll('a').forEach(a => a.hash.slice(1) === html.dataset.area ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
  new MutationObserver(marca).observe(html, { attributes: true, attributeFilter: ['data-area'] });
  marca();
  let abierto = false, cierre = 0;
  const abre = () => {
    clearTimeout(cierre);
    if (abierto || html.classList.contains('cargando')) return;
    abierto = true;
    nav.classList.add('abierto');
  };
  const cierra = (espera = 0) => {
    clearTimeout(cierre);
    cierre = setTimeout(() => {
      if (nav.matches(':focus-within')) return;
      abierto = false;
      nav.classList.remove('abierto');
    }, espera);
  };
  // borde sensible a la izquierda de la ventana: 28 px de pantalla; con zoom alejado (--k mayor que 1) crece
  // en px CSS. Se mide al cambiar la ventana, no en cada movimiento del raton
  let borde = 28;
  const medirBorde = () => { borde = 28 * (parseFloat(getComputedStyle(html).getPropertyValue('--k')) || 1); };
  medirBorde();
  addEventListener('resize', medirBorde, { passive: true });
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (e.clientX <= borde) abre();
  }, { passive: true });
  nav.addEventListener('pointerenter', abre);
  nav.addEventListener('pointerleave', () => cierra(260));
  document.documentElement.addEventListener('pointerleave', () => cierra(260));
  nav.addEventListener('focusin', abre);
  nav.addEventListener('focusout', () => cierra(0));
  nav.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    a.blur();
    cierra(120);
  });
}
