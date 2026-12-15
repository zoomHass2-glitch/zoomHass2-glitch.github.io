// Cabecera 04: Surface Studio 2 (render de Blender, 60 fotogramas con la pantalla recortada) que pasa de su
// pose a llenar la ventana con el scroll. En la pantalla, una maqueta de Premiere Pro que reproduce de verdad
// assets/video/s4/edicion.mp4: solo se puede pausar, reanudar y mover el cabezal por la linea de tiempo.
// Los cortes y la onda de audio salen del propio video (js/edicion-datos.js). La maqueta mide 1500 x 1000
// (3:2, como la pantalla) y se coloca con una homografia sobre las esquinas medidas en cada fotograma.
import { EDICION } from './edicion-datos.js';
import { QUADS_S4 } from './surface4-quads.js';
import { alAcercarse, raizScroll, esperaMedia } from './cerca.js';

const RW = 1600, RH = 900, N = 60;
const PW = 1500, PH = 1000;
const FPS = EDICION.fps;

export function homografia(w, h, q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map(v => +v.toFixed(7)).join(',')})`;
}

const tc = t => {
  const f = Math.max(0, Math.round(t * FPS));
  const p = n => String(n).padStart(2, '0');
  return `00:${p(Math.floor(f / FPS / 60))}:${p(Math.floor(f / FPS) % 60)}:${p(f % FPS)}`;
};

const ICO = {
  play: '<path d="M8 5v14l11-7z"/>',
  pausa: '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>',
};
const svg = (d, c = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${c}">${d}</svg>`;

/* ---------- la maqueta ---------- */
function maqueta() {
  const el = document.createElement('div');
  el.className = 'pr';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Maqueta de Premiere Pro con el vídeo del etalonaje morado: se puede pausar y mover el cabezal');
  const C = EDICION.cortes, D = EDICION.dur;
  const clips = C.map((a, i) => ({ a, b: C[i + 1] ?? D, i }));
  const pct = t => (100 * t / D).toFixed(4) + '%';
  const nombre = i => `A0${String(12 + i).padStart(2, '0')}_C0${String(3 + (i * 7) % 40).padStart(2, '0')}.mov`;
  const v1 = clips.map(c => `<div class="pr-clip" style="left:${pct(c.a)};width:${pct(c.b - c.a)};--th:${-48 * c.i}px"><span>${nombre(c.i)}</span></div>`).join('');
  const regla = Array.from({ length: Math.floor(D / 2) + 1 }, (_, k) => `<i style="left:${pct(k * 2)}"><b>${tc(k * 2).slice(3, 8)}</b></i>`).join('');
  const bins = clips.slice(0, 9).map(c => `<li><i style="--th:${-48 * c.i}px"></i><span>${nombre(c.i)}</span></li>`).join('');
  el.innerHTML = `
  <div class="pr-win">Adobe Premiere Pro 2026 - C:\\Proyectos\\etalonaje_morado.prproj</div>
  <div class="pr-top"><span class="pr-logo">Pr</span><nav><span>Importar</span><span class="on">Editar</span><span>Exportar</span></nav><span class="pr-doc">etalonaje_morado - Editado</span></div>
  <div class="pr-proj pr-pan"><p class="pr-tab">Proyecto: etalonaje_morado</p><ul class="pr-bins">${bins}</ul></div>
  <div class="pr-mon pr-pan">
    <p class="pr-tab">Programa: Secuencia 01</p>
    <div class="pr-vista"><video muted playsinline loop preload="metadata" data-src="assets/video/s4/edicion.mp4" data-poster="assets/video/s4/edicion.webp"></video><p class="pr-clipn"></p></div>
    <div class="pr-mbar"><b class="pr-tc">00:00:00:00</b><span>Ajustar</span><span>Completa</span><em>${tc(D)}</em></div>
    <div class="pr-mini"><i class="pr-mini-h"></i></div>
    <div class="pr-trans"><i></i><i></i><i></i><i></i><button type="button" class="pr-play" aria-label="Pausar">${svg(ICO.pausa)}</button><i></i><i></i><i></i><i></i></div>
  </div>
  <div class="pr-tools pr-pan">${'<i></i>'.repeat(9)}</div>
  <div class="pr-tl pr-pan">
    <p class="pr-tab">Secuencia 01</p>
    <b class="pr-tc pr-tc--tl">00:00:00:00</b>
    <div class="pr-heads"><p>V3</p><p>V2</p><p class="v1">V1</p><p class="a1">A1</p><p>A2</p><p>Mezcla</p></div>
    <div class="pr-pista">
      <div class="pr-regla">${regla}</div>
      <div class="pr-t v3"></div>
      <div class="pr-t v2"><div class="pr-clip pr-clip--logo" style="left:${pct(C[C.length - 1])};width:${pct(D - C[C.length - 1])}"><span>logo_H.png</span></div></div>
      <div class="pr-t v1">${v1}</div>
      <div class="pr-t a1"><div class="pr-clip pr-clip--a" style="left:0;width:100%"><canvas class="pr-onda" width="1240" height="52"></canvas></div></div>
      <div class="pr-t a2"></div>
      <div class="pr-t mx"></div>
      <i class="pr-cab"><b></b></i>
      <div class="pr-arr" aria-label="Línea de tiempo: arrastra para mover el cabezal" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="${D}" aria-valuenow="0"></div>
    </div>
  </div>
  <div class="pr-vu pr-pan"><i></i><i></i></div>
  <div class="pr-bar"><span>Haz clic en el visor o en el botón para pausar; arrastra en la línea de tiempo.</span></div>
  <div class="pr-task">${'<i></i>'.repeat(5)}<i class="pr-task-pr">Pr</i><time>9:41</time></div>`;
  return el;
}

function dibujarOnda(cv) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, P = EDICION.picos;
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(190, 255, 220, 0.85)';
  for (let x = 0; x < w; x++) {
    const v = P[Math.min(P.length - 1, Math.floor(x / w * P.length))] / 99;
    const a = Math.max(1, v * (h / 2 - 3));
    g.fillRect(x, h / 2 - a, 1, a * 2);
  }
}


/* ---------- el reproductor: solo pausa y cabezal ---------- */
function reproductor(el, reduce) {
  const v = el.querySelector('video');
  const D = EDICION.dur, C = EDICION.cortes;
  const tcs = el.querySelectorAll('.pr-tc');
  const cab = el.querySelector('.pr-cab'), mini = el.querySelector('.pr-mini-h');
  const arr = el.querySelector('.pr-arr'), pista = el.querySelector('.pr-pista');
  const btn = el.querySelector('.pr-play'), clipn = el.querySelector('.pr-clipn');
  const vu = [...el.querySelectorAll('.pr-vu i')];
  const clipsEl = [...el.querySelectorAll('.pr-t.v1 .pr-clip')];
  let visible = false, quiere = !reduce.matches, arrastrando = false, ultimoClip = -1, tVista = -1;

  const clipEn = t => { let i = C.length - 1; while (i > 0 && C[i] > t) i--; return i; };
  // anchos de la pista y de la minilinea, medidos solo al cambiar de tamano: leerlos en cada imagen,
  // tras escribir el cabezal, forzaba un recalculo de la pagina por fotograma
  let anchoP = pista.clientWidth, anchoM = mini.parentNode.clientWidth;
  const ro4 = new ResizeObserver(() => { anchoP = pista.clientWidth; anchoM = mini.parentNode.clientWidth; tVista = -1; });
  ro4.observe(pista); ro4.observe(mini.parentNode);
  const pintar = t => {
    if (Math.abs(t - tVista) < 0.5 / FPS) return;
    tVista = t;
    const k = Math.min(1, t / D);
    const txt = tc(t);
    for (const n of tcs) n.textContent = txt;
    cab.style.transform = `translateX(${(k * anchoP).toFixed(1)}px)`;
    mini.style.transform = `translateX(${(k * anchoM).toFixed(1)}px)`;
    arr.setAttribute('aria-valuenow', t.toFixed(1));
    const i = clipEn(t);
    if (i !== ultimoClip) {
      clipsEl[ultimoClip]?.classList.remove('on');
      clipsEl[i]?.classList.add('on');
      clipn.textContent = clipsEl[i]?.textContent || '';
      ultimoClip = i;
    }
    const p = EDICION.picos[Math.min(EDICION.picos.length - 1, Math.floor(t * 20))] / 99;
    vu[0].style.transform = `scaleY(${(0.08 + p * 0.9).toFixed(3)})`;
    vu[1].style.transform = `scaleY(${(0.08 + p * 0.84).toFixed(3)})`;
  };

  // el cabezal sigue al video fotograma a fotograma (requestVideoFrameCallback) y no hay bucle propio
  const porFotograma = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
  let raf = 0;
  const seguir = () => {
    if (porFotograma) v.requestVideoFrameCallback((_, m) => { if (!arrastrando) pintar(m.mediaTime); if (!v.paused) seguir(); });
    else { cancelAnimationFrame(raf); const f = () => { if (!arrastrando) pintar(v.currentTime); if (!v.paused) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); }
  };
  v.addEventListener('play', () => { seguir(); btn.innerHTML = svg(ICO.pausa); btn.setAttribute('aria-label', 'Pausar'); });
  v.addEventListener('pause', () => { btn.innerHTML = svg(ICO.play); btn.setAttribute('aria-label', 'Reproducir'); });
  v.addEventListener('seeked', () => { if (!arrastrando) pintar(v.currentTime); });

  const cargar = () => { if (!v.src) { v.poster = v.dataset.poster; v.src = v.dataset.src; v.preload = 'auto'; } return esperaMedia(v); };
  const decidir = () => {
    if (visible && quiere) { cargar(); v.play().catch(() => {}); }
    else if (!v.paused) v.pause();
  };
  const alternar = () => { quiere = v.paused; decidir(); if (!quiere) v.pause(); };
  btn.addEventListener('click', e => { e.stopPropagation(); alternar(); });
  el.querySelector('.pr-vista').addEventListener('click', alternar);

  // Arrastre: una sola busqueda en vuelo; mientras dura, la ultima posicion pedida espera su turno. Al
  // arrastrar se usa fastSeek (fotograma clave, cada medio segundo en este video) y al soltar, el tiempo exacto.
  let enVuelo = false, pendiente = null, reanudar = false;
  const buscar = (t, exacto) => {
    if (enVuelo) { pendiente = [t, exacto]; return; }
    enVuelo = true;
    if (!exacto && v.fastSeek) v.fastSeek(t); else v.currentTime = t;
  };
  v.addEventListener('seeked', () => {
    enVuelo = false;
    if (pendiente) { const [t, e] = pendiente; pendiente = null; buscar(t, e); }
  });
  // offsetX llega en pixeles con el zoom de la caja aplicado; clientWidth no
  const tiempo = e => Math.max(0, Math.min(D - 0.001, (e.offsetX / (arr.clientWidth * (arr.currentCSSZoom || 1))) * D));
  arr.addEventListener('pointerdown', e => {
    e.preventDefault();
    cargar();
    arr.setPointerCapture(e.pointerId);
    arrastrando = true;
    reanudar = !v.paused;
    v.pause();
    const t = tiempo(e);
    tVista = -1;
    pintar(t);
    buscar(t, false);
  });
  arr.addEventListener('pointermove', e => {
    if (!arrastrando) return;
    const t = tiempo(e);
    pintar(t);
    buscar(t, false);
  });
  const soltar = e => {
    if (!arrastrando) return;
    arrastrando = false;
    const t = tiempo(e);
    pintar(t);
    buscar(t, true);
    if (reanudar && quiere) v.play().catch(() => {});
  };
  arr.addEventListener('pointerup', soltar);
  arr.addEventListener('pointercancel', soltar);
  arr.addEventListener('keydown', e => {
    const d = { ArrowLeft: -1 / FPS, ArrowRight: 1 / FPS, PageDown: 1, PageUp: -1 }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    cargar();
    const t = Math.max(0, Math.min(D - 0.001, v.currentTime + (e.shiftKey ? d * 10 : d)));
    pintar(t);
    buscar(t, true);
  });

  dibujarOnda(el.querySelector('.pr-onda'));
  pintar(0);
  btn.innerHTML = svg(quiere ? ICO.pausa : ICO.play);
  return { visible: on => { visible = on; decidir(); }, cargar };
}

/* ---------- escenario: fotogramas, homografia y scroll ---------- */
export function surface4(head, reduce) {
  if (!head || !QUADS_S4) return;
  const tira = head.closest('.tira');
  head.dataset.zona = '';
  head.dataset.grow = 'no';
  const st = document.createElement('div');
  st.className = 's4-escena';
  st.setAttribute('aria-hidden', 'false');
  st.innerHTML = '<div class="s4-pr"></div><canvas class="s4-cv" aria-hidden="true"></canvas><i class="s4-sombra" aria-hidden="true"></i>';
  head.insertBefore(st, head.querySelector(':scope > .scr-in'));
  const pr = maqueta();
  // la maqueta se maqueta a 1500 x 1000 pero se rasteriza a la mitad (zoom .5 dentro de una caja de 750 x 500):
  // sin GPU, la capa en perspectiva cuesta la mitad de fotograma y el texto sigue legible
  const caja = document.createElement('div');
  caja.className = 'pr-caja';
  caja.append(pr);
  // fondo negro con la forma de la pantalla del fotograma, debajo de la maqueta
  const negro = document.createElement('i');
  negro.className = 's4-negro';
  st.querySelector('.s4-pr').append(negro, caja);
  const cv = st.querySelector('.s4-cv'), g = cv.getContext('2d');
  const rep = reproductor(pr, reduce);

  const imgs = new Array(N);
  let listos = 0, f = -1, fPintado = -2, W = 0, H = 0, esc = 1, ox = 0, oy = 0;
  // encaje final: T es la parte visible de la pantalla del ultimo fotograma (en escritorio, la ventana entera)
  // y k0 el primer fotograma cuya pantalla ya cubre T; desde ahi la maqueta se funde hacia T y su ancho pasa
  // de 3:2 a la proporcion de T, asi a pantalla completa se ve la ventana de Premiere entera y sin recortes
  let T = null, k0 = N - 8, anchoT = PW;
  // en vertical la pose se encuadra de cerca (el Surface centrado y casi a todo el ancho) y el encuadre va
  // pasando, fotograma a fotograma, al del final (el render ajustado al ancho); en horizontal es siempre el mismo
  let vertical = false, e0 = 1, x0p = 0, y0p = 0;
  const encuadre = i => {
    if (!vertical) return [esc, ox, oy];
    const u = i / (N - 1), s = u * u * (3 - 2 * u);
    return [e0 + (esc - e0) * s, x0p + (ox - x0p) * s, y0p + (oy - y0p) * s];
  };
  const enPantalla = i => { const [e, x0, y0] = encuadre(i); return QUADS_S4[i].map(([x, y]) => [x0 + x * e, y0 + y * e]); };
  // cada fotograma se guarda comprimido (Blob, unos 18 KB): se decodifica a mapa de bits solo cerca del actual
  // y desde el Blob, que el navegador decodifica fuera del hilo principal (desde un <img> lo hacia en el)
  // prioridad alta: con internet real compartian el ancho de banda con los videos y algunos tardaban 2 s
  // Un fetch abierto al irse de la pagina impide guardarla en la cache de ida y vuelta (al volver con Atras se
  // recargaba entera, con la carga y el scroll arriba): al irse se cancelan y al volver se piden los que falten
  let corte = new AbortController();
  const cargar = i => (imgs[i] ? Promise.resolve() : fetch(`assets/img/s4/f${String(i).padStart(2, '0')}.webp`, { priority: 'high', signal: corte.signal })
    .then(r => (r.ok ? r.blob() : null)).then(b => { if (b && !imgs[i]) { imgs[i] = b; listos++; if (vista) prepararMapas(centroB); } }, () => {}));
  addEventListener('pagehide', () => corte.abort());
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    corte = new AbortController();
    if (precargado) cola.forEach(i => cargar(i).then(() => { if (vista) poner(true); }));
  });
  // de grueso a fino: la pose y el final, luego la mitad, los cuartos, los octavos... Asi, aunque falten
  // fotogramas, el mas cercano cargado nunca esta lejos y la animacion no salta de golpe. Cuatro a la vez.
  const cola = [0, N - 1];
  for (let paso = N - 1; paso > 1; paso = Math.ceil(paso / 2)) {
    for (let k = Math.round(paso / 2); k < N; k += paso) if (!cola.includes(k)) cola.push(k);
  }
  for (let k = 0; k < N; k++) if (!cola.includes(k)) cola.push(k);
  let precargado = false;
  const precargar = async () => {
    if (precargado) return;
    precargado = true;
    await Promise.all(cola.slice(0, 2).map(cargar));
    poner(true);
    // el resto, todos pedidos a la vez (HTTP/2 los lleva por una sola conexion), en el orden de grueso a fino
    await Promise.all(cola.slice(2).map(i => cargar(i).then(() => { if (vista) poner(true); })));
    prepararBaja();
  };

  const medir = () => {
    W = st.clientWidth;
    H = st.clientHeight;
    // escritorio: el render cubre la ventana; en vertical se ajusta al ancho
    vertical = W / H < 1;
    esc = vertical ? W / RW : Math.max(W / RW, H / RH);
    // pose en vertical: la caja del Surface en el fotograma 0 (pantalla y pie) va de x 782 a 1380 y de y 32 a 800
    e0 = Math.min(0.92 * W / 600, 0.5 * H / 770);
    x0p = W / 2 - 1081 * e0;
    y0p = H * 0.6 - 416 * e0;
    // el lienzo no pasa de la resolucion de los fotogramas (1600 x 900): mas pixeles solo serian reescalado
    const dpr = Math.max(1, Math.min(devicePixelRatio || 1, 1.5, 1 / Math.max(esc, vertical ? e0 : 0)));
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    ox = (W - RW * esc) / 2;
    oy = W / H < 1 ? H * 0.5 - RH * esc * 0.5 : (H - RH * esc) / 2;
    const qf = enPantalla(N - 1);
    const x0 = Math.max(0, Math.min(...qf.map(p => p[0]))), x1 = Math.min(W, Math.max(...qf.map(p => p[0])));
    const y0 = Math.max(0, Math.min(...qf.map(p => p[1]))), y1 = Math.min(H, Math.max(...qf.map(p => p[1])));
    T = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    anchoT = Math.round(PH * (x1 - x0) / (y1 - y0));
    k0 = N - 8;
    for (let i = 0; i < N - 1; i++) {
      const q = enPantalla(i);
      if (Math.max(q[0][0], q[3][0]) <= x0 && Math.min(q[1][0], q[2][0]) >= x1 && Math.max(q[0][1], q[1][1]) <= y0 && Math.min(q[2][1], q[3][1]) >= y1) { k0 = i; break; }
    }
    k0 = Math.min(k0, N - 2);
    fPintado = -2;
  };

  const zonaLarga = () => head.offsetHeight - st.offsetHeight;
  const progreso = () => {
    const z = zonaLarga() * 0.86;
    return z > 0 ? Math.max(0, Math.min(1, (tira.scrollTop - head.offsetTop) / z)) : 0;
  };
  let anchoPr = PW;
  /* fotogramas ya decodificados (ImageBitmap) solo alrededor del actual. Dibujar el <img> en el lienzo obligaba
     al navegador a decodificar el WebP en cada dibujo: los 60 decodificados (345 MB) no le caben en la cache y
     medido eran 5,8 s de decodificacion en 6,6 s de recorrido. Con mapas de bits cerca del actual (unos 100 MB)
     el dibujo es una copia; se piden por delante en segundo plano y los lejanos se liberan */
  // se decodifican dos a la vez como mucho y siempre el que falte mas cerca del pedido: pedirlos todos de golpe
  // los ponia en cola por orden de llegada (unos 25 ms cada uno) y, bajando rapido, el navegador gastaba 1,6 s en
  // fotogramas ya pasados mientras el dibujo se quedaba atras y la maqueta seguia al scroll (se desfasaban)
  const RB = 8, MAXD = 2, bmp = new Array(N), pidiendoB = new Set();
  let centroB = 0, quiere = -1;
  const siguiente = () => {
    if (typeof createImageBitmap !== 'function') return;
    while (pidiendoB.size < MAXD) {
      let i = -1;
      for (let d = 0; d <= RB && i < 0; d++) for (const k of [centroB + d, centroB - d]) if (k >= 0 && k < N && !bmp[k] && imgs[k] && !pidiendoB.has(k)) { i = k; break; }
      if (i < 0) return;
      pidiendoB.add(i);
      createImageBitmap(imgs[i]).then(b => {
        if (Math.abs(i - centroB) > RB + 4) { b.close(); return; }
        bmp[i] = b;
        // se repinta si este queda mas cerca del pedido que el que hay dibujado
        if (vista && (fPintado < 0 || Math.abs(i - quiere) < Math.abs(fPintado - quiere) || (i === fPintado && pintadoBaja))) poner(true);
      }, () => {}).finally(() => { pidiendoB.delete(i); siguiente(); });
    }
  };
  // copia pequena (640 px de ancho, unos 0,9 MB cada una) de los 60 fotogramas, decodificada una vez tras la carga:
  // si el nitido aun no esta (bajando rapido), se dibuja esta del mismo fotograma y no se queda atras el dibujo
  const baja = new Array(N);
  let pintadoBaja = false, conBaja = false;
  const prepararBaja = async () => {
    if (conBaja || typeof createImageBitmap !== 'function') return;
    conBaja = true;
    for (const k of cola) {
      if (!imgs[k]) await cargar(k);
      if (!imgs[k] || baja[k]) continue;
      try { baja[k] = await createImageBitmap(imgs[k], { resizeWidth: 640, resizeQuality: 'medium' }); } catch (e) { continue; }
      if (vista && fPintado !== quiere && Math.abs(k - quiere) < Math.abs(fPintado - quiere)) poner(true);
    }
  };
  const prepararMapas = c => {
    centroB = c;
    for (let k = 0; k < N; k++) if (bmp[k] && Math.abs(k - c) > RB + 4) { bmp[k].close(); bmp[k] = null; }
    siguiente();
  };
  const poner = (forzar = false) => {
    const p = reduce.matches ? 0 : progreso();
    // el fotograma mas cercano que ya este cargado
    const fl = p * (N - 1);
    let i = Math.round(fl);
    if (!imgs[i]) { let d = 1; while (d < N && !imgs[i - d] && !imgs[i + d]) d++; i = imgs[i - d] ? i - d : imgs[i + d] ? i + d : -1; }
    if (i < 0) return;
    // en el encaje final la maqueta sigue al scroll continuo (no a saltos de fotograma): se recoloca aunque el
    // fotograma no cambie
    const enEncaje = T && fl > desde();
    // la maqueta va con el fotograma dibujado: si el dibujo va por detras del scroll, el encaje usa ese fotograma
    const flDe = k => (Math.abs(fl - k) <= 1 ? fl : k);
    quiere = i;
    prepararMapas(i);
    // si el mapa de bits de i aun no esta, se dibuja el mas cercano que si este (sin decodificar en el dibujo)
    let j = i;
    const hay = k => bmp[k] || baja[k];
    if (!hay(i)) { for (let d = 1; d < N; d++) { if (hay(i - d)) { j = i - d; break; } if (hay(i + d)) { j = i + d; break; } } }
    // sin ningun mapa de bits cerca todavia se deja lo dibujado: llegara en unos milisegundos y repintara
    if (!hay(j)) { if (enEncaje || encajado) { const k = fPintado < 0 ? i : fPintado; colocarPr(k, flDe(k)); } return; }
    const fuente = bmp[j] || baja[j];
    if (j === fPintado && !forzar && !(pintadoBaja && bmp[j])) { if (enEncaje || encajado) colocarPr(j, flDe(j)); return; }
    fPintado = j;
    pintadoBaja = !bmp[j];
    i = j;
    g.clearRect(0, 0, W, H);
    const [e, ex, ey] = encuadre(i);
    g.drawImage(fuente, ex, ey, RW * e, RH * e);
    // en vertical el borde de arriba y el de abajo del render caen dentro de la ventana: se difuminan para
    // que el pie no quede cortado en seco
    if (vertical) {
      const b = Math.min(64, RH * e * 0.18), y1 = ey + RH * e;
      g.globalCompositeOperation = 'destination-out';
      let gr = g.createLinearGradient(0, y1 - b, 0, y1);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = gr; g.fillRect(0, y1 - b, W, b + 1);
      gr = g.createLinearGradient(0, ey, 0, ey + b);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, ey - 1, W, b + 1);
      g.globalCompositeOperation = 'source-over';
    }
    colocarPr(i, flDe(i));
    st.classList.toggle('lleno', i === N - 1);
    tapar();
  };
  // la maqueta va en la pantalla del fotograma hasta k0 (el primero cuya pantalla ya cubre la ventana T). Desde ahi
  // se funde desde la pantalla de k0, fija, hasta T: con la de cada fotograma la ventana seguia creciendo con la
  // camara (se salia por arriba y por abajo) y luego se encogia de golpe. Como la pantalla de k0 ya cubre T y la
  // fusion va de ella a T, la maqueta cubre siempre toda la ventana y nunca se ve el hueco del render
  // el ajuste empieza diez fotogramas antes de k0 y sigue al scroll continuo: la maqueta pasa de la pantalla del
  // fotograma a T y de 3:2 a la proporcion de T. Lo que la maqueta no cubre de la pantalla lo pone el negro (como
  // un monitor con bandas); lo que sobra lo tapa el marco del render. En el ultimo fotograma la pantalla ya cubre
  // la ventana, asi que a pantalla completa no queda ni negro ni marco
  let encajado = false, cubre = false;
  const desde = () => Math.max(0, k0 - 10);
  function colocarPr(i, fl) {
    let q = enPantalla(i), pw = PW;
    negro.style.transform = homografia(100, 100, q);
    const kA = desde();
    encajado = !!T && fl > kA;
    if (encajado) {
      const u = Math.min(1, (fl - kA) / (N - 1 - kA)), s = u * u * (3 - 2 * u);
      q = q.map(([x, y], j) => [x + (T[j][0] - x) * s, y + (T[j][1] - y) * s]);
      // la pantalla del render sigue creciendo con la camara y la mezcla la dejaba pasar de la ventana (se
      // cortaba la barra de titulo) para luego encogerla hasta T: cada esquina se sujeta a T, asi la maqueta
      // nunca rebasa la ventana y llega a T sin retroceder
      const [[tx0, ty0], [tx1], , [, ty1]] = [T[0], T[1], T[2], T[3]];
      q = q.map(([x, y], j) => [j === 0 || j === 3 ? Math.max(x, tx0) : Math.min(x, tx1), j < 2 ? Math.max(y, ty0) : Math.min(y, ty1)]);
      cubre = q.every(([x, y], j) => Math.abs(x - T[j][0]) < 8 && Math.abs(y - T[j][1]) < 8);
      pw = Math.round(PW + (anchoT - PW) * s);
    }
    else cubre = false;
    if (pw !== anchoPr) { anchoPr = pw; pr.style.width = pw + 'px'; caja.style.width = pw / 2 + 'px'; }
    caja.style.transform = homografia(pw / 2, PH / 2, q);
  }

  /* scroll suave solo dentro de la zona: la rueda se acumula en un objetivo y la tira lo sigue con una
     interpolacion por fotograma; fuera de la zona la rueda vuelve a ser la del navegador y la del deck */
  // la interpolacion va por tiempo, no por fotograma: con 0,14 por fotograma, a 20 fps tardaba tres veces mas en
  // llegar que a 60 y se sentia pegajosa. Constante de 110 ms (lo mismo que 0,14 por fotograma a 60 fps)
  let objetivo = null, rafS = 0, tS = 0;
  const dentro = y => y >= head.offsetTop - 1 && y <= head.offsetTop + zonaLarga() + 1;
  const parar = () => { if (rafS) cancelAnimationFrame(rafS); rafS = 0; objetivo = null; tS = 0; };
  const paso = now => {
    const y = tira.scrollTop, d = objetivo - y;
    if (Math.abs(d) < 0.6) { tira.scrollTop = objetivo; objetivo = null; rafS = 0; tS = 0; return; }
    const dt = tS ? Math.min(100, now - tS) : 16.7;
    tS = now;
    tira.scrollTop = y + d * (1 - Math.exp(-dt / 110));
    rafS = requestAnimationFrame(paso);
  };
  addEventListener('wheel', e => {
    // una rueda que no se gestiona aqui cancela el objetivo pendiente: si no, la interpolacion tiraria de
    // vuelta contra el scroll nativo y la pagina quedaria clavada
    // la rueda sobre el menu lateral es del menu (js/menu.js): mueve su tira, no la pagina
    if (e.target.closest?.('.menu-lado')) return;
    if (reduce.matches || e.ctrlKey || e.metaKey || !tira || !tira.classList.contains('is-on')) { parar(); return; }
    // un objetivo pendiente que ya salio de la zona se abandona y decide la posicion real: si no, la
    // interpolacion seguiria tirando hacia el y pelearia con la rueda nativa
    let desde = objetivo ?? tira.scrollTop;
    if (!dentro(desde)) { parar(); desde = tira.scrollTop; }
    if (!dentro(desde)) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    e.preventDefault();
    e.stopImmediatePropagation();
    objetivo = Math.max(0, Math.min(tira.scrollHeight - tira.clientHeight, desde + dy));
    if (!rafS) rafS = requestAnimationFrame(paso);
  }, { capture: true, passive: false });
  // cualquier otro desplazamiento (teclado, barra, tactil, el deck) cancela el objetivo pendiente
  for (const ev of ['keydown', 'touchstart', 'pointerdown']) addEventListener(ev, parar, { passive: true });

  let vista = false, tapa = false;
  // a pantalla completa (la maqueta ya ocupa toda la ventana T y la escena sigue fija arriba) el logo y el contador de la web se
  // apartan para no tapar la barra de menus ni el reloj de la maqueta
  function tapar() {
    const y = tira.scrollTop - head.offsetTop;
    const t = vista && cubre && y >= 0 && y <= zonaLarga() + 1;
    if (t !== tapa) { tapa = t; document.documentElement.classList.toggle('s4-lleno', t); }
  }
  // un repintado por fotograma de pantalla como mucho: en un televisor el scroll dispara mas eventos de los que pinta
  let rafP = 0;
  tira?.addEventListener('scroll', () => { if (!rafP) rafP = requestAnimationFrame(() => { rafP = 0; if (vista) poner(); tapar(); }); }, { passive: true });
  new IntersectionObserver(([e]) => {
    vista = e.isIntersecting;
    rep.visible(vista);
    if (vista) { precargar(); poner(true); }
    tapar();
  }, { root: raizScroll(head), rootMargin: '50% 0px' }).observe(head);
  // los 60 fotogramas pesan 1,1 MB: se piden en cuanto se va la pantalla de carga (no compiten con ella),
  // todos a la vez y con prioridad alta. Esperarlos a tres pantallas no bastaba: bajando rapido se veia el Surface con huecos
  alAcercarse(head, () => Promise.all([precargar(), rep.cargar()]), 3);
  (window.__carga || Promise.resolve()).then(() => precargar());
  new ResizeObserver(() => { medir(); poner(true); }).observe(st);
  medir();
}
