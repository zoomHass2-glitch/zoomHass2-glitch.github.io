// Webs propias del muro de Web y SEO: al pulsar su pieza se abren dentro de esta pagina, en un dialogo
// a pantalla completa con una barra arriba (nombre, abrir en otra pestana y cerrar).
// El iframe solo existe mientras el dialogo esta abierto: al cerrar se quita, y con el los videos y el sonido.
// Abrir mete una entrada en el historial sin cambiar la URL, asi que el boton Atras del navegador
// (o el gesto de volver en el movil) cierra la web en lugar de salir del portafolio.

const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
const EXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>';

let dlg, marco, titulo, enlace, origen;

function crear() {
  dlg = document.createElement('dialog');
  dlg.className = 'web-pop';
  dlg.setAttribute('aria-labelledby', 'web-pop-title');
  dlg.innerHTML = `
    <div class="web-pop-bar">
      <b class="web-pop-title" id="web-pop-title"></b>
      <a class="web-pop-ext" target="_blank" rel="noopener">${EXT}<span>Abrir en otra pestaña</span></a>
      <button type="button" class="web-pop-close" aria-label="Cerrar la web">${X}</button>
    </div>
    <div class="web-pop-frame"><p class="web-pop-wait">Cargando la web</p></div>`;
  document.body.append(dlg);
  marco = dlg.querySelector('.web-pop-frame');
  titulo = dlg.querySelector('.web-pop-title');
  enlace = dlg.querySelector('.web-pop-ext');
  dlg.querySelector('.web-pop-close').addEventListener('click', () => dlg.close());
  // Esc (con el foco en la barra) ya cierra el dialogo nativo; al cerrar por cualquier via se limpia aqui
  dlg.addEventListener('close', () => {
    marco.querySelector('iframe')?.remove();
    marco.classList.remove('listo');
    document.documentElement.classList.remove('web-abierta');
    if (history.state?.webPop) history.back();
    origen?.focus({ preventScroll: true });
  });
  addEventListener('popstate', () => { if (dlg.open) dlg.close(); });
}

export function abrirWeb({ url, title }, desde) {
  if (!dlg) crear();
  if (dlg.open) return;
  origen = desde;
  titulo.textContent = title;
  enlace.href = url;
  const f = document.createElement('iframe');
  f.src = url;
  f.title = title;
  f.allow = 'fullscreen; autoplay';
  f.addEventListener('load', () => marco.classList.add('listo'), { once: true });
  marco.append(f);
  document.documentElement.classList.add('web-abierta');
  dlg.showModal();
  history.pushState({ webPop: true }, '');
  // el foco va a la web para que el teclado y la rueda actuen dentro de ella desde el primer momento
  f.focus();
}
