// Seccion 01. Portadilla: cinta de problemas que se convierten en plantillas reales de n8n
// (js/auto-cinta.js). Despues, el codigo real de los disparadores, cuatro flujos de n8n que se ejecutan en bucle sobre la replica
// del editor, con el telefono del cliente y el plegable del negocio reaccionando a cada nodo.
import { N8nCanvas, iconMarkup } from './n8n-canvas.js';
import { ICONS } from './n8n-icons.js';
import { Phone } from './flow-devices.js';
import { Desk, colocar, mover } from './flow-desk.js';
import { WORKFLOWS } from './workflows.js';
import { cinta } from './auto-cinta.js';
import { extra } from './auto-extra.js';

const TAB_ICON = { whatsapp: 'whatsapp', leads: 'hubspot', contenido: 'facebook', facturas: 'gmail' };
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const pause = ms => new Promise(r => setTimeout(r, ms));
const colorOf = k => (ICONS[k] && ICONS[k].color) || 'oklch(0.9821 0 0)';

export function init(panel) {
  // portadilla: problemas que cruzan la linea y salen convertidos en su flujo de n8n
  const head = cinta(panel.querySelector('.panel-head'));
  // pantallas 1.1, 1.3 y cierre (js/auto-extra.js)
  const more = extra(panel);
  const root = panel.querySelector('[data-flow]');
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
      if (wf.device !== 'wa' || ri === 0) phone.scene(wf.device);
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
      if (fresh && WORKFLOWS[wfi].device === 'wa') phone.scene('wa');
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
    if (!visible || !open || userStopped) return;
    canvas.seguir();
    if (!enBucle && !canvas.running) start(true);
  };
  new IntersectionObserver(
    ([e]) => {
      visible = e.intersectionRatio > 0;
      if (visible) reanudar();
      else canvas.pausar();
    },
    { threshold: 0.3 },
  ).observe(root.querySelector('.flow-grid'));

  canvas.load(WORKFLOWS[0]);
  phone.scene(WORKFLOWS[0].device);
  renderInfo();

  return {
    show() {
      head.show();
      more.show();
      open = true;
      reanudar();
    },
    hide() {
      head.hide();
      more.hide();
      open = false;
      canvas.pausar();
    },
  };
}


/* Modo video: el editor (H.264) y los telefonos (VP9 con transparencia) de cada flujo, grabados juntos
   con el reloj virtual. El texto, las pestanas y los botones de ejecucion siguen siendo HTML: las pestanas
   cambian el par de videos y cada boton salta al capitulo de su ejecucion. */
