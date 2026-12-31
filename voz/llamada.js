// Llamada de ejemplo de Lía: una llamada en frío completa, con voces reales. Suena el tono, contesta
// la doctora y Lía abre, descubre, calcula, demuestra, rebate y cierra, mientras la ficha del lead se
// califica sola y cada argumento aparece en pantalla en el instante en que se dice.
//
// Sonido: solo lo que existiría en una llamada grabada. Lía suena limpia; la doctora llega por la línea
// telefónica (banda de 300 a 3400 Hz); el tono de llamada es el norteamericano (440 + 480 Hz, 2 s), que
// es el de República Dominicana. La interfaz no hace ruidos.
//
// Las voces están en voz/llamada/<idioma>/: un mp3 por frase y tiempos.json con el instante de cada
// palabra. Si faltan, la llamada se ve igual con tiempos estimados y sin sonido.
import { CAPITULOS, LEAD, LINEAS } from './guion.js?v=1';

const TXT = {
  es: {
    saliente: 'Llamada saliente', tu: 'Paola', calc: 'La cuenta', calcEst: 'Con sus números',
    filas: ['llamadas sin contestar por semana', 'son pacientes nuevos', 'por paciente', 'por semana'], mes: 'Pierde al mes', semanas: '× 4,33 semanas',
    puede: 'Lo que puedo hacer', puedeEst: 'Ella elige', elegida: 'Lo eligió ella',
    finT: 'Reunión agendada', finN: 'La ficha ya está en el CRM. Ahora pruébala tú.',
    ops: [['Contestar tu WhatsApp', 'A cualquier hora, también de noche'], ['Confirmar cada cita', 'Por teléfono, el día antes'], ['Recuperar pacientes', 'Llamo a quien dejó de venir']],
    cita: 'Llamada a paciente', est: ['Confirmando', 'Reprogramando', 'Confirmada'], pac: 'Carlos Peña', trat: 'Limpieza dental · 45 min', dra: 'Dra. Méndez',
    horas: ['10:00', '16:30', '09:00'], wa: 'Confirmación enviada por WhatsApp', lista: d => `El ${d} a las 10:00 pasa a tu lista de espera`,
    roi: 'Retorno', roiEst: 'Cada mes', roiN: 'pacientes nuevos sin contestar', paga: '5 citas pagan el servicio', pierde: 'Lo que hoy se pierde', gratis: 'Diagnóstico gratis',
    dias: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], mesC: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
  },
  en: {
    saliente: 'Outbound call', tu: 'Paula', calc: 'The math', calcEst: 'Her numbers',
    filas: ['unanswered calls a week', 'are new patients', 'per patient', 'a week'], mes: 'Lost per month', semanas: '× 4.33 weeks',
    puede: 'What I can do', puedeEst: 'She picks', elegida: 'Her pick',
    finT: 'Meeting booked', finN: 'The lead card is already in the CRM. Now try her yourself.',
    ops: [['Answer your WhatsApp', 'Any hour, nights included'], ['Confirm every appointment', 'By phone, the day before'], ['Win back patients', 'I call those who stopped coming']],
    cita: 'Call to a patient', est: ['Confirming', 'Rescheduling', 'Confirmed'], pac: 'Carlos Peña', trat: 'Teeth cleaning · 45 min', dra: 'Dr. Mendez',
    horas: ['10:00 am', '4:30 pm', '9:00 am'], wa: 'Confirmation sent on WhatsApp', lista: d => `${d} at 10:00 am goes to your waitlist`,
    roi: 'Return', roiEst: 'Every month', roiN: 'new patients left unanswered', paga: '5 appointments pay for the service', pierde: 'What is lost today', gratis: 'Free diagnosis',
    dias: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], mesC: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  }
};
// silencios entre turnos (ms): quien contesta una pregunta tarda un poco; el agente responde sin hacerse esperar
const PAUSA = { l04: 700, l14: 600, l20: 420, l22: 650 };
const INTRO = 3600, COLA = 900;
const SVG = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICO = {
  wa: '<path d="M4.5 19.5 5.6 16A7.6 7.6 0 1 1 8.4 18.6z"/><path d="M9.4 8.6c.2 2.4 2.2 4.6 4.8 5l.9-1.1 1.7.8c-.2 1.1-1.2 1.7-2.3 1.5-2.8-.5-5.1-2.8-5.5-5.6-.2-1.1.4-2 1.5-2.3l.8 1.7z"/>',
  tel: '<path d="M6 3.5h2.8l1.6 4.2-2 1.4a10.6 10.6 0 0 0 6.5 6.5l1.4-2 4.2 1.6v2.8a2 2 0 0 1-2 2A16 16 0 0 1 4 5.5a2 2 0 0 1 2-2z"/>',
  vuelve: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9"/>',
  check: '<path d="m6 12.5 4 4 8-9"/>',
  lista: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M17 7v6M14 10h6"/>'
};
const TICKS = '<svg class="wa-tk" viewBox="0 0 18 11" aria-hidden="true"><path d="m1 6 3 3 6-7M7 9l1 .5 6-7.5"/></svg>';
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
const cab = (titulo, estado) => `<div class="voz-cab"><h4>${titulo}</h4><span class="voz-est">${estado}</span></div>`;
function siguiente(desde, dow) {
  const d = new Date(desde);
  d.setHours(12, 0, 0, 0);
  do d.setDate(d.getDate() + 1); while (d.getDay() !== dow || (d.getMonth() === 0 && d.getDate() === 1) || (d.getMonth() === 11 && d.getDate() === 25));
  return d;
}

export function crearLlamada({ panel, contenido, hud, reducido, nivel }) {
  const fx = hud.fx;
  const orbe = contenido.querySelector('.voz-orbe');
  const quieto = () => reducido.matches;

  // ---------- capas: rótulo de marcado, guía de capítulos y línea de tiempo ----------
  const rotulo = document.createElement('div');
  rotulo.className = 'voz-rotulo';
  rotulo.setAttribute('aria-hidden', 'true');
  orbe.append(rotulo);
  const guia = document.createElement('p');
  guia.className = 'voz-guia';
  guia.setAttribute('aria-hidden', 'true');
  guia.innerHTML = '<span class="n"><b></b><span></span></span><b class="t"></b><i class="nota"></i>';
  const linea = document.createElement('div');
  linea.className = 'voz-linea';
  linea.setAttribute('aria-hidden', 'true');
  linea.innerHTML = '<span class="tc">00:00:00</span><div class="pistas"><div class="caps"></div><div class="pista lia"></div><div class="pista tu"></div><i class="cabezal"></i></div><span class="tc fin"></span>';
  hud.capa.append(guia, linea);
  const tc = ms => { const f = Math.floor(ms / 1000 * 30); return [Math.floor(f / 1800), Math.floor(f / 30) % 60, f % 30].map(x => String(x).padStart(2, '0')).join(':'); };

  // ---------- audio ----------
  let ctx = null, master, liaBus, telBus, analizador, onda, ruido;
  function curva(k) {
    const n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
    return c;
  }
  function filtro(tipo, f, q, g) {
    const b = ctx.createBiquadFilter();
    b.type = tipo; b.frequency.value = f; b.Q.value = q;
    if (g) b.gain.value = g;
    return b;
  }
  function audio() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); } catch { return null; }
    master = ctx.createGain();
    master.gain.value = 0.92;
    // un limitador suave al final: nada llega a saturar aunque se junten tono y voz
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -4; lim.knee.value = 4; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.12;
    master.connect(lim).connect(ctx.destination);
    liaBus = ctx.createGain();
    analizador = ctx.createAnalyser();
    analizador.fftSize = 1024;
    onda = new Float32Array(analizador.fftSize);
    liaBus.connect(analizador);
    liaBus.connect(master);
    // la doctora, por la línea: dos polos a cada lado de la banda telefónica, algo de presencia y la
    // saturación justa de un micrófono de auricular
    telBus = ctx.createGain();
    const cadena = [filtro('highpass', 300, 0.71), filtro('highpass', 300, 0.71), filtro('peaking', 1800, 0.9, 3.5),
      Object.assign(ctx.createWaveShaper(), { curve: curva(1.8), oversample: '2x' }), filtro('lowpass', 3400, 0.71), filtro('lowpass', 3400, 0.71)];
    const sal = ctx.createGain();
    sal.gain.value = 1.15;
    cadena.reduce((a, b) => a.connect(b), telBus).connect(sal).connect(master);
    // ruido de línea abierta, muy bajo, solo mientras habla ella (como el ruido de confort de una llamada)
    const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let p = 0;
    for (let i = 0; i < n; i++) { p = 0.97 * p + 0.03 * (Math.random() * 2 - 1); d[i] = p * 3.2; }
    const fuente = ctx.createBufferSource();
    fuente.buffer = b; fuente.loop = true;
    ruido = ctx.createGain();
    ruido.gain.value = 0;
    fuente.connect(ruido).connect(telBus);
    fuente.start();
    return ctx;
  }
  // tono de llamada: 440 + 480 Hz, 2 s sonando y 4 s en silencio
  function timbre(t) {
    const g = ctx.createGain(), o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
    o1.frequency.value = 440; o2.frequency.value = 480;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.07, t + 0.015);
    g.gain.setValueAtTime(0.07, t + 1.985);
    g.gain.linearRampToValueAtTime(0, t + 2);
    o1.connect(g); o2.connect(g); g.connect(telBus);
    o1.start(t); o2.start(t); o1.stop(t + 2.05); o2.stop(t + 2.05);
    return [o1, o2, g];
  }
  // descolgar y colgar: el chasquido corto de la línea al abrirse o cerrarse
  function chasquido(t, fuerza = 1) {
    const n = Math.floor(ctx.sampleRate * 0.03), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.12)) * (i < 40 ? 1.6 : 1);
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; g.gain.value = 0.16 * fuerza;
    s.connect(g).connect(telBus);
    s.start(t);
  }

  // ---------- voces: se descargan comprimidas y se decodifican justo antes de sonar ----------
  // tiempos.json pesa unos 3 KB y basta para rotular la duración; los mp3 se piden al pulsar
  const cargas = {}, relojes = {};
  const VOCES_V = 1;
  function tiemposDe(lang) {
    if (!relojes[lang]) relojes[lang] = fetch(`/voz/llamada/${lang}/tiempos.json?v=${VOCES_V}`)
      .then(r => { if (!r.ok) throw new Error('sin voces'); return r.json(); })
      .catch(() => { relojes[lang] = null; return null; });
    return relojes[lang];
  }
  // Las frases se piden en el orden de la llamada, de tres en tres: las primeras llegan enseguida y la
  // llamada descuelga sin esperar al resto, que sigue bajando mientras se habla (en móvil lento, las 27
  // frases juntas tardaban más que el tono). crudos guarda una promesa por frase; null si esa frase falla.
  const LANES = 3, PRIMERAS = 4;
  function precargar(lang) {
    lang = lang === 'en' ? 'en' : 'es';
    if (!cargas[lang]) cargas[lang] = tiemposDe(lang).then(tiempos => {
      if (!tiempos) { cargas[lang] = null; return null; }
      const base = `/voz/llamada/${lang}/`, crudos = {}, carriles = Array(LANES).fill(Promise.resolve());
      LINEAS[lang].forEach((l, i) => {
        const k = i % LANES;
        crudos[l.id] = carriles[k] = carriles[k].then(() => fetch(`${base}${l.id}.mp3?v=${VOCES_V}`)
          .then(a => a.ok ? a.arrayBuffer() : null).catch(() => null))
          .then(b => { if (!b) cargas[lang] = null; return b; });   // la próxima vez se vuelve a pedir
      });
      return { tiempos, crudos };
    });
    return cargas[lang];
  }
  // listas para descolgar: los tiempos y las primeras frases
  const arranque = lang => precargar(lang).then(d => d && Promise.all(LINEAS[lang].slice(0, PRIMERAS).map(l => d.crudos[l.id]))
    .then(xs => xs.every(Boolean) ? d : null));

  // ---------- plan: cuándo empieza cada frase y cada palabra ----------
  function estima(l) {
    const d = 260 + l.t.length * (l.q === 'lia' ? 62 : 58);
    const starts = [...l.t.matchAll(/\S+/g)].map(m => m.index);
    return { d, w: starts.map(o => Math.round(120 + o / l.t.length * (d - 300))) };
  }
  function plan(lang, tiempos, intro) {
    let t = intro, prev = null;
    const lineas = LINEAS[lang].map(l => {
      const tm = tiempos?.[l.id] || estima(l);
      if (prev) t += PAUSA[l.id] ?? (prev.q === l.q ? 650 : prev.q === 'lia' ? 380 : 300);
      // la pausa cuenta desde que calla una voz hasta que habla la otra: se descuenta el aire inicial del archivo
      const aire = Math.min(tm.w?.[0] || 0, 400);
      const x = { ...l, ini: t - aire, d: tm.d, w: tm.w, g: tm.g || 0, palabras: l.t.split(/\s+/) };
      t = x.ini + tm.d;
      prev = l;
      return x;
    });
    return { lineas, total: t + COLA, id: Object.fromEntries(lineas.map(l => [l.id, l])) };
  }

  // ---------- reproducción ----------
  let gen = 0, run = null;
  function parar() {
    gen++;
    if (run) {
      cancelAnimationFrame(run.raf);
      run.relojes.forEach(clearTimeout);
      for (const s of run.fuentes) { try { s.stop(); } catch {} }
      if (ctx && ruido) ruido.gain.cancelScheduledValues(ctx.currentTime), ruido.gain.setValueAtTime(0, ctx.currentTime);
      run = null;
    }
    orbe.classList.remove('con-rotulo', 'rotulo-sale');
    linea.classList.remove('on');
    guia.classList.remove('on', 'final');
    nivel(0);
  }

  async function reproducir(lang, { alFin }) {
    parar();
    lang = lang === 'en' ? 'en' : 'es';
    const g = gen, T = TXT[lang], P = LEAD[lang];
    const conSonido = !!audio();
    const r = run = { relojes: [], fuentes: [], timbres: [], raf: 0, ev: [], i: 0 };
    const vivo = () => g === gen;
    const espera = (ms, f) => r.relojes.push(setTimeout(() => vivo() && f(), ms));

    // la llamada sale de la lista de prospección: la ficha ya trae nombre, negocio y teléfono (entra al descolgar)
    hud.limpia();
    panel.dataset.sim = '1';
    panel.dataset.mode = 'connecting';
    marca(T, P);

    // el tono suena mientras llegan las voces; si tardan, la llamada sigue sonando
    const t0c = conSonido ? ctx.currentTime + 0.12 : 0, p0 = performance.now() + 120;
    if (conSonido) for (let k = 0; k < 4; k++) r.timbres.push(...timbre(t0c + 0.25 + k * 6));
    const datos = await Promise.race([arranque(lang), new Promise(res => setTimeout(() => res('lento'), 12000))]);
    if (!vivo()) return;
    const voces = datos && datos !== 'lento' ? datos : null;
    const sonido = conSonido && !!voces;
    const reloj = () => sonido ? (ctx.currentTime - t0c) * 1000 : performance.now() - p0;
    // descuelga en el primer silencio del tono que llegue después de tener las voces (2,2 s a 6 s de cada ciclo)
    let intro = INTRO;
    const ya = reloj();
    if (ya + 400 > INTRO) { const ciclo = Math.floor((ya + 400 - 250) / 6000); intro = Math.max(ya + 400, 250 + ciclo * 6000 + 2600); }
    const P_ = plan(lang, voces?.tiempos, intro);
    if (sonido) {
      const corte = t0c + (intro - 400) / 1000;
      for (const n of r.timbres) {
        if (n instanceof GainNode) { n.gain.cancelScheduledValues(corte); n.gain.setValueAtTime(0, corte); }
        else { try { n.stop(corte); } catch {} }
      }
      chasquido(corte);
    } else if (conSonido) r.timbres.forEach(n => { if (!(n instanceof GainNode)) { try { n.stop(); } catch {} } });

    // eventos de la llamada, en orden de tiempo
    const ev = r.ev;
    const en = (id, palabra, f, mas = 0) => {
      const l = P_.id[id];
      let t = l.ini;
      if (palabra === 'fin') t = l.ini + l.d;
      else if (palabra != null) { const k = l.palabras.findIndex(p => norm(p).includes(norm(palabra))); t = l.ini + (k >= 0 ? l.w[k] : 0); }
      ev.push({ t: t + mas, f });
    };
    ev.push({ t: intro - 450, f: () => orbe.classList.add('rotulo-sale') });
    // la ficha del CRM entra cuando el rótulo de marcado se retira: nunca se tapan
    ev.push({ t: intro - 300, f: () => hud.ficha.prellena({ nombre: P.nombre, empresa: P.negocio, contacto: P.whatsapp }) });
    ev.push({ t: intro + 300, f: () => orbe.classList.remove('con-rotulo', 'rotulo-sale') });
    P_.lineas.forEach((l, k) => {
      ev.push({ t: l.ini, f: () => {
        panel.dataset.mode = l.q === 'lia' ? 'speaking' : 'listening';
        hud.sincro(l.q, l.t, l.w, l.q === 'tu' ? T.dra : null);
        if (l.cap != null) capitulo(lang, l.cap);
        if (sonido && l.q === 'tu') rampa(ruido.gain, 0.012, t0c + l.ini / 1000);
      } });
      ev.push({ t: l.ini + l.d, f: () => {
        if (l.q === 'lia') panel.dataset.mode = 'listening';
        if (sonido && l.q === 'tu') rampa(ruido.gain, 0, t0c + (l.ini + l.d) / 1000);
      } });
    });
    escenas(lang, T, P, en, espera);
    const ultima = P_.lineas[P_.lineas.length - 1];
    ev.push({ t: ultima.ini + ultima.d + 350, f: () => { if (sonido) chasquido(ctx.currentTime + 0.01, 0.7); } });
    ev.push({ t: P_.total, f: () => {
      linea.classList.add('acabada'); hud.fin();
      // la guía de capítulos cierra con el resultado de la llamada, en su mismo sitio: nada se mueve
      guia.classList.remove('cambia'); void guia.offsetWidth; guia.classList.add('cambia', 'final');
      guia.querySelector('.t').textContent = T.finT;
      guia.querySelector('.nota').textContent = T.finN;
      alFin?.();
    } });
    ev.sort((a, b) => a.t - b.t);
    montaLinea(lang, P_);

    // bucle: dispara eventos, programa las voces con antelación y mueve el orbe con la voz de Lía
    const pedidas = new Set();
    let lv = 0, fase = 0;
    const tick = () => {
      if (!vivo()) return;
      const t = reloj();
      while (r.i < ev.length && ev[r.i].t <= t) ev[r.i++].f();
      if (sonido) for (const l of P_.lineas) {
        if (pedidas.has(l.id) || l.ini - t > 2500) continue;
        pedidas.add(l.id);
        voces.crudos[l.id].then(cr => cr && vivo() ? ctx.decodeAudioData(cr.slice(0)) : null).then(buf => {
          if (!buf || !vivo()) return;
          const s = ctx.createBufferSource(), g = ctx.createGain();
          s.buffer = buf;
          g.gain.value = Math.pow(10, l.g / 20);   // nivelado por frase (medido en LUFS al generar)
          s.connect(g).connect(l.q === 'lia' ? liaBus : telBus);
          const cuando = t0c + l.ini / 1000, tarde = ctx.currentTime - cuando;
          if (tarde > buf.duration - 0.25) return;   // llegó cuando la frase ya había pasado: queda en subtítulos
          if (tarde > 0) s.start(0, tarde); else s.start(cuando);
          r.fuentes.push(s);
        }, () => {});
      }
      // nivel del orbe: la voz real de Lía o, sin sonido, una envolvente de habla
      let a = 0;
      if (sonido) {
        analizador.getFloatTimeDomainData(onda);
        let s = 0; for (let i = 0; i < onda.length; i += 2) s += onda[i] * onda[i];
        a = Math.min(1, Math.sqrt(s / (onda.length / 2)) * 4.2);
      } else if (panel.dataset.mode === 'speaking' && !quieto()) {
        fase += 0.15;
        a = Math.max(0, 0.42 + 0.3 * Math.sin(fase * 2.3) + 0.22 * Math.sin(fase * 5.1));
      }
      lv += (a - lv) * (a > lv ? 0.55 : 0.2);
      nivel(quieto() ? 0 : lv);
      pintaLinea(t, P_.total);
      r.raf = requestAnimationFrame(tick);
    };
    r.raf = requestAnimationFrame(tick);
    return P_.total;
  }
  function rampa(param, v, t) {
    param.cancelScheduledValues(t);
    param.setTargetAtTime(v, t, 0.03);
  }

  // ---------- rótulo de marcado ----------
  function marca(T, P) {
    rotulo.innerHTML = `<small>${T.saliente}</small><strong>${P.marca.map(w => `<span><i>${w}</i></span>`).join(' ')}</strong><em>${P.ciudad} · ${P.tel.replace(/^(\d{3}) \d{3} (\d{4})$/, '$1 ••• $2')}</em>`;
    if (quieto()) return;
    orbe.classList.remove('con-rotulo', 'rotulo-sale');
    void orbe.offsetWidth;
    orbe.classList.add('con-rotulo');
  }

  // ---------- capítulos y línea de tiempo ----------
  function capitulo(lang, k) {
    const c = CAPITULOS[lang][k], n = CAPITULOS[lang].length;
    guia.classList.add('on');
    guia.classList.remove('cambia');
    void guia.offsetWidth;
    guia.classList.add('cambia');
    guia.querySelector('.n b').textContent = String(k + 1).padStart(2, '0');
    guia.querySelector('.n span').textContent = '/' + String(n).padStart(2, '0');
    guia.querySelector('.t').textContent = c.t;
    guia.querySelector('.nota').textContent = c.n;
    linea.querySelectorAll('.caps i').forEach((x, i) => x.classList.toggle('hecho', i <= k));
  }
  let clips = [];
  function montaLinea(lang, P_) {
    const pistas = { lia: linea.querySelector('.lia'), tu: linea.querySelector('.tu') }, caps = linea.querySelector('.caps');
    pistas.lia.replaceChildren(); pistas.tu.replaceChildren(); caps.replaceChildren();
    for (const l of P_.lineas) {
      const c = document.createElement('i');
      c.style.left = (l.ini / P_.total * 100) + '%';
      c.style.width = Math.max(0.5, l.d / P_.total * 100 - 0.25) + '%';
      c._a = l.ini; c._b = l.ini + l.d;
      pistas[l.q].append(c);
      if (l.cap != null) {
        const m = document.createElement('i');
        m.style.left = (l.ini / P_.total * 100) + '%';
        m.title = CAPITULOS[lang][l.cap].t;
        caps.append(m);
      }
    }
    clips = [...linea.querySelectorAll('.pista i')];
    linea.querySelector('.fin').textContent = tc(P_.total);
    linea.querySelector('.tc').textContent = tc(0);
    linea.querySelector('.cabezal').style.left = '0%';
    ultimaX = -1; ultimoTc = '';
    linea.classList.remove('acabada');
    linea.classList.add('on');
  }
  let ultimoTc = '', ultimaX = -1;
  const tcEl = linea.querySelector('.tc'), cabezal = linea.querySelector('.cabezal');
  function pintaLinea(t, total) {
    const x = Math.max(0, Math.min(t, total));
    const s = tc(x);
    if (s !== ultimoTc) { tcEl.textContent = s; ultimoTc = s; }
    const pct = Math.round(x / total * 2000) / 20;
    if (pct !== ultimaX) { cabezal.style.left = pct + '%'; ultimaX = pct; }
    for (const c of clips) { c.classList.toggle('ahora', x >= c._a && x <= c._b); c.classList.toggle('hecho', x > c._b); }
  }

  // ---------- lo que se ve en cada capítulo ----------
  const golpe = el => { el.classList.remove('golpe'); void el.offsetWidth; el.classList.add('golpe'); };
  const chispas = (el, n = 12) => fx.lanza(el.getBoundingClientRect(), n, null, true);
  // la palabra del subtítulo que acaba de sonar, para que el dato salga de ahí
  const palabra = txt => [...contenido.querySelectorAll('.voz-subs .sub:not(.viejo) .w')].reverse().find(w => norm(w.textContent).includes(norm(txt)))?.getBoundingClientRect();
  const lineaTu = () => contenido.querySelector('.voz-subs .sub.tu:not(.viejo)')?.getBoundingClientRect();
  const mon = (P, n) => P.moneda + n.toLocaleString('en-US');

  function escenas(lang, T, P, en, espera) {
    const es = lang === 'es', f = hud.ficha;
    const w = es
      ? { cosas: 'cosas', treinta: 'treinta', dos: 'Dos', yo: 'Yo', mitad: 'treinta', nuevos: 'nuevos', valor: '2,500', semana: '37,500', mes: '160', visto: 'mucho',
          wa: 'WhatsApp', conf: 'confirmo', recu: 'recupero', sirve: 'sirve', elige: 'confirmar', ensena: 'enseño', jueves: 'jueves', puede: 'puede',
          huecos: 'huecos', muevo: 'muevo', wa2: 'WhatsApp', espera: 'espera', entiendo: 'entiendo', cinco: 'cinco', mas: 'más', gratis: 'gratis',
          mie: 'miércoles', jue: 'jueves', tres: 'tres', d1717: '17', correcto: 'Correcto' }
      : { cosas: 'Both', treinta: 'thirty', dos: 'Two', yo: 'Me', mitad: 'thirty', nuevos: 'patients', valor: '250', semana: '3,750', mes: '16,000', visto: 'lot',
          wa: 'WhatsApp', conf: 'confirm', recu: 'win', sirve: 'helps', elige: 'Confirming', ensena: 'show', jueves: 'Thursday', puede: 'make',
          huecos: 'slots', muevo: 'move', wa2: 'WhatsApp', espera: 'waitlist', entiendo: 'get', cinco: 'five', mas: 'more', gratis: 'free',
          mie: 'Wednesday', jue: 'Thursday', tres: 'three', d1717: '17', correcto: 'Right' };

    // apertura: contesta quien buscábamos
    en('l02', null, () => f.confirma('nombre'), 500);
    // problema y descubrimiento: cada respuesta suya entra en la ficha desde sus propias palabras
    en('l06', w.cosas, () => f.guarda('necesidad', P.dolor, lineaTu()), 250);
    en('l08', w.treinta, () => f.guarda('volumen', P.volumen, palabra(w.treinta)), 200);
    en('l10', w.dos, () => f.guarda('ausencias', P.ausencias, palabra(w.dos)), 300);
    en('l12', w.yo, () => f.guarda('decisor', P.decisor, lineaTu()), 500);

    // impacto: la cuenta se arma con sus números mientras Lía la dice
    let cu, ops, cita, roi;
    en('l13', null, () => {
      cu = hud.tarjeta('der', 'voz-cuenta');
      cu.innerHTML = `${cab(T.calc, T.calcEst)}
        <ol class="cu-filas">
          <li><i></i><b data-v="30"></b><span>${T.filas[0]}</span></li>
          <li><i>×</i><b data-v="${P.nuevos}"></b><span>${T.filas[1]}</span></li>
          <li><i>×</i><b data-v="${mon(P, P.valor)}"></b><span>${T.filas[2]}</span></li>
          <li class="tot"><i>=</i><b data-v="${mon(P, P.semana)}"></b><span>${T.filas[3]}</span></li>
        </ol>
        <div class="cu-mes"><small>${T.mes}<em>${T.semanas}</em></small><b></b></div>`;
    }, 150);
    const fila = k => { const li = cu?.querySelectorAll('.cu-filas li')[k]; if (!li) return; li.classList.add('ve'); const b = li.querySelector('b'); fx.numero(b, b.dataset.v, 0, 650); };
    en('l13', w.treinta, () => fila(0));
    en('l13', w.nuevos, () => fila(1));
    en('l13', w.valor, () => fila(2));
    en('l13', w.semana, () => fila(3));
    en('l13', w.mes, () => {
      const m = cu?.querySelector('.cu-mes');
      if (!m) return;
      m.classList.add('ve');
      fx.numero(m.querySelector('b'), mon(P, P.mes), 0, 1100);
    });
    en('l14', w.visto, () => { const b = cu?.querySelector('.cu-mes b'); if (b) { chispas(b, 10); f.guarda('impacto', P.impacto, b.getBoundingClientRect()); } });

    // demostración: Lía enumera lo que puede hacer y ella elige
    en('l15', null, () => {
      hud.cierra(cu);
      ops = hud.tarjeta('der', 'voz-ops');
      ops.innerHTML = `${cab(T.puede, T.puedeEst)}<ul class="op-lista">${T.ops.map(([b, s], k) =>
        `<li><span class="ico">${SVG(ICO[['wa', 'tel', 'vuelve'][k]])}</span><div><b>${b}</b><small>${s}</small></div><i class="ok">${SVG(ICO.check)}</i></li>`).join('')}</ul>`;
    }, 200);
    const di = k => ops?.querySelectorAll('.op-lista li')[k]?.classList.add('dicha');
    en('l15', w.wa, () => di(0));
    en('l15', w.conf, () => di(1));
    en('l15', w.recu, () => di(2));
    en('l15', w.sirve, () => ops?.classList.add('pregunta'));
    en('l16', w.elige, () => {
      if (!ops) return;
      ops.classList.remove('pregunta');
      ops.classList.add('elegido');
      const li = ops.querySelectorAll('.op-lista li')[1];
      li.classList.add('elegida');
      const e = ops.querySelector('.voz-est');
      e.classList.add('ok');
      fx.descifra(e, T.elegida, 400);
      chispas(li, 12);
    }, 150);

    // el ejemplo: así confirmaría una cita de su clínica
    const jue = siguiente(new Date(), 4), op1 = siguiente(jue, 5), op2 = siguiente(op1, 1);
    const fecha = d => `<small>${T.dias[d.getDay()].slice(0, 3)}</small><b>${d.getDate()}</b><small>${T.mesC[d.getMonth()]}</small>`;
    const est = (t, k) => { const e = cita?.querySelector('.voz-est'); if (!e) return; e.className = 'voz-est ' + (k || ''); fx.descifra(e, t, 400); };
    en('l17', w.ensena, () => {
      hud.cierra(ops);
      cita = hud.tarjeta('der', 'voz-cita');
      cita.innerHTML = `${cab(T.cita, T.est[0])}
        <div class="ct-quien"><span class="voz-av lleno"><span>CP</span></span><p><b class="nom">${T.pac}</b><small>${T.trat}</small></p></div>
        <div class="ct-hora"><div class="ct-dia">${fecha(jue)}</div><div class="ct-h"><span class="vieja">${T.horas[0]}</span><span class="nueva"></span><small>${T.dra}</small></div></div>
        <div class="ct-opc"><span>${fecha(op1)}<em>${T.horas[1]}</em></span><span>${fecha(op2)}<em>${T.horas[2]}</em></span></div>
        <p class="ct-wa"><span class="wa-av">${SVG(ICO.wa)}</span><span>${T.wa}</span>${TICKS}</p>
        <p class="ct-lista">${SVG(ICO.lista)}<span>${T.lista(T.dias[jue.getDay()])}</span></p>`;
      cita.querySelector('.voz-est').classList.add('amb');
    });
    en('l17', w.jueves, () => { const d = cita?.querySelector('.ct-dia'); if (d) golpe(d); });
    en('l18', w.puede, () => { est(T.est[1], 'amb'); cita?.classList.add('tacha'); }, 150);
    en('l19', w.huecos, () => cita?.classList.add('opc'));
    en('l19', w.muevo, () => {
      if (!cita) return;
      cita.querySelector('.ct-opc span').classList.add('elegida');
      cita.classList.add('movida');
      espera(420, () => {
        if (!cita) return;
        cita.querySelector('.ct-dia').innerHTML = fecha(op1);
        golpe(cita.querySelector('.ct-dia'));
        fx.descifra(cita.querySelector('.nueva'), T.horas[1], 500);
        est(T.est[2], 'ok');
        chispas(cita.querySelector('.ct-hora'));
      });
    });
    en('l19', w.wa2, () => { cita?.classList.add('con-wa'); espera(1100, () => cita?.querySelector('.ct-wa')?.classList.add('leido')); });
    en('l19', w.espera, () => cita?.classList.add('lista'));

    // objeción: el precio, puesto al lado de lo que ya pierde
    en('l21', w.entiendo, () => {
      hud.cierra(cita);
      roi = hud.tarjeta('der', 'voz-roi');
      roi.innerHTML = `${cab(T.roi, T.roiEst)}
        <div class="ro-top"><b>0</b><span>${T.roiN}</span></div>
        <div class="ro-puntos">${Array.from({ length: 65 }, (_, k) => `<i style="--k:${k}"></i>`).join('')}</div>
        <ul class="ro-ley"><li class="paga">${T.paga}</li><li class="pierde">${T.pierde}</li></ul>
        <p class="ro-sello">${T.gratis}</p>`;
      fx.numero(roi.querySelector('.ro-top b'), '65', 0, 1400);
    });
    en('l21', w.cinco, () => {
      if (!roi) return;
      roi.classList.add('paga');
      roi.querySelectorAll('.ro-puntos i').forEach((x, i) => { if (i < 5) { x.style.setProperty('--d', i * 70 + 'ms'); x.classList.add('ok'); } });
    });
    en('l21', w.mas, () => {
      if (!roi) return;
      roi.classList.add('pierde');
      roi.querySelectorAll('.ro-puntos i').forEach((x, i) => { if (i >= 5) { x.style.setProperty('--d', (i - 5) * 14 + 'ms'); x.classList.add('no'); } });
    });
    en('l21', w.gratis, () => { roi?.classList.add('sellado'); });

    // cierre: dos opciones en la agenda, ella elige, queda reservado y la confirmación va a su WhatsApp
    const MIE = { dia: 3, hora: '15:00' }, JUE = { dia: 4, hora: '09:00' };
    en('l22', null, () => hud.cierra(roi), 100);
    en('l22', null, () => hud.agenda.ofrece([]), 450);
    en('l22', w.mie, () => hud.agenda.ofrece([MIE]));
    en('l22', w.jue, () => hud.agenda.ofrece([MIE, JUE]));
    en('l23', w.tres, () => hud.agenda.reserva(MIE), 250);
    en('l24', w.d1717, () => { const c = contenido.querySelector('.voz-ficha [data-campo=contacto]'); if (c) golpe(c); });
    en('l25', w.correcto, () => f.confirma('contacto'), 200);
  }

  return {
    precargar, reproducir, parar,
    // la duración real de la llamada, para ponerla en el botón
    async duracion(lang) {
      lang = lang === 'en' ? 'en' : 'es';
      const t = await tiemposDe(lang);
      return t ? plan(lang, t, INTRO).total : null;
    }
  };
}
