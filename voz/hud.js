// Pantalla de venta de Lía: subtítulos que salen del orbe, ficha del lead que se califica sola
// y agenda que bloquea la reunión. La alimentan las herramientas del agente (guardar_dato,
// mostrar_agenda, agendar_cita, calificar_lead), la llamada grabada (voz/llamada.js) y, si el
// agente aún no llama a las herramientas, lo que se dice en la llamada.
const TXT = {
  es: { ficha: 'Ficha del lead', capt: 'En llamada', crm: 'En el CRM', agenda: 'Agenda', semana: 'Próximos días',
    reservada: 'Reservada', pendiente: 'Hassiel te confirma la hora', lia: 'Lía', tu: 'Tú', ocupado: 'ocupado',
    vivo: 'En vivo', sim: 'Grabación', resp: 'respuesta', califica: 'Calificación', niveles: { bajo: 'Frío', medio: 'Templado', alto: 'Caliente' },
    campos: { nombre: 'Nombre', empresa: 'Negocio', necesidad: 'Dolor principal', volumen: 'Sin contestar', ausencias: 'Inasistencia',
      decisor: 'Decisor', impacto: 'Impacto', contacto: 'Contacto', cita: 'Reunión' },
    crit: { necesidad: 'Necesidad', decisor: 'Decisor', impacto: 'Impacto', cita: 'Fecha' },
    dias: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], diasL: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    meses: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
    mesesL: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'] },
  en: { ficha: 'Lead card', capt: 'On call', crm: 'In CRM', agenda: 'Calendar', semana: 'Next days',
    reservada: 'Booked', pendiente: 'Hassiel will confirm the time', lia: 'Lía', tu: 'You', ocupado: 'busy',
    vivo: 'Live', sim: 'Recording', resp: 'response', califica: 'Lead score', niveles: { bajo: 'Cold', medio: 'Warm', alto: 'Hot' },
    campos: { nombre: 'Name', empresa: 'Business', necesidad: 'Main pain', volumen: 'Missed calls', ausencias: 'No-shows',
      decisor: 'Authority', impacto: 'Impact', contacto: 'Contact', cita: 'Meeting' },
    crit: { necesidad: 'Need', decisor: 'Authority', impacto: 'Impact', cita: 'Timing' },
    dias: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], diasL: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    meses: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    mesesL: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] }
};
// lo que Lía averigua en la llamada; cada dato suma a la calificación del lead
const CAMPOS = ['nombre', 'empresa', 'necesidad', 'volumen', 'ausencias', 'decisor', 'impacto', 'contacto', 'cita'];
const METRICAS = ['volumen', 'ausencias', 'decisor', 'impacto'];
// suma 92: el lead solo pasa a caliente cuando hay reunión en la agenda (frío hasta saber qué le duele, templado al medir el problema)
const PESO = { nombre: 4, empresa: 4, necesidad: 18, volumen: 8, ausencias: 6, decisor: 14, impacto: 14, contacto: 4, cita: 20 };
const CRITERIOS = ['necesidad', 'decisor', 'impacto', 'cita'];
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
  // oculto mientras no vuela nada: fijo y del tamaño de la ventana, compartía capa con la barra de progreso y el
  // compositor no podía decidir solo qué había que desplazar (preguntaba al hilo principal al empezar cada gesto
  // de rueda, y si ese hilo estaba ocupado el scroll esperaba)
  lienzo.hidden = true;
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
    if (!vuelo) { lienzo.hidden = false; vuelo = requestAnimationFrame(pinta); }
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
    if (!vuelo) { ctx.clearRect(0, 0, innerWidth, innerHeight); lienzo.hidden = true; }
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

  // la interfaz no suena: todo lo que se oye es la llamada (voces, tono y línea), como en una grabación real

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
    if (w.classList.contains('dato')) lanza(w.getBoundingClientRect(), 5);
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
  // monta la línea de subtítulo: cada palabra es una pieza que recuerda dónde empieza en el texto
  function construye(quien, texto, deCola, etiqueta) {
    if (oido) { oido.remove(); oido = null; }
    const L_ = L();
    for (const p of subs.querySelectorAll('.sub')) { if (p.classList.contains('viejo')) p.remove(); else p.classList.add('viejo'); }
    linea = document.createElement('p');
    linea.className = 'sub ' + quien + (deCola ? ' cont' : '');
    const tag = document.createElement('b');
    tag.textContent = etiqueta || (quien === 'lia' ? L_.lia : L_.tu);
    linea.append(tag);
    const piezas = [];
    const pieza = (txt, tipo, o) => {
      const w = document.createElement('span');
      w.className = 'w' + (tipo ? ' ' + tipo : '');
      w._n = txt.split(/\s+/).length;
      w._o = o;
      // correos y teléfonos se ven enmascarados también en los subtítulos
      if (tipo === 'dato' && (/@/.test(txt) || /^\+?\d[\d\s-]{6,}\d$/.test(txt))) { w.dataset.raw = txt; w.textContent = oculta(txt, 'contacto'); }
      else w.textContent = txt;
      linea.append(w);
      cola.push(w);
      piezas.push(w);
    };
    const libre = (txt, o) => { for (const m of txt.matchAll(/\s+|\S+/g)) /^\s/.test(m[0]) ? linea.append(m[0]) : pieza(m[0], '', o + m.index); };
    let pos = 0;
    for (const [a, b, tipo] of marca(texto)) {
      libre(texto.slice(pos, a), pos);
      // signos pegados al final del bloque quedan fuera del resaltado
      const blo = texto.slice(a, b).replace(/[.,;:?!]+$/, '');
      pieza(blo, tipo, a);
      pos = a + blo.length;
    }
    libre(texto.slice(pos), pos);
    subs.append(linea);
    encaja();
    return piezas;
  }
  // Ningún subtítulo se corta a media línea. La caja mide una línea de la frase anterior y tres de la
  // actual (demo.css); si con los tamaños finales no caben, la anterior se retira entera.
  let relojEncaje;
  function encaja() {
    clearTimeout(relojEncaje);
    const viejo = subs.querySelector('.sub.viejo');
    if (!viejo) return;
    const prueba = () => { if (viejo.isConnected && subs.scrollHeight - subs.clientHeight > 2) viejo.classList.add('fuera'); };
    prueba();
    relojEncaje = setTimeout(prueba, 480);   // otra vez cuando la anterior termina de encoger
  }
  // llamada grabada: el texto llega con el instante en que suena cada palabra (ms desde que empieza la frase)
  let relojesSincro = [];
  function sincro(quien, texto, ms, etiqueta) {
    relojesSincro.forEach(clearTimeout); relojesSincro = [];
    vacia(); pendientes = [];
    const trozos = trocea(texto);
    let base = 0;
    trozos.forEach((tz, k) => {
      const ini = ms[base] || 0, b = base;
      const entra = () => {
        if (k) vacia();
        const piezas = construye(quien, tz, k > 0, etiqueta);
        if (quieto()) return vacia();
        const starts = [...tz.matchAll(/\S+/g)].map(m => m.index);
        for (const w of piezas) {
          let i = 0;
          while (i + 1 < starts.length && starts[i + 1] <= w._o) i++;
          const t = Math.max(0, (ms[b + i] ?? ini) - ini);
          relojesSincro.push(setTimeout(() => {
            if (quien === 'lia') muestra(w);
            else { linea?.querySelector('.ahora')?.classList.remove('ahora'); w.classList.add('ve', 'ahora'); cola = cola.filter(x => x !== w); }
          }, t));
        }
      };
      if (ini) relojesSincro.push(setTimeout(entra, ini)); else entra();
      base += tz.split(/\s+/).length;
    });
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
    if (quien !== 'lia') { tiempos = []; enPalabra = false; }
    construye(quien, texto, deCola);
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
      else { if (w.classList.contains('dato')) lanza(w.getBoundingClientRect(), 5); w.classList.add('ve'); cola = cola.filter(x => x !== w); }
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

  // ---------- ficha del lead: quién es, qué le duele, cuánto le cuesta y cómo de caliente está ----------
  let datos = {}, abierta = false, nota = 0, notaFija = null;
  const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.8 8.4 2.7 2.7 5.7-6"/></svg>';
  const CAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
  function montaFicha() {
    const L_ = L();
    ficha.innerHTML = `<div class="voz-cab"><h4></h4><span class="voz-est"></span></div>
      <div class="voz-quien"><span class="voz-av" aria-hidden="true"></span>
        <p data-campo="nombre"><span class="val"></span></p><p data-campo="empresa"><span class="val"></span></p>
        <p data-campo="contacto"><span class="val"></span><i class="ok">${CHECK}</i></p></div>
      <div class="voz-fila" data-campo="necesidad"><small></small><span class="val"></span></div>
      <div class="voz-metr"></div>
      <div class="voz-score"><div class="sc-top"><span class="sc-et"></span><b class="sc-n">0</b><small>/100</small><span class="sc-nivel"></span></div>
        <div class="sc-barra"><i></i></div><ul class="sc-crit"></ul><p class="sc-motivo"></p></div>
      <div class="voz-fila voz-reunion" data-campo="cita"><span class="ico">${CAL}</span><div><small></small><span class="val"></span></div></div>`;
    ficha.querySelector('h4').textContent = L_.ficha;
    ficha.querySelector('.voz-est').textContent = L_.capt;
    for (const c of ['nombre', 'empresa', 'contacto']) ficha.querySelector(`[data-campo=${c}]`).setAttribute('aria-label', L_.campos[c]);
    ficha.querySelector('[data-campo=necesidad] small').textContent = L_.campos.necesidad;
    ficha.querySelector('[data-campo=cita] small').textContent = L_.campos.cita;
    const metr = ficha.querySelector('.voz-metr');
    for (const c of METRICAS) {
      const d = document.createElement('div');
      d.dataset.campo = c;
      d.innerHTML = '<small></small><span class="val"></span>';
      d.querySelector('small').textContent = L_.campos[c];
      metr.append(d);
    }
    ficha.querySelector('.sc-et').textContent = L_.califica;
    const ul = ficha.querySelector('.sc-crit');
    for (const c of CRITERIOS) {
      const li = document.createElement('li');
      li.dataset.c = c;
      li.innerHTML = CHECK + '<span></span>';
      li.querySelector('span').textContent = L_.crit[c];
      ul.append(li);
    }
    nota = 0;
    puntua();
  }
  function abreFicha() {
    if (abierta) return;
    abierta = true;
    montaFicha();
    ficha.classList.add('on');
    panel.classList.add('voz-con-hud');
  }
  function oculta(valor, campo) {
    if (campo !== 'contacto') return valor;
    if (/@/.test(valor)) return valor.replace(/^(.{2})[^@]*(@.).*?(\.[\w]+)$/, '$1•••$2•••$3');
    const pre = (valor.match(/^[^\d+]*/) || [''])[0], d = valor.replace(/\D/g, '');
    return d.length > 6 ? pre + d.slice(0, 3) + ' ••• ' + d.slice(-4) : valor;
  }
  // "RD$ 162,500 al mes" se pinta como cifra grande y su unidad; "Sí, es la dueña" igual, con el sí grande
  function cifra(valor) {
    const m = valor.match(/^((?:RD\$|US\$|\$|€)?\s?\d[\d.,]*\s?%?)\s*(.*)$/) || valor.match(/^(s[ií]|yes|no)[,.]?\s+(.*)$/i);
    return m ? [m[1].trim(), m[2]] : null;
  }
  // las cifras cuentan desde donde estaban hasta su valor, con separador de miles
  function numero(el, txt, desde = 0, ms = 900) {
    const m = String(txt).match(/^(\D*)(\d[\d.,]*)(.*)$/);
    cancelAnimationFrame(el._c);
    if (!m || quieto()) { el.textContent = txt; return; }
    const fin = +m[2].replace(/[.,]/g, ''), sep = /,\d{3}/.test(m[2]) ? ',' : /\.\d{3}/.test(m[2]) ? '.' : '';
    const fmt = n => sep ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep) : String(n);
    const t0 = performance.now();
    const paso = t => {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      el.textContent = m[1] + fmt(Math.round(desde + (fin - desde) * e)) + m[3];
      if (k < 1) el._c = requestAnimationFrame(paso);
    };
    el._c = requestAnimationFrame(paso);
  }
  function pintaDato(campo, caja, visible) {
    const c = METRICAS.includes(campo) && cifra(visible);
    if (c) {
      caja.innerHTML = '<b></b> <span></span>';
      numero(caja.querySelector('b'), c[0]);
      caja.querySelector('span').textContent = c[1];
    } else descifra(caja, visible, 620);
    if (campo === 'nombre') {
      const av = ficha.querySelector('.voz-av'), ini = document.createElement('span');
      ini.textContent = visible.split(/\s+/).filter(x => x && !/\.$/.test(x)).slice(0, 2).map(x => x[0]).join('').toUpperCase();
      av.replaceChildren(ini);
      av.classList.add('lleno');
    }
  }
  // la calificación sale de lo averiguado: cada dato pesa, y la propia Lía puede fijarla
  function puntua() {
    const el = ficha.querySelector('.sc-n');
    if (!abierta || !el) return;
    const n = notaFija ?? CAMPOS.reduce((s, c) => s + (datos[c] ? PESO[c] : 0), 0);
    if (n !== nota || el.textContent === '0') numero(el, String(n), nota, 900);
    nota = n;
    ficha.querySelector('.sc-barra i').style.transform = `scaleX(${n / 100})`;
    const nivel = n >= 75 ? 'alto' : n >= 40 ? 'medio' : 'bajo', sc = ficha.querySelector('.voz-score');
    if (sc.dataset.nivel !== nivel) { sc.dataset.nivel = nivel; descifra(sc.querySelector('.sc-nivel'), L().niveles[nivel], 400); }
    for (const li of ficha.querySelectorAll('.sc-crit li')) li.classList.toggle('on', !!datos[li.dataset.c]);
  }
  // datos que ya estaban en la lista de prospección: entran sin volar, como al abrir la ficha en el CRM
  function prellena(obj) {
    abreFicha();
    for (const [campo, valor] of Object.entries(obj)) {
      if (!CAMPOS.includes(campo) || !valor) continue;
      datos[campo] = valor;
      const fila = ficha.querySelector(`[data-campo="${campo}"]`);
      fila.classList.add('lleno');
      pintaDato(campo, fila.querySelector('.val'), oculta(valor, campo));
    }
    puntua();
  }
  function confirma(campo) { ficha.querySelector(`[data-campo="${campo}"]`)?.classList.add('verificado'); }
  function busca(valor) {
    const claves = valor.split(/\s+/).map(normal).filter(x => x.length > 1);
    const ws = [...subs.querySelectorAll('.w')].reverse();
    const txt = w => normal(w.dataset.raw || w.textContent);
    return ws.filter(w => claves.includes(txt(w)) || (claves.length === 1 && txt(w).includes(claves[0]) && claves[0].length > 4));
  }
  const ALIAS = { name: 'nombre', business: 'empresa', company: 'empresa', negocio: 'empresa', need: 'necesidad', pain: 'necesidad', dolor: 'necesidad',
    volume: 'volumen', calls: 'volumen', llamadas: 'volumen', noshows: 'ausencias', no_shows: 'ausencias', inasistencia: 'ausencias',
    authority: 'decisor', decision_maker: 'decisor', impact: 'impacto', budget: 'impacto', perdida: 'impacto', contact: 'contacto',
    email: 'contacto', correo: 'contacto', telefono: 'contacto', whatsapp: 'contacto', phone: 'contacto', meeting: 'cita', reunion: 'cita' };
  // desde: de dónde sale volando el dato (una palabra del subtítulo, una cifra de otra tarjeta o el orbe)
  function guarda(campo, valor, desde) {
    campo = ALIAS[campo] || campo;
    valor = String(valor || '').trim().slice(0, 80);
    if (!CAMPOS.includes(campo) || !valor || datos[campo] === valor) return false;
    abreFicha();
    datos[campo] = valor;
    const fila = ficha.querySelector(`[data-campo="${campo}"]`);
    const caja = fila.querySelector('.val');
    const visible = oculta(valor, campo);
    const fuente = desde || campo === 'cita' ? null : busca(valor);
    fuente?.forEach(w => w.classList.add('dato', 'cogido'));
    const r = desde || (fuente?.length ? fuente[0].getBoundingClientRect() : null);
    vuela(visible, r, caja.parentNode.getBoundingClientRect(), () => {
      fila.classList.add('lleno');
      pintaDato(campo, caja, visible);
      puntua();
    });
    return true;
  }
  // la propia Lía puede calificar el lead: fija la nota y deja el motivo en una línea
  function califica(nivel, motivo) {
    nivel = String(nivel || '').toLowerCase();
    nivel = { high: 'alto', medium: 'medio', low: 'bajo', alta: 'alto', media: 'medio', baja: 'bajo', hot: 'alto', warm: 'medio', cold: 'bajo',
      caliente: 'alto', templado: 'medio', frio: 'bajo', 'frío': 'bajo' }[nivel] || nivel;
    const n = { bajo: 28, medio: 55, alto: 86 }[nivel];
    if (!n) return false;
    abreFicha();
    notaFija = n;
    puntua();
    ficha.querySelector('.sc-motivo').textContent = String(motivo || '').trim().slice(0, 90);
    lanza(ficha.querySelector('.voz-score').getBoundingClientRect(), 10, null, true);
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
    }
    if (ofrecer) for (const h of huecos) h.el.classList.toggle('ofrecido', ofrecer.includes(h));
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
  // hueco concreto por día de la semana (0 domingo) y hora; en la llamada grabada se fuerza libre
  function huecoFijo({ dia, hora }) {
    abreAgenda();
    const h = huecos.find(x => x.dia.getDay() === dia && x.hora === hora) || huecos.find(x => x.ok);
    if (h && !h.ok) { h.ok = true; h.el.className = 'libre'; h.el.title = ''; }
    return h;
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
    setTimeout(() => guarda('cita', nombreHueco(h)), 650);
    return nombreHueco(h, true);
  }

  // ---------- tarjetas de cada escena de demostración ----------
  const extras = [];
  function tarjeta(lado, clase) {
    const t = document.createElement('section');
    t.className = `voz-card voz-${lado} ${clase}`;
    hud.insertBefore(t, tele);
    extras.push(t);
    panel.classList.add('voz-con-hud');
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('on')));
    return t;
  }
  // la tarjeta se va hacia atrás y deja sitio a la siguiente
  function cierra(t) {
    if (!t) return;
    const i = extras.indexOf(t);
    if (i >= 0) extras.splice(i, 1);
    t.classList.remove('on');
    t.classList.add('sale');
    setTimeout(() => t.remove(), quieto() ? 0 : 700);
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
    corrige, corta, audio, oye, telemetria, tarjeta, cierra, sincro, capa: hud,
    fx: { lanza, descifra, vuela, numero, quieto },
    ficha: { prellena, guarda, confirma, califica, caja: campo => ficha.querySelector(`[data-campo="${campo}"] .val`) },
    agenda: { ofrece: pares => { abreAgenda(); const hs = pares.map(p => huecoFijo(p)); abreAgenda(hs); return hs; }, reserva: p => agenda_(null, null, huecoFijo(p)) },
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
      ficha.classList.add('terminada'); agenda.classList.add('terminada'); extras.forEach(t => t.classList.add('terminada'));
      if (!abierta) return;
      const est = ficha.querySelector('.voz-est');
      if (Object.keys(datos).length) {
        ficha.classList.add('enviada');
        const d = new Date(), id = '#HE-' + String(d.getTime()).slice(-4);
        descifra(est, `${L().crm} · ${id}`, 700);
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
      for (const t of extras.splice(0)) { t.classList.remove('on'); setTimeout(() => t.remove(), 900); }
      datos = {}; abierta = false; dias = []; huecos = []; elegido = null; conHerramientas = false; nota = 0; notaFija = null;
      relojesSincro.forEach(clearTimeout); relojesSincro = [];
      setTimeout(() => { if (!abierta) ficha.replaceChildren(); if (!dias.length) agenda.replaceChildren(); }, 600);
    }
  };
}
