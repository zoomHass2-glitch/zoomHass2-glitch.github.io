// Pantalla de venta de Lía: subtítulos que salen del orbe, ficha del cliente que se rellena sola
// y agenda que bloquea la cita. La alimentan las herramientas del agente (guardar_dato,
// mostrar_agenda, agendar_cita) y, si el agente aún no las tiene, lo que se dice en la llamada.
const TXT = {
  es: { ficha: 'Ficha del cliente', capt: 'Capturando', crm: 'En el CRM', agenda: 'Agenda', semana: 'Próximos días',
    reservada: 'Reservada', pendiente: 'Hassiel te confirma la hora', lia: 'Lía', tu: 'Tú', ocupado: 'ocupado',
    vivo: 'En vivo', sim: 'Simulación', resp: 'respuesta', interes: 'Interés', niveles: { bajo: 'Bajo', medio: 'Medio', alto: 'Alto' },
    campos: { nombre: 'Nombre', empresa: 'Negocio', necesidad: 'Necesidad', contacto: 'Contacto', cita: 'Cita' },
    dias: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], diasL: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    meses: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
    mesesL: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'] },
  en: { ficha: 'Lead card', capt: 'Capturing', crm: 'In CRM', agenda: 'Calendar', semana: 'Next days',
    reservada: 'Booked', pendiente: 'Hassiel will confirm the time', lia: 'Lía', tu: 'You', ocupado: 'busy',
    vivo: 'Live', sim: 'Simulation', resp: 'response', interes: 'Intent', niveles: { bajo: 'Low', medio: 'Medium', alto: 'High' },
    campos: { nombre: 'Name', empresa: 'Business', necesidad: 'Need', contacto: 'Contact', cita: 'Meeting' },
    dias: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], diasL: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    meses: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    mesesL: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] }
};
const CAMPOS = ['nombre', 'empresa', 'necesidad', 'contacto', 'cita'];
const HORAS = ['09:00', '10:30', '12:00', '15:00', '16:30'];
const GLIFOS = '01<>/+*#=:%アカサタナハマヤラワ';
const SEMANA = [
  /\b(domingo|sunday|dimanche)\b/, /\b(lunes|monday|segunda|lundi)\b/, /\b(martes|tuesday|ter[çc]a|mardi)\b/,
  /\b(mi[ée]rcoles|wednesday|quarta|mercredi)\b/, /\b(jueves|thursday|quinta|jeudi)\b/,
  /\b(viernes|friday|sexta|vendredi)\b/, /\b(s[áa]bado|saturday|samedi)\b/
];
const DATO = [
  /[\w.+-]+@[\w-]+\.[\w.]+/g,
  /\+?\d[\d\s-]{6,}\d/g,
  /\b\d{1,2}:\d{2}\b(?:\s?(?:a\.?\s?m\.?|p\.?\s?m\.?))?/gi,
  /\b\d{1,2}\s?(?:a\.?\s?m\.?|p\.?\s?m\.?)/gi,
  /(?<=\b(?:a las|at|às|à)\s)\d{1,2}(?:\s(?:y media|de la (?:mañana|tarde)))?\b/gi,
  /\b(?:lunes|martes|mi[ée]rcoles|jueves|viernes|monday|tuesday|wednesday|thursday|friday|mon|tue|wed|thu|fri|lun|mar|mi[ée]|jue|vie)?\s?\d{1,2}\s(?:de\s)?(?:ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic|jan|apr|aug|dec)[a-z]*\b/gi,
  /\b(?:lunes|martes|mi[ée]rcoles|jueves|viernes|s[áa]bado|domingo|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|segunda|ter[çc]a|quarta|quinta|sexta|lundi|mardi|mercredi|jeudi|vendredi)\b/gi,
  /(?:US)?\$\s?\d[\d.,]*|\b\d[\d.,]*\s?(?:d[óo]lares|pesos|usd|euros|dollars|reais)\b/gi
];
const CLAVE = /\b(?:automatizaci[óo]n(?:es)?|automati[sz]ations?|automate|n8n|chatbots?|whatsapp|agentes? de voz|voice agents?|crm|web|website|p[áa]gina web|landing|v[íi]deos?|dise[ñn]o|design|leads?|citas?|demo|diagn[óo]stico|discovery call|llamada)\b/gi;

const normal = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w@.+]/g, '');
const azar = a => a[Math.floor(Math.random() * a.length)];

export function crearHud({ panel, contenido, orbe, idioma, reducido }) {
  const L = () => TXT[idioma() === 'en' ? 'en' : (document.documentElement.lang.startsWith('en') && idioma() !== 'es' ? 'en' : 'es')];
  const quieto = () => reducido.matches;

  // ---------- capas ----------
  const subs = document.createElement('div');
  subs.className = 'voz-subs';
  subs.setAttribute('aria-live', 'off');
  const ficha = document.createElement('section');
  ficha.className = 'voz-card voz-ficha';
  const agenda = document.createElement('section');
  agenda.className = 'voz-card voz-agenda';
  const hud = document.createElement('div');
  hud.className = 'voz-hud';
  hud.append(ficha, agenda);
  contenido.querySelector('.voz-orbe').after(subs);
  contenido.querySelector('.voz-actions').before(hud);
  const lienzo = document.createElement('canvas');
  lienzo.className = 'voz-granos';
  lienzo.setAttribute('aria-hidden', 'true');
  document.body.append(lienzo);
  const ctx = lienzo.getContext('2d');

  // ---------- granos: glifos que salen del orbe y vuelan en arco ----------
  let granos = [], vuelo = 0;
  function origen() {
    const b = orbe.getBoundingClientRect();
    const a = Math.PI * (0.15 + Math.random() * 0.7);
    const r = b.width * (0.18 + Math.random() * 0.2);
    return [b.left + b.width / 2 + Math.cos(a) * r, b.top + b.height / 2 + Math.sin(a) * r];
  }
  function lanza(destino, n, desde, fuerte) {
    if (quieto() || !destino.width) return;
    const t = performance.now();
    for (let i = 0; i < n; i++) {
      const [x0, y0] = desde ? [desde.left + Math.random() * desde.width, desde.top + Math.random() * desde.height] : origen();
      const x1 = destino.left + Math.random() * destino.width, y1 = destino.top + destino.height * (0.3 + Math.random() * 0.4);
      granos.push({ x0, y0, x1, y1, cx: (x0 + x1) / 2 + (Math.random() - 0.5) * 120, cy: Math.min(y0, y1) - 60 - Math.random() * 90,
        t0: t + i * 18, d: 380 + Math.random() * 260, g: azar(GLIFOS), s: fuerte ? 13 : 10 + Math.random() * 3,
        c: azar(['255,194,176', '255,156,122', '255,244,237', '230,90,72']) });
    }
    if (!vuelo) vuelo = requestAnimationFrame(pinta);
  }
  function pinta(t) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (lienzo.width !== innerWidth * dpr || lienzo.height !== innerHeight * dpr) { lienzo.width = innerWidth * dpr; lienzo.height = innerHeight * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    granos = granos.filter(p => t < p.t0 + p.d);
    for (const p of granos) {
      if (t < p.t0) continue;
      const k = (t - p.t0) / p.d, e = 1 - Math.pow(1 - k, 3), u = 1 - e;
      const x = u * u * p.x0 + 2 * u * e * p.cx + e * e * p.x1, y = u * u * p.y0 + 2 * u * e * p.cy + e * e * p.y1;
      ctx.fillStyle = `rgba(${p.c},${Math.min(1, k * 4) * (1 - k * k)})`;
      ctx.shadowColor = `rgba(${p.c},.9)`;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x, y, p.s / 6 * (1 - k * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    vuelo = granos.length ? requestAnimationFrame(pinta) : 0;
    if (!vuelo) ctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  // el dato se teclea de izquierda a derecha con un cursor que desaparece al terminar
  function descifra(el, texto, ms = 700) {
    cancelAnimationFrame(el._d);
    if (quieto()) { el.textContent = texto; return; }
    const t0 = performance.now(), dur = Math.min(ms, 40 + texto.length * 30);
    el.classList.add('tecleando');
    const paso = t => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = texto.slice(0, Math.max(1, Math.round(k * texto.length)));
      if (k < 1) el._d = requestAnimationFrame(paso); else el.classList.remove('tecleando');
    };
    el._d = requestAnimationFrame(paso);
  }

  // ---------- sonido: interfaz discreta, sintetizada, solo durante la llamada ----------
  let ac = null;
  function activa() {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { ac = null; }
  }
  function tono(f, dur, vol = 0.035, tipo = 'sine', cuando = 0, f2) {
    if (!ac || ac.state !== 'running') return;
    const t = ac.currentTime + cuando, o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function soplo(dur = 0.45, vol = 0.03) {
    if (!ac || ac.state !== 'running') return;
    const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b;
    f.type = 'bandpass';
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(600, ac.currentTime);
    f.frequency.exponentialRampToValueAtTime(3200, ac.currentTime + dur);
    g.gain.value = vol;
    s.connect(f).connect(g).connect(ac.destination);
    s.start();
  }
  const suena = {
    abre: () => soplo(0.5, 0.028),
    dato: () => { tono(1320, 0.07, 0.03, 'triangle'); tono(1980, 0.09, 0.018, 'sine', 0.05); },
    ofrece: () => [0, 0.07, 0.14].forEach((c, i) => tono(880 + i * 220, 0.08, 0.018, 'sine', c)),
    cita: () => { tono(660, 0.5, 0.035, 'sine'); tono(990, 0.6, 0.03, 'sine', 0.09); tono(1320, 0.7, 0.022, 'sine', 0.18); },
    envia: () => { soplo(0.35, 0.022); tono(520, 0.25, 0.025, 'triangle', 0.05, 1560); }
  };

  // ---------- subtítulos ----------
  let cola = [], reloj = 0, linea = null, ritmo = 330;
  // sincronía con la voz: tiempos por carácter del audio que está sonando
  let conAudio = false, tiempos = [], relojes = [], vigia = 0, enPalabra = false, pendientes = [];
  function marca(texto) {
    const r = [];
    for (const re of DATO) for (const m of texto.matchAll(re)) r.push([m.index, m.index + m[0].length, 'dato']);
    for (const m of texto.matchAll(CLAVE)) r.push([m.index, m.index + m[0].length, 'clave']);
    r.sort((a, b) => a[0] - b[0] || (a[2] === 'dato' ? -1 : 1));
    const out = [];
    for (const x of r) {
      const u = out[out.length - 1];
      // datos que se tocan o solo los separa un espacio forman un bloque: "jueves 31 dic"
      if (u && x[0] <= u[1] + 1 && /^\s?$/.test(texto.slice(u[1], x[0]))) { if (x[1] > u[1]) u[1] = x[1]; if (x[2] === 'dato') u[2] = 'dato'; }
      else if (!u || x[0] >= u[1]) out.push([...x]);
    }
    return out;
  }
  function vacia() {
    clearTimeout(reloj); reloj = 0;
    clearTimeout(vigia); vigia = 0;
    relojes.forEach(clearTimeout); relojes = [];
    for (const w of cola) w.classList.add('ve');
    linea?.querySelector('.ahora')?.classList.remove('ahora');
    cola = [];
  }
  function muestra(w) {
    if (!w.isConnected || w.classList.contains('ve')) return;
    lanza(w.getBoundingClientRect(), w.classList.contains('dato') ? 7 : 3);
    linea?.querySelector('.ahora')?.classList.remove('ahora');
    w.classList.add('ve', 'ahora');
    cola = cola.filter(x => x !== w);
    // el subtítulo siguiente entra cuando va a sonar su primera palabra (o enseguida si aún no hay tiempos)
    if (!cola.length && pendientes.length) {
      const t = tiempos[0]?.t, espera = t ? Math.min(900, Math.max(120, t - performance.now() - 80)) : 260;
      setTimeout(() => { if (!cola.length && pendientes.length) dice('lia', pendientes.shift(), true); }, espera);
    }
  }
  // cada trozo de audio trae el texto y cuándo empieza cada carácter: las palabras salen justo cuando suenan
  // los trozos parten palabras ("¡H" + "ola!"): solo cuenta el primer carácter de cada palabra
  // (medido: el texto llega ~0,7 s antes de sonar y las duraciones del trozo no cuadran con el audio,
  //  así que solo vale el aviso de reproducción, que llega justo cuando cada trozo empieza a sonar)
  function audio(al) {
    const chars = al?.chars || al?.characters, ini = al?.char_start_times_ms || al?.charStartTimesMs;
    if (!chars?.length || !ini?.length) return;
    const t0 = performance.now();
    for (let i = 0; i < chars.length; i++) {
      if (/\s/.test(chars[i])) enPalabra = false;
      else if (!enPalabra) { enPalabra = true; tiempos.push({ t: t0 + ini[i] }); }
    }
    conAudio = true;
    reparte();
  }
  function reparte() {
    if (!linea?.classList.contains('lia') || quieto()) return;
    const ahora = performance.now();
    tiempos = tiempos.filter(x => x.t > ahora - 6000);
    while (tiempos.length && cola.length) {
      const w = cola.find(x => !x._hora);
      // un bloque de varias palabras ("jueves 31 dic") espera a que lleguen los tiempos de todas
      if (!w || tiempos.length < (w._n || 1)) break;
      const { t } = tiempos[0];
      tiempos.splice(0, w._n || 1);
      w._hora = t;
      relojes.push(setTimeout(() => muestra(w), Math.max(0, t - ahora)));
    }
  }
  // al interrumpirla, la frase se corta donde iba
  function corta() {
    if (!linea?.classList.contains('lia')) return;
    clearTimeout(reloj);
    relojes.forEach(clearTimeout); relojes = []; tiempos = []; enPalabra = false; pendientes = [];
    const resto = cola.filter(w => !w.classList.contains('ve'));
    if (!resto.length) return;
    resto.forEach(w => w.remove());
    cola = [];
    linea.querySelector('.ahora')?.classList.remove('ahora');
    const raya = document.createElement('span');
    raya.className = 'w ve corte';
    raya.textContent = '/';
    linea.append(' ', raya);
  }
  // mientras la persona habla, una línea de ondas le confirma que se la escucha
  let oido = null;
  function oye(nivel) {
    const escucha = panel.dataset.mode === 'listening';
    if (!escucha || (!oido && nivel < 0.1)) { if (oido && !escucha) { oido.remove(); oido = null; } return; }
    if (!oido) {
      oido = document.createElement('p');
      oido.className = 'sub tu oido';
      const tag = document.createElement('b');
      tag.textContent = L().tu;
      oido.append(tag);
      for (let i = 0; i < 9; i++) oido.append(document.createElement('i'));
      subs.append(oido);
    }
    const t = performance.now() / 160;
    oido.querySelectorAll('i').forEach((b, i) => { b.style.transform = `scaleY(${0.18 + Math.min(1, nivel * 1.6) * (0.5 + 0.5 * Math.sin(t + i * 1.3))})`; });
  }
  // vuelca de golpe lo que quedaba por decir (al cambiar de turno)
  function suelta() {
    vacia();
    while (pendientes.length) { dice('lia', pendientes.shift(), true); vacia(); }
  }
  // subtítulos de anuncio: una o dos líneas cada vez, cortadas por frase y, si no, por coma o por palabra
  const TOPE = 58;
  function trocea(texto) {
    const frases = texto.replace(/\s+/g, ' ').match(/[^.!?¡¿]*[¡¿]?[^.!?]*[.!?]+["')\]]*\s*|[^.!?]+$/g) || [texto];
    const out = [];
    // no se corta antes de un número o una hora ni después de una palabra que pide la siguiente
    const PEGADA = /^(a|al|de|del|el|la|las|los|lo|un|una|y|o|u|e|en|por|con|para|que|tu|tus|mi|su|sin|the|a|an|to|of|and|or|in|on|for|with|your|my)$/i;
    const corte = (f, ideal) => {
      let mejor = -1, d = 1e9;
      for (let k = 14; k < f.length - 10; k++) {
        if (f[k] !== ' ') continue;
        const antes = f.slice(0, k).split(' ').pop(), despues = f.slice(k + 1).split(' ')[0];
        if (PEGADA.test(antes) || /^[\d·:]/.test(despues) || /^\d/.test(antes) && /^[a-záéíóú]{3}\.?$/i.test(despues)) continue;
        // las comas son el mejor sitio: cuentan como si estuvieran más cerca
        const dist = Math.abs(k - ideal) - (/[,;:]$/.test(antes) ? 14 : 0);
        if (dist < d) { d = dist; mejor = k; }
      }
      return mejor;
    };
    for (let f of frases.map(x => x.trim()).filter(Boolean)) {
      while (f.length > TOPE + 12) {
        const c = corte(f, f.length <= 2 * TOPE + 10 ? f.length / 2 : TOPE - 6);
        if (c < 0) break;
        out.push(f.slice(0, c).trim()); f = f.slice(c).trim();
      }
      // una frase muy corta se junta con la anterior si caben
      const u = out[out.length - 1];
      if (u && u.length + f.length < 34) out[out.length - 1] = u + ' ' + f; else out.push(f);
    }
    return out;
  }
  function dice(quien, texto, deCola) {
    texto = (texto || '').trim();
    // el reconocedor a veces devuelve solo "..." cuando oye ruido: no es una frase
    if (!/[\p{L}\p{N}]/u.test(texto)) return;
    if (quien === 'lia' && !deCola) {
      const [uno, ...resto] = trocea(texto);
      if (linea?.classList.contains('lia') && cola.length && !quieto() && !panel.dataset.sim) { pendientes.push(uno, ...resto); return; }
      pendientes.unshift(...resto);
      texto = uno;
    }
    if (quien !== 'lia') suelta(); else vacia();
    if (oido) { oido.remove(); oido = null; }
    if (quien !== 'lia') { tiempos = []; enPalabra = false; }
    const L_ = L();
    for (const p of subs.querySelectorAll('.sub')) { if (p.classList.contains('viejo')) p.remove(); else p.classList.add('viejo'); }
    linea = document.createElement('p');
    linea.className = 'sub ' + quien + (deCola ? ' cont' : '');
    const tag = document.createElement('b');
    tag.textContent = quien === 'lia' ? L_.lia : L_.tu;
    linea.append(tag);
    const pieza = (txt, tipo) => {
      const w = document.createElement('span');
      w.className = 'w' + (tipo ? ' ' + tipo : '');
      w._n = txt.split(/\s+/).length;
      // correos y teléfonos se ven enmascarados también en los subtítulos
      if (tipo === 'dato' && (/@/.test(txt) || /^\+?\d[\d\s-]{6,}\d$/.test(txt))) { w.dataset.raw = txt; w.textContent = oculta(txt, 'contacto'); }
      else w.textContent = txt;
      linea.append(w);
      cola.push(w);
    };
    const libre = txt => { for (const t of txt.split(/(\s+)/)) if (t) /^\s+$/.test(t) ? linea.append(t) : pieza(t); };
    let pos = 0;
    for (const [a, b, tipo] of marca(texto)) {
      libre(texto.slice(pos, a));
      // signos pegados al final del bloque quedan fuera del resaltado
      const blo = texto.slice(a, b).replace(/[.,;:?!]+$/, '');
      pieza(blo, tipo);
      pos = a + blo.length;
    }
    libre(texto.slice(pos));
    subs.append(linea);
    ritmo = quien === 'lia' ? 320 : 85;
    if (quieto()) return vacia();
    if (quien !== 'lia') return sigue(0);
    reparte();
    arranca();
  }
  // si al empezar a sonar no llegan tiempos de audio (simulación, modo texto o fallo), se lee a ritmo de voz
  function arranca() {
    clearTimeout(vigia);
    if (panel.dataset.sim) { vigia = setTimeout(() => { if (!cola.some(w => w._hora)) sigue(0); }, 400); return; }
    const mira = desde => {
      vigia = setTimeout(() => {
        if (!cola.length || cola.some(w => w._hora)) return;
        if (panel.dataset.mode !== 'speaking') return mira(0);
        if (!desde) return mira(performance.now());
        if (performance.now() - desde > 1600) sigue(0); else mira(desde);
      }, 150);
    };
    mira(panel.dataset.mode === 'speaking' ? performance.now() : 0);
  }
  function sigue(espera) {
    clearTimeout(reloj);
    reloj = setTimeout(() => {
      const habla = panel.dataset.mode === 'speaking' || panel.dataset.sim;
      const esLia = linea?.classList.contains('lia');
      if (esLia && !habla && !sigue.paciencia) { sigue.paciencia = true; return sigue(900); }
      sigue.paciencia = false;
      const w = cola.find(x => !x._hora);
      if (!w) return;
      if (esLia) muestra(w);
      else { lanza(w.getBoundingClientRect(), w.classList.contains('dato') ? 7 : 3); w.classList.add('ve'); cola = cola.filter(x => x !== w); }
      if (cola.length) sigue(ritmo * (/[.,;:?!]$/.test(w.textContent) ? 1.8 : 1));
    }, espera);
  }
  // Lía cortada a media respuesta: lo que no llegó a decir no se muestra
  function corrige() { pendientes = []; corta(); }
  // al terminar de hablar, lo que quede de la frase aparece entero
  new MutationObserver(() => {
    if (panel.dataset.mode === 'listening') { enPalabra = false; }
    if (panel.dataset.mode === 'listening' && linea?.classList.contains('lia')) setTimeout(() => {
      if (panel.dataset.mode === 'listening' && (cola.length || pendientes.length)) { relojes.forEach(clearTimeout); relojes = []; suelta(); }
    }, 700);
  }).observe(panel, { attributes: true, attributeFilter: ['data-mode'] });

  // ---------- telemetría: lo que un profesional quiere ver de una llamada en vivo ----------
  const tele = document.createElement('p');
  tele.className = 'voz-tele';
  tele.innerHTML = '<i></i><b></b><span class="lat"></span><span class="voz"></span>';
  hud.append(tele);
  let modoTele = '';
  function telemetria({ latencia, voz, modo } = {}) {
    const L_ = L();
    if (modo) modoTele = modo;
    tele.classList.toggle('sim', modoTele === 'sim');
    tele.querySelector('b').textContent = modoTele === 'sim' ? L_.sim : L_.vivo;
    if (voz) tele.querySelector('.voz').textContent = voz;
    if (latencia != null) {
      const s = tele.querySelector('.lat');
      s.textContent = `${L_.resp} ${(latencia / 1000).toFixed(1).replace('.', L_ === TXT.es ? ',' : '.')} s`;
      s.classList.remove('pulso'); void s.offsetWidth; s.classList.add('pulso');
    }
    tele.classList.add('on');
  }

  // ---------- ficha del cliente ----------
  let datos = {}, abierta = false;
  const ICONOS = {
    necesidad: '<path d="M13 3 5 14h6l-1 7 8-11h-6l1-7z"/>',
    contacto: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7.5 8 5.5 8-5.5"/>',
    cita: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'
  };
  function montaFicha() {
    const L_ = L();
    ficha.innerHTML = `<div class="voz-cab"><h4></h4><span class="voz-est"></span></div>
      <div class="voz-quien"><span class="voz-av" aria-hidden="true"></span><p data-campo="nombre"><span class="val"></span></p><p data-campo="empresa"><span class="val"></span></p></div>
      <ul class="voz-filas"></ul>
      <div class="voz-interes" hidden><span class="et"></span><span class="barra"><i></i><i></i><i></i></span><b></b><small></small></div>
      <div class="voz-prog"><i></i></div>`;
    ficha.querySelector('.voz-interes .et').textContent = L_.interes;
    ficha.querySelector('h4').textContent = L_.ficha;
    ficha.querySelector('.voz-est').textContent = L_.capt;
    ficha.querySelector('[data-campo=nombre]').setAttribute('aria-label', L_.campos.nombre);
    ficha.querySelector('[data-campo=empresa]').setAttribute('aria-label', L_.campos.empresa);
    const ul = ficha.querySelector('.voz-filas');
    for (const c of ['necesidad', 'contacto', 'cita']) {
      const fila = document.createElement('li');
      fila.dataset.campo = c;
      fila.innerHTML = `<span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONOS[c]}</svg></span><div><small></small><span class="val"></span></div>`;
      fila.querySelector('small').textContent = L_.campos[c];
      ul.append(fila);
    }
  }
  function abreFicha() {
    if (abierta) return;
    abierta = true;
    montaFicha();
    ficha.classList.add('on');
    suena.abre();
    panel.classList.add('voz-con-hud');
  }
  function oculta(valor, campo) {
    if (campo !== 'contacto') return valor;
    if (/@/.test(valor)) return valor.replace(/^(.{2})[^@]*(@.).*?(\.[\w]+)$/, '$1•••$2•••$3');
    const d = valor.replace(/\D/g, '');
    return d.length > 6 ? d.slice(0, 3) + ' ••• ' + d.slice(-4) : valor;
  }
  function busca(valor) {
    const claves = valor.split(/\s+/).map(normal).filter(x => x.length > 1);
    const ws = [...subs.querySelectorAll('.w')].reverse();
    const txt = w => normal(w.dataset.raw || w.textContent);
    return ws.filter(w => claves.includes(txt(w)) || (claves.length === 1 && txt(w).includes(claves[0]) && claves[0].length > 4));
  }
  function guarda(campo, valor) {
    campo = { name: 'nombre', business: 'empresa', company: 'empresa', negocio: 'empresa', need: 'necesidad', contact: 'contacto',
      email: 'contacto', correo: 'contacto', telefono: 'contacto', whatsapp: 'contacto', phone: 'contacto' }[campo] || campo;
    valor = String(valor || '').trim().slice(0, 80);
    if (!CAMPOS.includes(campo) || !valor || datos[campo] === valor) return false;
    abreFicha();
    datos[campo] = valor;
    const fila = ficha.querySelector(`[data-campo="${campo}"]`);
    const caja = fila.querySelector('.val');
    const visible = oculta(valor, campo);
    const fuente = campo === 'cita' ? null : busca(valor);
    fuente?.forEach(w => w.classList.add('dato', 'cogido'));
    const r = fuente?.length ? fuente[0].getBoundingClientRect() : null;
    vuela(visible, r, caja.parentNode.getBoundingClientRect(), () => {
      fila.classList.add('lleno');
      suena.dato();
      descifra(caja, visible, 620);
      if (campo === 'nombre') {
        const av = ficha.querySelector('.voz-av'), ini = document.createElement('span');
        ini.textContent = valor.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
        av.replaceChildren(ini);
        av.classList.add('lleno');
      }
    });
    const n = CAMPOS.filter(c => datos[c]).length;
    ficha.querySelector('.voz-prog i').style.transform = `scaleX(${n / CAMPOS.length})`;
    return true;
  }
  // la propia Lía califica el lead: medidor de tres tramos y el motivo en una línea
  function califica(nivel, motivo) {
    nivel = String(nivel || '').toLowerCase();
    nivel = { high: 'alto', medium: 'medio', low: 'bajo', alta: 'alto', media: 'medio', baja: 'bajo' }[nivel] || nivel;
    const n = { bajo: 1, medio: 2, alto: 3 }[nivel];
    if (!n) return false;
    abreFicha();
    const caja = ficha.querySelector('.voz-interes');
    caja.hidden = false;
    caja.dataset.n = n;
    caja.querySelectorAll('.barra i').forEach((b, i) => b.classList.toggle('on', i < n));
    descifra(caja.querySelector('b'), L().niveles[nivel], 500);
    caja.querySelector('small').textContent = String(motivo || '').trim().slice(0, 90);
    lanza(caja.getBoundingClientRect(), 12, null, true);
    suena.dato();
    return true;
  }
  // el dato sale de la palabra dicha (o del orbe) y vuela a su casilla
  function vuela(texto, desde, hasta, fin) {
    if (quieto() || !hasta.width) return fin();
    const b = orbe.getBoundingClientRect();
    desde = desde || { left: b.left + b.width / 2 - 40, top: b.top + b.height * 0.6, width: 80, height: 22 };
    const chip = document.createElement('span');
    chip.className = 'voz-chip';
    chip.textContent = texto;
    document.body.append(chip);
    const dx = hasta.left + 6 - desde.left, dy = hasta.top + hasta.height / 2 - 12 - desde.top;
    chip.style.left = desde.left + 'px';
    chip.style.top = desde.top + 'px';
    lanza({ left: hasta.left, top: hasta.top, width: Math.min(hasta.width, 180), height: hasta.height }, 16, desde, true);
    chip.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 0, filter: 'blur(0)' },
      { transform: `translate(${dx * 0.45}px,${dy * 0.45 - 70}px) scale(1.08)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px,${dy}px) scale(.92)`, opacity: 0, filter: 'blur(3px)' }
    ], { duration: 820, easing: 'cubic-bezier(.3,.6,.2,1)' }).finished.then(() => { chip.remove(); fin(); }, () => { chip.remove(); fin(); });
  }

  // ---------- agenda ----------
  let dias = [], huecos = [], elegido = null;
  function proximos() {
    const out = [], d = new Date();
    d.setHours(12, 0, 0, 0);
    while (out.length < 5) {
      d.setDate(d.getDate() + 1);
      const fiesta = (d.getMonth() === 0 && d.getDate() === 1) || (d.getMonth() === 11 && d.getDate() === 25);
      if (d.getDay() % 6 && !fiesta) out.push(new Date(d));
    }
    return out;
  }
  function libre(i, j) { return (dias[i].getDate() * 13 + j * 7 + i * 3) % 5 !== 0; }
  function abreAgenda(ofrecer) {
    const L_ = L();
    if (!dias.length) {
      dias = proximos();
      agenda.innerHTML = `<div class="voz-cab"><h4></h4><span class="voz-est"></span></div><div class="voz-cal"></div>
        <div class="voz-sello" hidden><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20"/><path d="m12.5 20.5 5 5 10-11"/></svg><b></b><small></small></div>`;
      agenda.querySelector('h4').textContent = L_.agenda;
      const d0 = dias[0], d1 = dias[dias.length - 1], cap = m => L_.meses[m][0].toUpperCase() + L_.meses[m].slice(1);
      agenda.querySelector('.voz-est').textContent = d0.getMonth() === d1.getMonth() ? `${L_.mesesL[d0.getMonth()]} ${d0.getFullYear()}` : `${cap(d0.getMonth())} · ${cap(d1.getMonth())} ${d1.getFullYear()}`;
      const cal = agenda.querySelector('.voz-cal');
      cal.style.setProperty('--n', dias.length);
      cal.append(document.createElement('span'));
      dias.forEach((d, i) => {
        const h = document.createElement('b');
        h.innerHTML = '<small></small><span></span>';
        h.querySelector('small').textContent = L_.dias[d.getDay()];
        h.querySelector('span').textContent = d.getDate();
        h.style.setProperty('--i', i);
        cal.append(h);
      });
      huecos = [];
      HORAS.forEach((hora, j) => {
        const r = document.createElement('small');
        r.textContent = hora;
        cal.append(r);
        dias.forEach((d, i) => {
          const c = document.createElement('i');
          c.style.setProperty('--i', i + j);
          const ok = libre(i, j);
          c.className = ok ? 'libre' : 'ocupado';
          c.dataset.h = hora;
          c.title = ok ? '' : L_.ocupado;
          cal.append(c);
          huecos.push({ i, j, hora, dia: d, el: c, ok });
        });
      });
      abreFicha();
      agenda.classList.add('on');
      panel.classList.add('voz-con-agenda');
      suena.abre();
    }
    if (ofrecer) { for (const h of huecos) h.el.classList.toggle('ofrecido', ofrecer.includes(h)); setTimeout(suena.ofrece, 700); }
  }
  function nombreHueco(h, largo) {
    const L_ = L();
    return `${largo ? L_.diasL[h.dia.getDay()] : L_.dias[h.dia.getDay()]} ${h.dia.getDate()} ${L_.meses[h.dia.getMonth()]} · ${h.hora}`;
  }
  // devuelve al agente los huecos que debe ofrecer, para que diga solo horas que se ven en pantalla
  function muestraAgenda() {
    abreAgenda();
    const libres = huecos.filter(h => h.ok);
    const ofrecer = [libres[0], libres.find(h => h.i === 1 && h.j >= 3), libres.find(h => h.i === 2 && h.j <= 1)].filter(Boolean);
    abreAgenda(ofrecer);
    return ofrecer.map(h => nombreHueco(h, true)).join('; ');
  }
  function aHora(txt) {
    const m = String(txt).toLowerCase().match(/(\d{1,2})(?::(\d{2}))?\s*(a\.?\s?m|p\.?\s?m|de la tarde|de la mañana|y media)?/);
    if (!m) return null;
    let h = +m[1], min = +(m[2] || 0);
    if (m[3] === 'y media') min = 30;
    if (/p|tarde/.test(m[3] || '') && h < 12) h += 12;
    if (!m[3] && h >= 1 && h <= 6) h += 12;
    return h * 60 + min;
  }
  function aDia(txt) {
    const t = String(txt).toLowerCase();
    for (let k = 0; k < 7; k++) if (SEMANA[k].test(t)) return dias.findIndex(d => d.getDay() === k);
    if (/\b(mañana|tomorrow|amanh[ãa]|demain)\b/.test(t)) return 0;
    const n = t.match(/\b(\d{1,2})\b(?!:)/);
    if (n) return dias.findIndex(d => d.getDate() === +n[1]);
    return -1;
  }
  function huecoDe(dia, hora, iDia) {
    abreAgenda();
    const i = iDia ?? aDia(dia), min = aHora(hora);
    let cand = huecos.filter(h => (i < 0 || h.i === i));
    if (min != null) cand.sort((a, b) => Math.abs(aHora(a.hora) - min) - Math.abs(aHora(b.hora) - min));
    return cand.find(h => h.ok) || cand[0];
  }
  function agenda_(dia, hora, dado) {
    const h = dado || huecoDe(dia, hora);
    if (!h || elegido === h) return null;
    elegido = h;
    const L_ = L();
    for (const x of huecos) x.el.classList.remove('ofrecido');
    h.ok = true;
    h.el.className = 'elegido';
    agenda.classList.add('cerrada');
    const sello = agenda.querySelector('.voz-sello');
    sello.hidden = false;
    sello.querySelector('b').textContent = L_.reservada + ' · ' + nombreHueco(h);
    sello.querySelector('small').textContent = L_.pendiente;
    descifra(sello.querySelector('b'), sello.querySelector('b').textContent, 700);
    lanza(h.el.getBoundingClientRect(), 14, null, true);
    suena.cita();
    setTimeout(() => guarda('cita', nombreHueco(h)), 650);
    return nombreHueco(h, true);
  }

  // ---------- respaldo: leer la conversación si el agente no llama a las herramientas ----------
  let conHerramientas = false;
  function escucha(quien, texto) {
    if (conHerramientas || !texto) return;
    const t = texto.trim();
    if (quien === 'tu') {
      const mail = t.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
      if (mail) guarda('contacto', mail[0]);
      const tel = t.match(/\+?\d[\d\s-]{6,}\d/);
      if (tel && !mail) guarda('contacto', tel[0]);
      const nom = t.match(/(?:me llamo|mi nombre es|my name is|i'?m|je m'appelle|meu nome é|me chamo)\s+([A-ZÁÉÍÓÚÑ][\wáéíóúñ]+(?:\s[A-ZÁÉÍÓÚÑ][\wáéíóúñ]+)?)/i);
      if (nom) guarda('nombre', nom[1]);
      const neg = t.match(/(?:tengo una?|tenemos una?|mi negocio es una?|i (?:run|own|have) an?|we are an?)\s+([\wáéíóúñ]+(?:\s(?:de|of)\s[\wáéíóúñ]+)?)/i);
      if (neg) guarda('empresa', neg[1]);
      return;
    }
    const lower = t.toLowerCase();
    const horario = /\b(agenda|calendario|cita|reuni[óo]n|llamada|appointment|calendar|schedule|meeting|call)\b/.test(lower);
    const ofertas = [];
    if (horario || dias.length) {
      for (let k = 0; k < 7; k++) {
        const m = lower.match(SEMANA[k]);
        if (!m) continue;
        if (!dias.length) abreAgenda();
        const resto = lower.slice(m.index, m.index + 60);
        for (const hm of resto.matchAll(/\b(\d{1,2})(?::(\d{2}))?\s*(a\.?\s?m|p\.?\s?m|de la tarde|de la mañana|y media)?/g)) {
          const h = huecoDe(null, hm[0], dias.findIndex(d => d.getDay() === k));
          if (h) ofertas.push(h);
        }
      }
      if (horario && !dias.length) abreAgenda();
      if (/\b(reservad|agendad|confirmad|apuntad|booked|scheduled|confirmed|set you up)/.test(lower) && ofertas.length) agenda_(null, null, ofertas[0]);
      else if (ofertas.length) abreAgenda(ofertas);
    }
  }

  return {
    dice(quien, texto) { dice(quien, texto); escucha(quien, texto); },
    corrige, corta, audio, oye, activa, telemetria,
    herramientas: {
      guardar_dato: ({ campo, valor } = {}) => { conHerramientas = true; return guarda(String(campo || '').toLowerCase(), valor) ? 'Guardado en pantalla.' : 'Sin cambios.'; },
      mostrar_agenda: () => { conHerramientas = true; return 'Huecos libres en pantalla: ' + muestraAgenda() + '. Ofrece estos y no otros.'; },
      agendar_cita: ({ dia, hora } = {}) => { conHerramientas = true; const r = agenda_(dia, hora); return r ? 'Reservada en pantalla: ' + r + '. Hassiel confirmará la hora por correo o WhatsApp.' : 'Ese hueco no está libre; ofrece otro de la agenda.'; },
      calificar_lead: ({ interes, motivo } = {}) => { conHerramientas = true; return califica(interes, motivo) ? 'Calificado en pantalla.' : 'Nivel no válido: usa alto, medio o bajo.'; }
    },
    fin() {
      suelta();
      if (oido) { oido.remove(); oido = null; }
      tele.classList.remove('on');
      // llamada colgada: nada sigue parpadeando como si esperara
      ficha.classList.add('terminada'); agenda.classList.add('terminada');
      if (!abierta) return;
      const est = ficha.querySelector('.voz-est');
      if (Object.keys(datos).length) {
        ficha.classList.add('enviada');
        const d = new Date(), id = '#HE-' + String(d.getTime()).slice(-4);
        descifra(est, `${L().crm} · ${id}`, 700);
        suena.envia();
      }
    },
    limpia() {
      vacia();
      subs.replaceChildren();
      oido = null; tiempos = []; conAudio = false; pendientes = [];
      tele.classList.remove('on');
      tele.querySelector('.lat').textContent = '';
      modoTele = '';
      ficha.className = 'voz-card voz-ficha';
      agenda.className = 'voz-card voz-agenda';
      panel.classList.remove('voz-con-hud', 'voz-con-agenda');
      datos = {}; abierta = false; dias = []; huecos = []; elegido = null; conHerramientas = false;
      setTimeout(() => { if (!abierta) ficha.replaceChildren(); if (!dias.length) agenda.replaceChildren(); }, 600);
    }
  };
}
