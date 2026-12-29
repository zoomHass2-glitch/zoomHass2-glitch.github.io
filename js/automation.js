import { preparar } from './cerca.js';
import { cinta } from './auto-cinta.js';
import { extra } from './auto-extra.js';

export function init(panel) {
  // portadilla: problemas que cruzan la linea y salen convertidos en su flujo de n8n
  const head = cinta(panel.querySelector('.panel-head'));
  // pantallas 1.1, 1.3 y cierre (js/auto-extra.js)
  const more = extra(panel);
  let flow, active = true;
  preparar(panel.querySelector('[data-flow]'), async root => {
    const { initFlow } = await import('./flow-init.js');
    flow = await initFlow(root);
    if (!active) flow.hide();
  }, 70);
  return {
    show() { active = true; head.show(); more.show(); flow?.show(); },
    hide() { active = false; head.hide(); more.hide(); flow?.hide(); }
  };
}
