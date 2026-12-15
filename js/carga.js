// Pantalla de carga: un orbe de manchas (MorphOrb) y el nombre, con una barra fina de progreso abajo.
// Es el momento de hacer lo pesado sin que se note: mientras se ve, la pagina descarga lo que necesita la
// seccion por la que se entra (la portada o la del enlace) y deja encajadas e iniciadas sus pantallas.
// - El orbe se dibuja en un hilo aparte (OffscreenCanvas en un Worker): el trabajo del hilo principal ya no
//   lo congela. Sin Worker, con movimiento reducido o en modo ligero, va un disco en CSS.
// - Cualquier modulo registra lo que la carga debe esperar con window.__cargaTarea(promesa, extra, larga).
//   Las tareas normales se esperan hasta el tope (4,5 s desde que se abrio la pagina); las extra, hasta 2,5 s;
//   las largas, hasta 4,6 s. Largas son la preparacion de toda la web (js/main.js: iniciar las secciones y
//   encajar todas las pantallas): en un equipo lento era trabajo de cientos de milisegundos que caia en mitad
//   del primer recorrido y lo trababa. Se aprovecha la carga para hacerlo, pero sin pasar de 5 s: sale como
//   tarde a los 4,6 s y, con el orbe recogiendose (0,38 s), a los 5 s ya no esta. Lo que no haya terminado
//   sigue despues, en ratos libres y por orden de cercania.
// - Dura al menos 0,9 s. Al terminar, el orbe se recoge y vuela al logo; window.__carga se resuelve y la
//   portada arranca su entrada.
// Es un script clasico, sin modulo, para que corra antes que main.js.
(function () {
  var d = document.documentElement;
  var root = document.querySelector('.loader');
  var ok, fin = new Promise(function (r) { ok = r; });
  window.__carga = fin;

  // ---------- Tareas que la carga espera ----------
  var tareas = [], hechas = 0, cambio = function () {};
  // EXTRA, MAX y MAXP cuentan desde que se abrio la pagina (ver Espera, abajo)
  var MIN = 900, EXTRA = 2500, MAX = 4500, MAXP = 4600;
  window.__cargaTarea = function (p, extra, larga) {
    if (!p || !p.then) return p;
    var t = { extra: !!extra, larga: !!larga, ok: false };
    tareas.push(t);
    cambio();
    var hecho = function () { if (!t.ok) { t.ok = true; hechas++; cambio(); } };
    p.then(hecho, hecho);
    // ninguna tarea retiene la carga mas de 8 s (las largas, hasta su tope) aunque su promesa no termine nunca
    setTimeout(hecho, larga ? MAXP : 8000);
    return p;
  };

  // Retrato: version ligera en movil y, si el navegador avisa de que no lo reproduce con fluidez
  // (VP9 con transparencia decodificado por software en un movil viejo), se queda la imagen fija.
  var video = document.querySelector('.hero-video');
  var movil = matchMedia('(max-width: 760px) and (orientation: portrait), (max-aspect-ratio: 4/5)').matches;
  if (video) {
    if (movil && video.dataset.srcM) video.src = video.dataset.srcM;
    var mc = navigator.mediaCapabilities;
    var fluido = mc && mc.decodingInfo ? mc.decodingInfo({ type: 'file', video: { contentType: 'video/webm; codecs="vp09.00.10.08"', width: movil ? 450 : 540, height: movil ? 800 : 960, bitrate: movil ? 700000 : 1200000, framerate: 24 } })
      .then(function (r) { return r.supported && r.smooth; }).catch(function () { return true; }) : Promise.resolve(true);
    // con enlace a una seccion la portada no se ve al entrar: su retrato no retiene la carga
    var verPortada = location.hash.length < 2;
    // entrando por una seccion el retrato no se descarga aqui: le quitaria conexion a lo que si se ve.
    // js/portada.js lo pone en la cola de carga, que lo pide por cercania como a los demas videos
    if (!verPortada) video.dataset.diferir = '1';
    var videoListo = fluido.then(function (s) {
      if (!s) { video.dataset.lento = '1'; return; }
      if (!verPortada) return;
      video.preload = 'auto';
      if (video.readyState >= 4) return;
      return new Promise(function (r) {
        video.addEventListener('canplaythrough', r, { once: true });
        video.addEventListener('error', r, { once: true });
      });
    });
    window.__cargaTarea(videoListo);
  }

  if (!root || d.classList.contains('quick')) { ok(); return; }
  // desde aqui el JS manda: se apaga el seguro de CSS (la carga se ocultaba sola a los 9 s)
  root.style.animation = 'none';
  d.classList.add('cargando');
  root.classList.add('ld-on');
  // el nombre espera a su fuente (precargada en index.html) para no cambiar de tamano a mitad; como tarde 1,5 s
  var fnt = function () { root.classList.add('ld-fnt'); };
  if (document.fonts && document.fonts.load) { document.fonts.load('800 48px "Bricolage Grotesque"', 'HASSIEL').then(fnt, fnt); setTimeout(fnt, 1500); } else fnt();
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var t0 = performance.now();

  // ---------- Barra de progreso ----------
  var barra = root.appendChild(document.createElement('i'));
  barra.className = 'ld-barra';
  barra.setAttribute('aria-hidden', 'true');
  var cargadaYa = false, fuentesYa = false, avance = 0;
  var progreso = function () {
    var total = tareas.length + 2, n = hechas + (cargadaYa ? 1 : 0) + (fuentesYa ? 1 : 0);
    // nunca llega al final antes de salir: el ultimo tramo lo pone la salida. Y nunca retrocede: una tarea
    // registrada tarde sube el total
    avance = Math.max(avance, Math.min(0.94, 0.06 + 0.88 * (n / total)));
    barra.style.transform = 'scaleX(' + avance.toFixed(3) + ')';
  };

  // ---------- Orbe ----------
  var cv = root.querySelector('.ld-orb');
  var worker = null, mueve = null;
  var puede = cv && !reduce && !d.classList.contains('ligero') && cv.transferControlToOffscreen && window.Worker;
  if (puede) {
    try {
      // con WebGL por software el orbe se calcula a menos resolucion (es difuso: no se nota) y en otro nucleo
      // la resolucion baja sola en el worker si el WebGL es por software
      var escala = Math.min(devicePixelRatio || 1, 1.5);
      window.__orbeT0 = performance.now();
      var off = cv.transferControlToOffscreen();
      worker = new Worker('js/orbe-worker.js');
      worker.onmessage = function (e) { if (e.data === 'sin-gl') root.classList.add('ld-sin-gl'); if (e.data && e.data.cuadros) window.__orbeCuadros = e.data.cuadros; if (e.data === 'pinta') {
        window.__orbeT = performance.now();
        // si el WebGL tarda (compilarlo en un equipo modesto llevaba 2,6 s) el cambio del disco al orbe caia a un
        // segundo de salir y se veia como un reinicio: pasado 1,2 s se queda el disco y el hilo del orbe se para
        if (listo || performance.now() - t0 > 1200) { root.classList.add('ld-tarde'); worker.postMessage({ fin: true }); worker = null; window.__orbeTarde = 1; }
        else root.classList.add('ld-gl');
      } };
      worker.onerror = function () { root.classList.add('ld-sin-gl'); };
      worker.postMessage({ canvas: off, px: cv.clientWidth || 200, escala: escala }, [off]);
      mueve = function (e) {
        if (!worker) return;
        var b = cv.getBoundingClientRect();
        worker.postMessage({ m: [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2] });
      };
      addEventListener('pointermove', mueve, { passive: true });
      addEventListener('resize', function () { if (worker) worker.postMessage({ px: cv.clientWidth }); });
    } catch (e) { worker = null; root.classList.add('ld-sin-gl'); }
  } else root.classList.add('ld-sin-gl');

  // ---------- Espera ----------
  // EXTRA, MAX y MAXP cuentan desde que se abrio la pagina (performance.now), no desde este script: con red
  // lenta el script llega tarde y la espera total se alargaba a 12 s. MIN si cuenta desde aqui: el orbe se ve 0,9 s
  var cargada = new Promise(function (r) { document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }); });
  cargada.then(function () { cargadaYa = true; progreso(); });
  // las hojas de fuentes ya no retienen el pintado: se espera a que esten puestas (load) y a la del nombre
  var fuentes = document.fonts ? cargada.then(function () {
    return Promise.all([document.fonts.load('800 48px "Bricolage Grotesque"').catch(function () {}), document.fonts.ready]);
  }) : Promise.resolve();
  fuentes.then(function () { fuentesYa = true; progreso(); });
  var listo = false;
  var mirar = function () {
    if (listo) return;
    var ahora = performance.now(), t = ahora - t0;
    if (t < MIN) return;
    if (ahora >= MAXP) return salir();
    var faltan = tareas.some(function (x) { return !x.ok && (x.larga || (ahora < MAX && (!x.extra || ahora < EXTRA))); });
    // pasado MAX solo retienen las largas (ni la pagina ni las fuentes)
    if (ahora >= MAX && !faltan) return salir();
    if (!cargadaYa || !fuentesYa) return;
    if (!faltan) salir();
  };
  cambio = function () { progreso(); mirar(); };
  progreso();
  Promise.all([cargada, fuentes]).then(mirar);
  var reloj = setInterval(mirar, 100);

  // ---------- Salida: el orbe se recoge y vuela al logo ----------
  function salir() {
    if (listo) return;
    listo = true;
    clearInterval(reloj);
    // medida para las pruebas: cuando empezo la carga, cuando salio y cuantas tareas quedaban
    window.__cargaT = [Math.round(t0), Math.round(performance.now()), tareas.filter(function (x) { return !x.ok; }).length, tareas.length];
    barra.style.transform = 'scaleX(1)';
    if (worker) worker.postMessage({ estado: 'listo' });
    var DUR = reduce ? 200 : 900;
    var logo = document.querySelector('.top .brand img');
    // vuela la caja (lleva el disco CSS o el lienzo del orbe)
    var caja = cv && (cv.closest('.ld-caja') || cv);
    var o = caja && caja.getBoundingClientRect();
    var l = logo && logo.getBoundingClientRect();
    setTimeout(function () {
      root.classList.add('ld-off');
      // la portada entra por debajo mientras el fondo se va (window.__carga)
      d.classList.remove('cargando');
      ok();
      if (caja && o && l && l.width && !reduce && caja.animate) {
        var dx = l.left + l.width / 2 - (o.left + o.width / 2), dy = l.top + l.height / 2 - (o.top + o.height / 2);
        var s = (l.width * 2.2) / o.width;
        caja.animate([
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: 'translate(' + dx * 0.25 + 'px,' + dy * 0.75 + 'px) scale(' + (0.5 + s * 0.5) + ')', opacity: 1, offset: 0.5 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', opacity: 0 },
        ], { duration: DUR, easing: 'cubic-bezier(0.49, -0.01, 0.09, 1)', fill: 'forwards' });
      }
      setTimeout(function () {
        if (mueve) removeEventListener('pointermove', mueve);
        if (worker) { worker.postMessage({ fin: true }); worker = null; }
        root.remove();
      }, DUR + 450);
    }, reduce ? 0 : 380);
  }
})();
