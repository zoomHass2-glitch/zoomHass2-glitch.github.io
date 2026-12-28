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
let session, pending, worker, visible;

function renderOrb() {
  if (!visible || reduced.matches || document.hidden || document.documentElement.classList.contains('ligero')) {
    worker?.terminate();
    worker = null;
    orb.replaceChildren();
    orb.parentElement.classList.remove('ld-gl');
    return;
  }
  if (worker || !HTMLCanvasElement.prototype.transferControlToOffscreen) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'ld-orb';
  orb.replaceChildren(canvas);
  try {
    const off = canvas.transferControlToOffscreen();
    const w = worker = new Worker('app/orbe-worker.js');
    w.onmessage = ({data}) => {
      if (worker === w && data === 'pinta') orb.parentElement.classList.add('ld-gl');
    };
    w.postMessage({canvas:off, px:orb.clientWidth, escala:Math.min(devicePixelRatio,1.5)}, [off]);
  } catch { worker?.terminate(); worker = null; }
}

const glass = root.querySelector('.voz-cristal');
for (let i=0; i<24; i++) {
  const strip = document.createElement('i');
  strip.style.setProperty('--delay', Math.abs(i-11.5)*34+'ms');
  glass.append(strip);
}

function stop(message=initial) {
  language.disabled = false;
  const active = session;
  pending = session = null;
  panel.removeAttribute('data-mode');
  label.textContent = idle;
  status.textContent = message;
  active?.endSession().catch(()=>{});
}
const failed = tr('No se pudo conectar. Inténtalo de nuevo.', 'Could not connect. Please try again.');
call.addEventListener('click', async () => {
  if (pending) return stop();
  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = tr('Abre la demo por HTTPS con un micrófono disponible.', 'Open the demo over HTTPS with a microphone available.');
    return;
  }
  language.disabled = true;
  const token = pending = {};
  panel.dataset.mode = 'connecting';
  status.textContent = tr('Conectando… Permite el acceso al micrófono.', 'Connecting… Allow microphone access.');
  label.textContent = tr('Cancelar','Cancel');
  const mode = value => {
    if (pending !== token) return;
    panel.dataset.mode = value;
    label.textContent = tr('Finalizar llamada','End call');
    status.textContent = value === 'speaking' ? tr('Lía está hablando','Lía is speaking') : tr('Te escucho','Listening');
  };
  try {
    const {Conversation} = await import('./eleven-1.45.0.js');
    if (pending !== token) return;
    const connection = await Conversation.startSession({
      agentId:'agent_2701mawp80q4f9ntbv0acydasryx',
      connectionType:'websocket',
      overrides:{agent:{language:language.value}},
      onModeChange: ({mode:state}) => mode(state),
      onDisconnect: details => {
        if (pending === token) stop(details?.reason === 'error' ? failed : initial);
      },
      onError: () => { if (pending === token) stop(failed); }
    });
    if (pending !== token) return connection.endSession();
    session = connection;
    if (panel.dataset.mode === 'connecting') mode('listening');
  } catch (error) {
    if (pending === token) stop(/NotAllowed|NotFound|Permission|microphone|device/i.test(String(error))
      ? tr('Comprueba el micrófono y su permiso en el navegador.', 'Check your microphone and browser permissions.') : failed);
  }
});
// El deck marca la pantalla que ocupa el centro, incluso al entrar por enlace.
function sync() {
  const on = root.classList.contains('is-on');
  visible = on;
  panel.classList.toggle('voz-visible', on);
  if (!on) stop();
  renderOrb();
}
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
sync();
reduced.addEventListener('change',renderOrb);
document.addEventListener('visibilitychange',()=>{ if(document.hidden) stop(); renderOrb(); });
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
