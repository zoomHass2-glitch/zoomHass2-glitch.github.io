// Pantalla de carga de la tienda: la misma mecanica que la del portafolio (js/carga.js de hassielestilo.com),
// con los colores del estudio blanco y de las tres chaquetas.
// - Un orbe de manchas dibujado en un hilo aparte (OffscreenCanvas en un Worker, orbe-worker.js); sin Worker,
//   con movimiento reducido o sin WebGL, un disco en CSS.
// - La pagina registra lo que hay que tener listo con window.__cargaTarea(promesa). La tienda registra la
//   intro (video y cuarto) y el armario entero (cuarto y prendas), decodificados, y avisa con
//   window.__cargaMontada() cuando ya los ha registrado todos: hasta entonces la carga no sale.
// - Dura al menos 0,9 s (0,3 s si ya se vio en esta sesion) y como mucho 20 s. Al salir, el orbe se recoge
//   hacia el espejo del centro, window.__carga se resuelve y la intro arranca.
// Es un script clasico, sin modulo, para que corra antes que la aplicacion.
(function () {
  var root = document.querySelector('.tc-carga');
  var ok, fin = new Promise(function (r) { ok = r; });
  window.__carga = fin;

  var tareas = [], hechas = 0, cambio = function () {};
  window.__cargaTarea = function (p) {
    if (!p || !p.then) return p;
    var t = { ok: false };
    tareas.push(t);
    cambio();
    var hecho = function () { if (!t.ok) { t.ok = true; hechas++; cambio(); } };
    p.then(hecho, hecho);
    // ninguna tarea retiene la carga mas de 15 s aunque su promesa no termine nunca
    setTimeout(hecho, 15000);
    return p;
  };
  var montada = false;
  window.__cargaMontada = function () { montada = true; cambio(); };

  if (!root) { ok(); return; }
  var visto = false;
  try { visto = sessionStorage.getItem('tc-visto') === '1'; sessionStorage.setItem('tc-visto', '1'); } catch (e) {}
  root.classList.add('ld-on');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var t0 = performance.now();

  // ---------- Barra de progreso ----------
  var barra = root.appendChild(document.createElement('i'));
  barra.className = 'tc-barra';
  barra.setAttribute('aria-hidden', 'true');
  var cargadaYa = false, fuentesYa = false;
  var progreso = function () {
    var total = tareas.length + 3, n = hechas + (cargadaYa ? 1 : 0) + (fuentesYa ? 1 : 0) + (montada ? 1 : 0);
    // nunca llega al final antes de salir: el ultimo tramo lo pone la salida
    barra.style.transform = 'scaleX(' + Math.min(0.94, 0.06 + 0.88 * (n / total)).toFixed(3) + ')';
  };

  // ---------- Orbe ----------
  var cv = root.querySelector('.tc-orbe');
  var worker = null, mueve = null;
  var puede = cv && !reduce && cv.transferControlToOffscreen && window.Worker;
  if (puede) {
    try {
      var off = cv.transferControlToOffscreen();
      worker = new Worker(root.dataset.worker);
      worker.onmessage = function (e) { if (e.data === 'sin-gl') root.classList.add('ld-sin-gl'); if (e.data === 'pinta') root.classList.add('ld-gl'); };
      worker.onerror = function () { root.classList.add('ld-sin-gl'); };
      // grafito (negro), salvia (verde), lavanda y un blanco lavanda en el centro
      worker.postMessage({ canvas: off, px: cv.clientWidth || 200, escala: Math.min(devicePixelRatio || 1, 1.5),
        col: [0.114, 0.118, 0.133, 0.365, 0.42, 0.31, 0.725, 0.714, 0.812, 0.95, 0.94, 0.98] }, [off]);
      mueve = function (e) {
        var b = cv.getBoundingClientRect();
        worker.postMessage({ m: [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2] });
      };
      addEventListener('pointermove', mueve, { passive: true });
    } catch (e) { worker = null; root.classList.add('ld-sin-gl'); }
  } else root.classList.add('ld-sin-gl');

  // ---------- Espera ----------
  var MIN = visto ? 300 : 900, MAX = 20000;
  var cargada = new Promise(function (r) { document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }); });
  cargada.then(function () { cargadaYa = true; progreso(); });
  var fuentes = document.fonts ? cargada.then(function () { return document.fonts.ready; }) : Promise.resolve();
  fuentes.then(function () { fuentesYa = true; progreso(); });
  var listo = false;
  var mirar = function () {
    if (listo) return;
    var ahora = performance.now();
    if (ahora - t0 < MIN) return;
    if (ahora >= MAX) return salir();
    if (!cargadaYa || !fuentesYa || !montada) return;
    if (!tareas.some(function (x) { return !x.ok; })) salir();
  };
  cambio = function () { progreso(); mirar(); };
  progreso();
  var reloj = setInterval(mirar, 100);

  // ---------- Salida: el orbe se recoge hacia el espejo ----------
  function salir() {
    if (listo) return;
    listo = true;
    clearInterval(reloj);
    // medida para las pruebas: cuando empezo, cuando salio y cuantas tareas quedaban sin terminar
    window.__cargaT = [Math.round(t0), Math.round(performance.now()), tareas.filter(function (x) { return !x.ok; }).length, tareas.length];
    barra.style.transform = 'scaleX(1)';
    if (worker) worker.postMessage({ estado: 'listo' });
    var DUR = reduce ? 200 : 800;
    var caja = cv && (cv.closest('.tc-caja') || cv);
    setTimeout(function () {
      root.classList.add('ld-off');
      ok();
      if (caja && caja.animate && !reduce) {
        caja.animate([
          { transform: 'scale(1)', opacity: 1 },
          { transform: 'scale(0.18)', opacity: 0 },
        ], { duration: DUR, easing: 'cubic-bezier(0.49, -0.01, 0.09, 1)', fill: 'forwards' });
      }
      setTimeout(function () {
        if (mueve) removeEventListener('pointermove', mueve);
        if (worker) { worker.postMessage({ fin: true }); worker = null; }
        root.remove();
      }, DUR + 450);
    }, reduce ? 0 : 300);
  }
})();
