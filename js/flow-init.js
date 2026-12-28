import { N8nCanvas, iconMarkup } from './n8n-canvas.js';
import { ICONS } from './n8n-icons.js';
import { Phone } from './flow-devices.js';
import { Desk, colocar, mover } from './flow-desk.js';
import { WORKFLOWS } from './workflows.js';

const TAB_ICON = { whatsapp: 'whatsapp', leads: 'hubspot', contenido: 'facebook', facturas: 'gmail' };
import { reduce } from './quieto.js';
const pause = ms => new Promise(r => setTimeout(r, ms));
const colorOf = k => (ICONS[k] && ICONS[k].color) || 'oklch(0.9821 0 0)';

// Dejar que el navegador pinte entre la estructura, el diagrama y el teléfono.
const siguientePintado = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
export async function initFlow(root) {
  const canvas = new N8nCanvas(root.querySelector('.flow-canvas'), { title: WORKFLOWS[0].title, project: 'Hassiel Alexander' });
  const phone = new Phone(root.querySelector('.phone'));
  phone.sleep = ms => canvas.sleep(ms);
  // el Duo del negocio recibe los mismos eventos que el telefono del cliente
  phone.desk = new Desk(root.querySelector('[data-q=duoL] .dk'), root.querySelector('[data-q=duoR] .dk'));
  colocar(root.querySelector('.dev'));
  mover(root.querySelector('.dev'), reduce);

  const tabs = root.querySelector('.flow-tabs');
  const runList = root.querySelector('.flow-run-list');
  const f = k => root.querySelector(`[data-f="${k}"]`);

  let preparada = false;
  let wfi = 0;
  let ri = 0;
  let gen = 0;
  let playing = null;
  let visible = false;
  let open = true;
  let userStopped = false;

  /* Pestanas de escenario */
  WORKFLOWS.forEach((wf, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'flow-tab';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(i === 0));
    const k = TAB_ICON[wf.id] || wf.nodes[0].icon;
    b.innerHTML = `<span class="ft-ic" style="--icon-color: ${colorOf(k)}">${iconMarkup(k)}</span><span>${wf.tab}</span>`;
    b.addEventListener('click', () => selectWorkflow(i));
    tabs.append(b);
  });

  function renderInfo() {
    const wf = WORKFLOWS[wfi];
    f('title').textContent = wf.title;
    f('blurb').textContent = wf.blurb;
    f('chips').replaceChildren(
      ...wf.chips.map(c => {
        const li = document.createElement('li');
        li.textContent = c;
        return li;
      }),
    );
    runList.replaceChildren(
      ...wf.runs.map((r, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'flow-run';
        b.textContent = r.label;
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', () => pickRun(i));
        return b;
      }),
    );
    [...tabs.children].forEach((t, i) => t.setAttribute('aria-selected', String(i === wfi)));
  }
  const markRun = i => [...runList.children].forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));

  /* Bucle de ejecucion. Todo cambio pasa por una cola para que nunca
     haya dos bucles a la vez sobre el mismo lienzo. */
  let chain = Promise.resolve();
  const serial = fn => (chain = chain.then(fn, fn));

  async function halt() {
    gen++;
    canvas.abort(true);
    if (playing) await playing;
  }

  let enBucle = 0;
  async function loop(myGen) {
    enBucle++;
    try { await vueltas(myGen); } finally { enBucle--; }
  }
  async function vueltas(myGen) {
    while (myGen === gen) {
      const wf = WORKFLOWS[wfi];
      // WhatsApp mantiene la conversacion; el resto empieza limpio en cada pasada
      if (!preparada && (wf.device !== 'wa' || ri === 0)) phone.scene(wf.device);
      preparada = false;
      // marcas para el grabador (herramientas/grabar/n8n.cjs): una vuelta completa y el inicio de cada ejecucion
      markRun(ri);
      playing = canvas.play(wf.runs[ri].run, phone);
      const ok = await playing;
      playing = null;
      if (myGen !== gen) return;
      if (!ok) {
        // Stop pulsado en el lienzo
        userStopped = true;
        markRun(-1);
        return;
      }
      await pause(reduce.matches ? 4000 : 2600);
      await canvas.esperar();
      if (myGen !== gen) return;
      ri = (ri + 1) % wf.runs.length;
    }
  }

  const start = (fresh = false) =>
    serial(async () => {
      await halt();
      if (!visible || !open) return;
      userStopped = false;
      if (fresh && !preparada && WORKFLOWS[wfi].device === 'wa' && ri !== 0) phone.scene('wa');
      loop(gen);
    });
  const stop = () => serial(halt);

  function selectWorkflow(i) {
    if (i === wfi) return;
    serial(async () => {
      await halt();
      wfi = i;
      ri = 0;
      canvas.load(WORKFLOWS[i]);
      phone.scene(WORKFLOWS[i].device);
      preparada = true;
      renderInfo();
    });
    start();
  }

  function pickRun(i) {
    serial(async () => {
      await halt();
      ri = i;
    });
    start(true);
  }

  canvas.onExecute = () => start(true);

  // Solo avanza mientras se ve. Al salir se pausa con todo lo pintado y al volver sigue desde ese paso
  // (antes se abortaba y al volver se borraba y empezaba de cero)
  const reanudar = () => {
    if (!visible || !open || document.hidden || userStopped) return;
    canvas.seguir();
    if (!enBucle && !canvas.running) start(true);
  };
  renderInfo();
  await siguientePintado();
  if (!canvas.wf) canvas.load(WORKFLOWS[wfi]);
  await siguientePintado();
  phone.scene(WORKFLOWS[wfi].device);
  preparada = true;
  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (visible) reanudar();
      else canvas.pausar();
    },
    { threshold: 0 },
  ).observe(root.querySelector('.flow-grid'));

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) canvas.pausar();
    else reanudar();
  });
  return {
    show() {
      open = true;
      reanudar();
    },
    hide() {
      open = false;
      canvas.pausar();
    },
  };
}
