import { crearHud } from './hud.js?v=6';
const root = document.querySelector('.voz');
const en = document.documentElement.lang.startsWith('en');
const tr = (es, eng) => en ? eng : es;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const panel = root.querySelector('.voz-panel');
const orb = root.querySelector('.voz-orbe .ld-caja');
const call = root.querySelector('button');
const language = root.querySelector('select');
language.value = en ? 'en' : 'es';
const label = call.querySelector('span');
const status = root.querySelector('[role=status]');
const initial = status.textContent;
const idle = label.textContent;
let session, pending, visible, meter, silence, duration, connectionDeadline;
let level = 0;
// Las voces viven en el agente: latina (es-MX) por defecto y nativa (en-US) en el preset de inglés.
const VOZ = { es: 'Voz ES-MX', en: 'Voice EN-US', fr: 'Voix FR', 'pt-br': 'Voz PT-BR' };
const sim = new URLSearchParams(location.search).get('lia') === 'sim';
const hud = crearHud({ panel, contenido: root.querySelector('.voz-content'), orbe: root.querySelector('.voz-orbe'), idioma: () => language.value, reducido: reduced });
const shell = orb.parentElement;
const minute = 60000;
const historyKey = 'lia-demo-v2';
let starts = [];
function allowed(record = false) {
  const now = Date.now();
  try { starts = JSON.parse(localStorage.getItem(historyKey) || '[]'); } catch {}
  starts = (Array.isArray(starts) ? starts : []).filter(t => t > now - 10*minute && t <= now);
  if (starts.length >= 3) return false;
  if (record) {
    starts.push(now);
    try { localStorage.setItem(historyKey, JSON.stringify(starts)); } catch {}
  }
  return true;
}
function listenTimeout() {
  clearTimeout(silence);
  if (panel.dataset.mode !== 'listening') return;
  silence = setTimeout(()=>stop(tr('Llamada finalizada por inactividad.', 'Call ended due to inactivity.')),22000);
}
// El orbe es el mismo de la pantalla de carga, con una forma fija por situacion de la llamada
// con los colores de Automatización. La voz solo lo acelera y lo hincha; la imagen fija queda de respaldo.
let orbe = null;
function orbeVivo() {
  if (orbe !== null) return;
  orbe = false;
  const img = orb.querySelector('img');
  if (reduced.matches || !window.Worker || !HTMLCanvasElement.prototype.transferControlToOffscreen) return;
  try {
    const cv = document.createElement('canvas');
    cv.className = 'ld-orb voz-vivo';
    orb.prepend(cv);
    const off = cv.transferControlToOffscreen();
    const w = new Worker('/js/orbe-worker.js?v=4');
    w.onmessage = e => { if (e.data === 'pinta') orb.classList.add('voz-gl'); if (e.data === 'sin-gl') cv.remove(); };
    w.onerror = () => cv.remove();
    w.postMessage({ canvas: off, px: cv.clientWidth || img?.clientWidth || 300, escala: Math.min(devicePixelRatio || 1, 1.5),
      col: [.42,.14,.10, .90,.35,.28, 1,.61,.48, 1,.95,.87] }, [off]);
    addEventListener('resize', () => w.postMessage({ px: cv.clientWidth }), { passive: true });
    addEventListener('pointermove', e => {
      if (!visible) return;
      const b = cv.getBoundingClientRect();
      w.postMessage({ m: [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2] });
    }, { passive: true });
    orbe = w;
    orbeEstado();
  } catch { orbe = false; }
}
const orbeDice = msg => { if (orbe) orbe.postMessage(msg); };
// cada fase de la llamada tiene su propio comportamiento del orbe; sin llamada sigue con su ciclo
const ESTADO = { connecting: 'conecta', listening: 'escucha', speaking: 'habla' };
const orbeEstado = () => orbeDice({ estado: ESTADO[panel.dataset.mode] || 'reposo' });
new MutationObserver(orbeEstado).observe(panel, { attributes: true, attributeFilter: ['data-mode'] });
function resetMeter() {
  clearInterval(meter);
  level = 0;
  shell.style.removeProperty('--voice');
  orbeDice({ v: 0 });
}
function meterStart() {
  resetMeter();
  if (reduced.matches || !session || !/speaking|listening/.test(panel.dataset.mode)) return;
  meter = setInterval(()=>{
    const habla = panel.dataset.mode === 'speaking';
    const raw = habla ? session?.getOutputVolume() : session?.getInputVolume?.() * .6;
    const amplitude = Math.min(1, Math.max(0, raw || 0)*3.8);
    level += (amplitude-level)*(amplitude > level ? .72 : .34);
    if (habla) shell.style.setProperty('--voice',level.toFixed(3));
    else shell.style.removeProperty('--voice');
    orbeDice({ v: +level.toFixed(3) });
    hud.oye(habla ? 0 : level);
  },40);
}
reduced.addEventListener('change',meterStart);

// La textura original de Automatización es el gradiente de 16px de .scr-ov--fluted.
// Se divide su propia capa, sobre el mismo vídeo, sin duplicar el fondo ni decodificarlo otra vez.
let wall, band, resize, settle, flipFrame;
function flip(on) {
  if (!wall) return;
  if (wall.classList.contains('giro') === on) {
    if (!settle) band.classList.add('quieta');
    return;
  }
  clearTimeout(settle);
  settle = null;
  cancelAnimationFrame(flipFrame);
  band.classList.remove('quieta');
  // Dejar que el navegador pinte el lado de origen antes de cambiar el ángulo.
  flipFrame = requestAnimationFrame(()=>{
    flipFrame = requestAnimationFrame(()=>{
      if (visible !== on) return;
      wall.classList.toggle('giro',on);
      settle = setTimeout(()=>band.classList.add('quieta'),reduced.matches ? 0 : 1150);
    });
  });
}
// El muro ya conoce su posición. Aquí basta con el ancho del observador.
function fitWall([{contentRect}]) {
  if (!contentRect.width) return;
  const count = Math.ceil(contentRect.width/16);
  if (band.children.length !== count) {
    const fragment = document.createDocumentFragment();
    for (let i=0; i<count; i++) {
      const blade = document.createElement('i');
      blade.style.transitionDelay = Math.round(Math.abs((i+.5)/count-.5)*750)+'ms';
      fragment.append(blade);
    }
    band.replaceChildren(fragment);
  }
}
function mountWall() {
  if (wall) return;
  const layer = document.querySelector('[data-muro-auto] .scr-ov--fluted');
  if (!layer) return;
  wall = layer;
  wall.style.setProperty('--flutes',getComputedStyle(wall).backgroundImage);
  wall.classList.add('voz-muro');
  band = document.createElement('span');
  band.className = 'voz-banda quieta';
  wall.append(band);
  resize = new ResizeObserver(fitWall);
  resize.observe(wall);
  flip(visible);
  ready.disconnect();
}
const ready = new MutationObserver(mountWall);
ready.observe(document.body,{childList:true,subtree:true});
mountWall();

function stop(message=initial) {
  clearTimeout(silence);
  clearTimeout(duration);
  clearTimeout(connectionDeadline);
  clearTimeout(pending?.exit);
  resetMeter();
  hud.fin();
  clearTimeout(simulado);
  delete panel.dataset.sim;
  language.disabled = false;
  const active = session;
  pending = session = null;
  panel.removeAttribute('data-mode');
  label.textContent = idle;
  status.textContent = message;
  active?.endSession().catch(()=>{});
}
const failed = tr('No se pudo conectar. Inténtalo de nuevo.', 'Could not connect. Please try again.');
const notices = {
  es: ['Antes de llamar', 'Al pulsar «Acepto» y utilizar este servicio, confirmas que:','Tienes más de 18 años.','Sabes que estás hablando con una inteligencia artificial.','Das tu consentimiento para que se grabe la conversación con el fin de ofrecerte este servicio.','Conoces nuestra ', 'Política de privacidad','Aceptas que compartamos tus datos con terceros cuando sea necesario para prestarte el servicio.','Cancelar','Acepto'],
  en: ['Before you call', "By clicking 'I agree' and using this service, you are confirming:",'You are over the age of 18','You acknowledge you are engaging with an AI service','You consent to being recorded to provide the conversational service','You acknowledge our ', 'Privacy Policy','You consent to the sharing of your data with third-parties as may be necessary to provide this service to you','Cancel','I agree'],
  fr: ['Avant d’appeler', 'En cliquant sur « J’accepte » et en utilisant ce service, vous confirmez que :','Vous avez plus de 18 ans.','Vous savez que vous échangez avec une intelligence artificielle.','Vous consentez à l’enregistrement de la conversation pour bénéficier de ce service.','Vous avez pris connaissance de notre ', 'Politique de confidentialité','Vous acceptez que vos données soient communiquées à des tiers lorsque cela est nécessaire pour vous fournir ce service.','Annuler','J’accepte'],
  'pt-br': ['Antes de ligar','Ao clicar em “Concordo” e usar este serviço, você confirma que:','Tem mais de 18 anos.','Sabe que está conversando com uma inteligência artificial.','Concorda com a gravação da conversa para a prestação deste serviço.','Está ciente da nossa ', 'Política de privacidade','Concorda com o compartilhamento de seus dados com terceiros quando necessário para prestar este serviço.','Cancelar','Concordo']
};
const consent = document.createElement('dialog');
consent.className = 'voz-consent';
consent.setAttribute('aria-labelledby','voz-heading');
consent.setAttribute('aria-describedby','voz-notice');
consent.innerHTML = '<h2 id="voz-heading"></h2><p id="voz-notice"></p><ul><li></li><li></li><li></li><li></li><li></li></ul><footer><button type="button" autofocus></button><button type="button"></button></footer>';
document.body.append(consent);
const [cancel,accept] = consent.querySelectorAll('button');
for (const event of ['keydown','wheel','touchstart','touchmove','touchend']) {
  consent.addEventListener(event,e=>e.stopPropagation());
}
cancel.onclick = () => consent.close();
call.setAttribute('aria-haspopup','dialog');
call.onclick = () => {
  if (pending) return stop();
  hud.activa();
  if (sim) return simular();
  if (!visible || document.hidden || consent.open) return;
  const lang = language.value;
  const [title,intro,age,ai,audio,policy,link,share,no,yes] = notices[lang];
  consent.lang = lang;
  consent.querySelector('h2').textContent = title;
  consent.querySelector('p').textContent = intro;
  const items = consent.querySelectorAll('li');
  [age,ai,audio,policy,share].forEach((text,i)=>items[i].textContent=text);
  const anchor = document.createElement('a');
  anchor.href = '/privacidad/' + (lang === 'es' ? '' : lang + '/');
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.textContent = link;
  items[3].append(anchor,lang === 'en' ? '' : '.');
  cancel.textContent = no;
  accept.textContent = yes;
  consent.showModal();
};
accept.onclick = () => {
  if (!consent.open || consent.lang !== language.value || !visible || document.hidden) return;
  consent.close();
  hud.activa();
  startCall();
};
async function startCall() {
  if (pending) return stop();
  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = tr('Abre la demo por HTTPS con un micrófono disponible.', 'Open the demo over HTTPS with a microphone available.');
    return;
  }
  if (!visible || document.hidden) return;
  if (!allowed()) return stop(tr('Ya probaste tres llamadas. Vuelve en unos minutos.', 'Three calls used. Try again in a few minutes.'));
  language.disabled = true;
  hud.limpia();
  const token = pending = {};
  panel.dataset.mode = 'connecting';
  status.textContent = tr('Conectando… Permite el acceso al micrófono.', 'Connecting… Allow microphone access.');
  label.textContent = tr('Cancelar','Cancel');
  // si la llamada en directo no llega a conectar (sin saldo, sin micrófono, red), se ve la llamada de ejemplo
  const respaldo = () => { if (pending !== token || token.vivo) return; stop(''); simular(true); };
  connectionDeadline = setTimeout(respaldo,25000);
  const mode = value => {
    if (pending !== token) return;
    if (token.bye && value === 'listening' && panel.dataset.mode === 'speaking') return stop();
    panel.dataset.mode = value;
    listenTimeout();
    meterStart();
    label.textContent = tr('Finalizar llamada','End call');
    status.textContent = value === 'speaking' ? tr('Lía está hablando','Lía is speaking') : tr('Te escucho','Listening');
    // latencia real: de que termina tu frase a que suena la respuesta
    if (value === 'speaking' && token.dijo) { const ms = performance.now() - token.dijo; if (ms > 150) hud.telemetria({ latencia: ms }); token.dijo = 0; }
  };
  try {
    const {Conversation} = await import('./eleven-1.45.0.js');
    if (pending !== token) return;
    const connection = await Conversation.startSession({
      agentId:'agent_8701mb4y7skse699aj49qc36xw4q',
      connectionType:'websocket',
      overrides:{agent:{language:language.value}},
      clientTools: hud.herramientas,
      onAgentResponseCorrection: e => { if (pending === token) hud.corrige(e?.corrected_agent_response); },
      // tiempos de cada carácter en el instante en que ese trozo de audio empieza a sonar
      onAudioAlignmentPlayback: e => { if (pending === token) hud.audio(e?.alignment); },
      onInterruption: () => { if (pending === token) hud.corta(); },
      onMessage: ({source,message}) => {
        if (pending !== token) return;
        hud.dice(source === 'user' ? 'tu' : 'lia', message);
        if (source !== 'user') return;
        if (/[\p{L}\p{N}]/u.test(message || '')) token.dijo = performance.now();
        const phrase = (message || '').trim().toLowerCase().replace(/[.,!?¡¿]/g,'');
        if (/^(?:por favor |please )?(?:cuelga|corta la llamada|termina la llamada|finaliza la llamada|hang up|end the call|raccroche|desligue a chamada)(?: por favor| please)?$/.test(phrase)) {
          stop(tr('Llamada finalizada.', 'Call ended.'));
          return;
        }
        if (/^(?:adiós|adios|hasta luego|bye|goodbye|au revoir|tchau|até logo)$/.test(phrase)) {
          token.bye = true;
          token.exit = setTimeout(()=>{ if (pending === token) stop(); },8000);
        }
        listenTimeout();
      },
      onModeChange: ({mode:state}) => mode(state),
      onDisconnect: details => {
        if (pending !== token) return;
        if (!token.vivo) return respaldo();
        stop(details?.reason === 'error' ? failed : initial);
      },
      onError: () => { if (pending !== token) return; if (!token.vivo) return respaldo(); stop(failed); }
    });
    if (pending !== token) return connection.endSession();
    clearTimeout(connectionDeadline);
    token.vivo = true;
    session = connection;
    allowed(true);
    hud.telemetria({ voz: VOZ[language.value] });
    duration = setTimeout(()=>stop(tr('Fin de la demo de tres minutos.', 'Three-minute demo ended.')),180000);
    meterStart();
    if (panel.dataset.mode === 'connecting') mode('listening');
  } catch (error) {
    respaldo();
  }
}
// ?lia=sim reproduce una llamada de ejemplo con las mismas piezas, sin micrófono ni ElevenLabs.
let simulado;
function simular(respaldo) {
  hud.limpia();
  const es = language.value !== 'en';
  const h = hud.herramientas;
  const g = es ? {
    hola: 'Hola, soy Lía, la asistente de Hassiel. ¿Qué tipo de negocio tienes?',
    yo: 'Hola, me llamo María López y tengo una clínica dental.',
    tarea: 'Encantada, María. ¿Qué tarea te quita más tiempo cada semana?',
    nec: 'Confirmar las citas por WhatsApp, se nos van horas.',
    prop: 'Eso lo resuelve una automatización con n8n y un agente de WhatsApp. Te reservo una llamada de diagnóstico con Hassiel.',
    ofre: o => `Tengo el ${o}. ¿Cuál te viene mejor?`, elige: o => `El ${o} me viene bien.`,
    ok: o => `Listo, reservado el ${o}. ¿A qué correo te envío la confirmación?`,
    mail: 'A maria@clinicasonrisa.com', fin: 'Perfecto, María. Hassiel te escribe hoy mismo. ¡Hasta pronto!',
    dat: ['María López', 'Clínica dental', 'Confirmar citas por WhatsApp', 'maria@clinicasonrisa.com'],
    motivo: 'Pierde horas cada semana y reservó diagnóstico.'
  } : {
    hola: "Hi, I'm Lía, Hassiel's assistant. What kind of business do you run?",
    yo: "Hi, my name is Sarah Miller and I run a dental clinic.",
    tarea: 'Nice to meet you, Sarah. Which task eats most of your week?',
    nec: 'Confirming appointments on WhatsApp, it takes hours.',
    prop: "An n8n automation with a WhatsApp agent solves that. Let me book you a discovery call with Hassiel.",
    ofre: o => `I have ${o}. Which works best?`, elige: o => `${o} works for me.`,
    ok: o => `Done, you're booked for ${o}. Which email should get the confirmation?`,
    mail: 'sarah@brightsmile.com', fin: 'Perfect, Sarah. Hassiel will reach out today. Talk soon!',
    dat: ['Sarah Miller', 'Dental clinic', 'Confirm appointments on WhatsApp', 'sarah@brightsmile.com'],
    motivo: 'Loses hours every week and booked a discovery call.'
  };
  const leer = t => 900 + t.split(/\s+/).length * 330;
  let ofertas = [];
  const pasos = [
    [0, () => { pending = {}; panel.dataset.sim = '1'; panel.dataset.mode = 'connecting'; label.textContent = tr('Finalizar llamada','End call'); status.textContent = respaldo ? tr('La línea en directo no está disponible: esta es una llamada de ejemplo.', 'The live line is unavailable: this is a sample call.') : ''; }],
    [900, () => { panel.dataset.mode = 'speaking'; hud.telemetria({ modo: 'sim', voz: VOZ[language.value] }); hud.dice('lia', g.hola); }],
    [leer(g.hola), () => { panel.dataset.mode = 'listening'; hud.dice('tu', g.yo); }],
    [1400, () => { h.guardar_dato({ campo: 'nombre', valor: g.dat[0] }); }],
    [1100, () => { h.guardar_dato({ campo: 'empresa', valor: g.dat[1] }); }],
    [900, () => { panel.dataset.mode = 'speaking'; hud.telemetria({ latencia: 640 }); hud.dice('lia', g.tarea); }],
    [leer(g.tarea), () => { panel.dataset.mode = 'listening'; hud.dice('tu', g.nec); }],
    [1300, () => { h.guardar_dato({ campo: 'necesidad', valor: g.dat[2] }); }],
    [900, () => { panel.dataset.mode = 'speaking'; hud.telemetria({ latencia: 710 }); hud.dice('lia', g.prop); }],
    [leer(g.prop) - 1200, () => { ofertas = h.mostrar_agenda().replace(/^[^:]+: /, '').replace(/\. .*$/, '').split('; '); }],
    [1600, () => { hud.dice('lia', g.ofre(ofertas.join(es ? ' o el ' : ' or ').replace(/ · /g, es ? ' a las ' : ' at '))); }],
    [leer(g.ofre(ofertas.join(' '))) + 600, () => { panel.dataset.mode = 'listening'; hud.dice('tu', g.elige((ofertas[1] || ofertas[0]).replace(/ · /, es ? ' a las ' : ' at '))); }],
    [1500, () => { const o = ofertas[1] || ofertas[0]; h.agendar_cita({ dia: o.split(' · ')[0], hora: o.split(' · ')[1] }); }],
    [1500, () => { panel.dataset.mode = 'speaking'; hud.dice('lia', g.ok((ofertas[1] || ofertas[0]).replace(/ · /, es ? ' a las ' : ' at '))); }],
    [leer(g.ok('x x x x')), () => { panel.dataset.mode = 'listening'; hud.dice('tu', g.mail); }],
    [1200, () => { h.guardar_dato({ campo: 'contacto', valor: g.dat[3] }); }],
    [900, () => { h.calificar_lead({ interes: 'alto', motivo: g.motivo }); }],
    [900, () => { panel.dataset.mode = 'speaking'; hud.telemetria({ latencia: 590 }); hud.dice('lia', g.fin); }],
    [leer(g.fin), () => stop(tr('Llamada finalizada.', 'Call ended.'))]
  ];
  let i = 0;
  const corre = () => { const [, f] = pasos[i++]; f(); if (i < pasos.length) simulado = setTimeout(corre, pasos[i][0]); };
  corre();
}

// El deck marca la pantalla que ocupa el centro, incluso al entrar por enlace.
function sync() {
  const on = root.classList.contains('is-on');
  if (visible === on) return;
  visible = on;
  panel.classList.toggle('voz-visible', on);
  if (on) orbeVivo();
  orbeDice({ pausa: !on || document.hidden });
  if (!on) { consent.close(); stop(); hud.limpia(); }
  mountWall();
  flip(on);

}
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
sync();

document.addEventListener('visibilitychange',()=>{ orbeDice({ pausa: document.hidden || !visible }); if(document.hidden) stop(); });
window.addEventListener('pagehide',()=>stop());

// Al abrir #lia las imágenes y fuentes de las pantallas anteriores pueden mover el bloque.
if (location.hash === '#lia') {
  let manual = false;
  const cancel = () => { manual = true; };
  const events = ['wheel','touchstart','keydown','pointerdown'];
  events.forEach(name => window.addEventListener(name,cancel,{passive:true}));
  Promise.all([window.__carga,document.fonts.ready]).then(() => {
    requestAnimationFrame(()=>{
      if (!manual) root.scrollIntoView({block:'start',behavior:'instant'});
      events.forEach(name => window.removeEventListener(name,cancel));
    });
  });
}
