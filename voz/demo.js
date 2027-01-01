import { crearHud } from './hud.js?v=12';
import { crearLlamada } from './llamada.js?v=4';
import { VOCES } from './guion.js?v=1';
const root = document.querySelector('.voz');
const en = document.documentElement.lang.startsWith('en');
const tr = (es, eng) => en ? eng : es;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const panel = root.querySelector('.voz-panel');
const contenido = root.querySelector('.voz-content');
const orb = root.querySelector('.voz-orbe .ld-caja');
const call = root.querySelector('.voz-actions button');
const language = root.querySelector('select');
language.value = en ? 'en' : 'es';
const label = call.querySelector('span');
const status = root.querySelector('[role=status]');
let session, pending, visible, meter, silence, duration, connectionDeadline;
let level = 0;
const hud = crearHud({ panel, contenido, orbe: root.querySelector('.voz-orbe'), idioma: () => language.value, reducido: reduced });
const shell = orb.parentElement;

// ---------- reposo: qué hace Lía, en una frase, y las dos formas de verlo ----------
// la llamada de ejemplo existe en español e inglés; francés y portugués la ven en el idioma de la página
const idiomaMuestra = () => language.value === 'en' ? 'en' : language.value === 'es' ? 'es' : en ? 'en' : 'es';
const titulo = contenido.querySelector(':scope > h3');
titulo.innerHTML = tr('Hago las llamadas en frío <em>que nadie quiere hacer.</em>', 'I make the cold calls <em>nobody wants to make.</em>');
const initial = tr('Escucha cómo llama a una clínica dental: pide permiso, descubre qué le cuesta dinero, lo pone en cifras y cierra la reunión.',
  'Hear her call a dental clinic: she asks for permission, finds what is costing them money, puts a number on it and books the meeting.');
status.textContent = initial;
const ICO_PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.2-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6z" fill="currentColor"/></svg>';
const ICO_STOP = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="currentColor"/></svg>';
const escuchar = document.createElement('button');
escuchar.type = 'button';
escuchar.className = 'btn btn-solid voz-play';
escuchar.innerHTML = '<span class="ico"></span><span class="tx"></span><small></small>';
const playDur = escuchar.querySelector('small');
function pintaPlay(sonando) {
  escuchar.querySelector('.ico').innerHTML = sonando ? ICO_STOP : ICO_PLAY;
  escuchar.querySelector('.tx').textContent = sonando ? tr('Detener', 'Stop') : tr('Escuchar la llamada', 'Hear the call');
  escuchar.classList.toggle('sonando', sonando);
}
pintaPlay(false);
call.classList.add('voz-mic');
call.classList.remove('btn-solid');
label.textContent = tr('Hablar con Lía', 'Talk to Lía');
const idle = label.textContent;
root.querySelector('.voz-actions').prepend(escuchar);
const llamada = crearLlamada({ panel, contenido, hud, reducido: reduced, nivel: v => {
  if (v > 0.004) shell.style.setProperty('--voice', v.toFixed(3)); else shell.style.removeProperty('--voice');
  orbeDice({ v: +v.toFixed(3) });
} });
const mmss = ms => `${Math.floor(ms / 60000)}:${String(Math.round(ms / 1000) % 60).padStart(2, '0')}`;
function preparaMuestra() {
  const lang = idiomaMuestra();
  playDur.textContent = '';
  llamada.duracion(lang).then(ms => { if (ms && lang === idiomaMuestra() && !panel.dataset.sim) playDur.textContent = mmss(ms); });
}
language.addEventListener('change', () => { if (visible) preparaMuestra(); });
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

// La pantalla se reencaja (zoom) cuando cambia de alto. Durante la llamada el bloque cambia de alto
// a cada frase: se deja un instante para el primer encaje con la maqueta de llamada y luego se congela.
let congelaReloj;
function congela(on) {
  clearTimeout(congelaReloj);
  const s = root.closest('.scr');
  if (!s) return;
  if (!on) return s.removeAttribute('data-quieto');
  encuadra(s);
  congelaReloj = setTimeout(() => s.setAttribute('data-quieto', ''), 900);
}
// La llamada está maquetada para la pantalla entera. Si la persona dejó de deslizar a medio camino (en el
// móvil pasa casi siempre), el orbe queda bajo la cabecera y sobra hueco abajo: se alinea la pantalla.
function encuadra(s) {
  const tira = s.closest('.tira-unica');
  const top = s.getBoundingClientRect().top;
  if (!tira || Math.abs(top) < 8 || s.offsetHeight > innerHeight * 1.25) return;
  tira.scrollBy({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function stop(message=initial) {
  congela(false);
  clearTimeout(silence);
  clearTimeout(duration);
  clearTimeout(connectionDeadline);
  clearTimeout(pending?.exit);
  resetMeter();
  hud.fin();
  clearTimeout(simFin);
  llamada.parar();
  delete panel.dataset.sim;
  language.disabled = false;
  pintaPlay(false);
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
  congela(true);
  panel.dataset.mode = 'connecting';
  status.textContent = tr('Conectando… Permite el acceso al micrófono.', 'Connecting… Allow microphone access.');
  label.textContent = tr('Cancelar','Cancel');
  // si la llamada en directo no llega a conectar (sin saldo, sin micrófono, red), se ve la llamada de ejemplo
  const respaldo = () => { if (pending !== token || token.vivo) return; stop(''); escucha(true); };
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
      // la misma voz de la llamada de ejemplo (guion.js); en francés y portugués, la del agente
      overrides:{agent:{language:language.value}, ...(VOCES[language.value] ? { tts:{voiceId: VOCES[language.value].lia} } : {})},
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
    hud.telemetria({});
    duration = setTimeout(()=>stop(tr('Fin de la demo de tres minutos.', 'Three-minute demo ended.')),180000);
    meterStart();
    if (panel.dataset.mode === 'connecting') mode('listening');
  } catch (error) {
    respaldo();
  }
}
// La llamada de ejemplo: grabada con voces reales y las mismas piezas de pantalla que la llamada en vivo.
let simFin;
// las voces empiezan a bajar en cuanto alguien apunta al botón: al pulsar ya están llegando
for (const t of ['pointerenter', 'pointerdown', 'focus']) escuchar.addEventListener(t, () => llamada.precargar(idiomaMuestra()), { passive: true });
escuchar.onclick = () => {
  if (consent.open) return;
  if (panel.dataset.sim) return stop();
  escucha(false);
};
function escucha(respaldo) {
  if (pending) stop();
  clearTimeout(simFin);
  const token = pending = {};
  language.disabled = true;
  pintaPlay(true);
  congela(true);
  label.textContent = idle;
  status.textContent = respaldo ? tr('La línea en directo no está disponible ahora; esta es la llamada de ejemplo.', 'The live line is unavailable right now; this is the sample call.') : '';
  llamada.reproducir(idiomaMuestra(), {
    alFin: () => {
      if (pending !== token) return;
      // la ficha y la agenda se quedan un rato con el resultado: reunión puesta y lead enviado al CRM
      pending = null;
      language.disabled = false;
      pintaPlay(false);
      panel.removeAttribute('data-mode');
      status.textContent = tr('Reunión agendada y ficha enviada al CRM. Ahora pruébala tú.', 'Meeting booked and lead sent to the CRM. Now try her yourself.');
      simFin = setTimeout(() => { if (!pending) { congela(false); delete panel.dataset.sim; hud.limpia(); status.textContent = initial; preparaMuestra(); } }, 9000);
    }
  });
}

// El deck marca la pantalla que ocupa el centro, incluso al entrar por enlace.
function sync() {
  const on = root.classList.contains('is-on');
  if (visible === on) return;
  visible = on;
  panel.classList.toggle('voz-visible', on);
  if (on) { orbeVivo(); preparaMuestra(); }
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
