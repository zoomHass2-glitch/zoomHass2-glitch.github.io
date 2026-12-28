// Motor del lienzo n8n en JavaScript puro.
// Reproduce la geometria de Vue Flow que usa n8n (curvas Bezier, aristas hacia
// atras en dos tramos smoothstep, puertos, etiquetas) y los estados de ejecucion.
import { ICONS } from './n8n-icons.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const GRID = 16;
const STRIPE = 15.5;
const ABORT = Symbol('abort');
let instances = 0;

const UI = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  zap: '<path fill="currentColor" stroke="none" d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  play: '<path d="M7 4.6v14.8a.6.6 0 0 0 .9.5l12-7.4a.6.6 0 0 0 0-1L7.9 4.1a.6.6 0 0 0-.9.5Z"/>',
  power: '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  dots: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  fit: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  zin: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/><path d="M11 8v6"/><path d="M8 11h6"/>',
  zout: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/><path d="M8 11h6"/>',
  flask: '<path d="M10 2v7.53a2 2 0 0 1-.21.9L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.07-10.13a2 2 0 0 1-.21-.9V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  spinner: '<path d="M21 12a9 9 0 1 1-6.22-8.56"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
};
export const ui = (k, extra = '') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${UI[k]}</svg>`;

const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
};
const svg = (tag, attrs = {}) => {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const ctrlOffset = d => (d >= 0 ? 0.5 * d : 0.25 * 25 * Math.sqrt(-d));
export const fmtMs = ms => (ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(ms < 10000 ? 2 : 1)}s`);
const fmtN = n => n.toLocaleString('en-US');
import { reduce as reduceMotion } from './quieto.js';

export function iconMarkup(key) {
  const i = ICONS[key];
  if (!i) return '';
  if (i.img) return `<img src="${i.img}" alt="" draggable="false" decoding="async">`;
  return i.svg;
}
const iconColor = key => (ICONS[key] && ICONS[key].color) || 'oklch(0.9821 0 0)';

// Esquina redondeada de Vue Flow (getBend)
function bend(a, b, c, size) {
  const bs = Math.min(Math.hypot(a.x - b.x, a.y - b.y) / 2, Math.hypot(b.x - c.x, b.y - c.y) / 2, size);
  const { x, y } = b;
  if ((a.x === x && x === c.x) || (a.y === y && y === c.y)) return `L${x},${y}`;
  if (a.y === y) {
    const xDir = a.x < c.x ? -1 : 1;
    const yDir = a.y < c.y ? 1 : -1;
    return `L${x + bs * xDir},${y}Q${x},${y} ${x},${y + bs * yDir}`;
  }
  const xDir = a.x < c.x ? 1 : -1;
  const yDir = a.y < c.y ? -1 : 1;
  return `L${x},${y + bs * yDir}Q${x},${y} ${x + bs * xDir},${y}`;
}
function stepPath(pts, r = 16) {
  const p = pts.filter((q, i) => i === 0 || q.x !== pts[i - 1].x || q.y !== pts[i - 1].y);
  let d = `M${p[0].x},${p[0].y}`;
  for (let i = 1; i < p.length - 1; i++) d += bend(p[i - 1], p[i], p[i + 1], r);
  const l = p[p.length - 1];
  return d + `L${l.x},${l.y}`;
}

export class N8nCanvas {
  constructor(root, { title = 'My workflow', project = 'Personal' } = {}) {
    this.root = root;
    this.id = `n8n${++instances}`;
    this.view = { x: 0, y: 0, z: 1 };
    this.nodes = new Map();
    this.edges = [];
    this.userCam = false;
    this.running = false;
    this.aborted = false;
    this.pausado = false;
    this.enEspera = [];
    this.followZoom = 0.66;
    this.pending = new Set();
    this.build(title, project);
  }

  /* ---------- Construccion del DOM ---------- */
  build(title, project) {
    const r = this.root;
    r.classList.add('n8n');
    r.setAttribute('data-theme', 'dark');
    r.innerHTML = '';

    const head = el('div', 'n8n-head');
    head.innerHTML = `
      <div class="n8n-crumb"><span>${project}</span><span class="slash">/</span><b class="n8n-title">${title}</b><span class="tag">+ Add tag</span></div>
      <div class="n8n-tabs" aria-hidden="true"><span class="on">Editor</span><span>Executions</span><span>Evaluations</span></div>
      <div class="n8n-actions"><span class="n8n-toggle on"><span>Active</span><i></i></span><button class="n8n-btn" tabindex="-1">Share</button><span class="n8n-saved">Saved</span></div>`;
    this.titleEl = head.querySelector('.n8n-title');

    const vp = el('div', 'n8n-viewport');
    this.vp = vp;
    const bg = svg('svg', { class: 'n8n-bg', 'aria-hidden': 'true' });
    // rayas diagonales del visor de plantillas de n8n: cada raya sube de brillo y cae de golpe.
    // Medidas en sus capturas: periodo de 15,5 px en perpendicular, gris de 21 a 31.
    const pid = `${this.id}-rayas`;
    bg.innerHTML = `<defs><linearGradient id="${pid}-g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" style="stop-color: var(--n-stripe-a)"/><stop offset="0.82" style="stop-color: var(--n-stripe-b)"/><stop offset="1" style="stop-color: var(--n-stripe-a)"/></linearGradient><pattern id="${pid}" patternUnits="userSpaceOnUse" width="${STRIPE}" height="${STRIPE}"><rect width="${STRIPE}" height="${STRIPE}" fill="url(#${pid}-g)"/></pattern></defs><rect width="100%" height="100%" fill="url(#${pid})"/>`;
    this.pattern = bg.querySelector('pattern');

    const pane = el('div', 'n8n-pane');
    this.pane = pane;
    const edges = svg('svg', { class: 'n8n-edges', 'aria-hidden': 'true' });
    edges.innerHTML = `<defs>
      <marker id="${this.id}-arrow" viewBox="-10 -10 20 20" refX="0" refY="0" markerWidth="12.5" markerHeight="12.5" markerUnits="strokeWidth" orient="auto-start-reverse"><polyline stroke-linecap="round" stroke-linejoin="round" points="-5,-4 0,0 -5,4 -5,-4" style="stroke: var(--n-edge); fill: var(--n-edge); stroke-width: 1"/></marker>
      <marker id="${this.id}-arrow-ok" viewBox="-10 -10 20 20" refX="0" refY="0" markerWidth="12.5" markerHeight="12.5" markerUnits="strokeWidth" orient="auto-start-reverse"><polyline stroke-linecap="round" stroke-linejoin="round" points="-5,-4 0,0 -5,4 -5,-4" style="stroke: var(--n-success); fill: var(--n-success); stroke-width: 1"/></marker>
    </defs>`;
    this.edgeSvg = edges;
    this.nodeLayer = el('div', 'n8n-nodes');
    this.labelLayer = el('div', 'n8n-labels');
    pane.append(edges, this.nodeLayer, this.labelLayer);

    const controls = el('div', 'n8n-controls');
    controls.innerHTML = `<button type="button" data-z="fit" aria-label="Zoom to fit" title="Zoom to fit">${ui('fit')}</button><button type="button" data-z="in" aria-label="Zoom in" title="Zoom in">${ui('zin')}</button><button type="button" data-z="out" aria-label="Zoom out" title="Zoom out">${ui('zout')}</button>`;
    controls.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      this.userCam = true;
      if (b.dataset.z === 'fit') this.fit(true);
      else this.zoomBy(b.dataset.z === 'in' ? 1.2 : 1 / 1.2);
    });

    const run = el('div', 'n8n-run');
    run.innerHTML = `<button type="button" class="n8n-exec">${ui('flask')}<span>Execute workflow</span></button><button type="button" class="n8n-stop" aria-label="Stop execution">${ui('stop')}</button>`;
    this.execBtn = run.querySelector('.n8n-exec');
    this.execLabel = run.querySelector('.n8n-exec span');
    run.querySelector('.n8n-stop').addEventListener('click', () => this.abort());
    this.execBtn.addEventListener('click', () => {
      if (!this.running && this.onExecute) this.onExecute();
    });

    vp.append(bg, pane, controls, run);

    const logs = el('div', 'n8n-logs');
    logs.innerHTML = `<div class="n8n-logs-head"><b>Logs</b><div class="n8n-logs-sum"><span>No execution yet</span></div></div><div class="n8n-logs-list" role="log" aria-live="off"></div>`;
    this.logSum = logs.querySelector('.n8n-logs-sum');
    this.logList = logs.querySelector('.n8n-logs-list');

    r.append(head, vp, logs);
    this.bindPointer();
    // se reencuadra cuando el tamano lleva un momento quieto: durante un zoom o un giro cambia en cada
    // fotograma y reencuadrar cada vez rehacia el lienzo entero
    let tRo = 0;
    this.ro = new ResizeObserver(([entry]) => {
      if (!entry.contentRect.width || !entry.contentRect.height) return;
      clearTimeout(tRo);
      if (!this.vw || !this.vh) {
        this.vw = entry.contentRect.width;
        this.vh = entry.contentRect.height;
        if (this.wf && !this.userCam) this.fit(false);
      } else {
        const { width, height } = entry.contentRect;
        tRo = setTimeout(() => medir(width, height), 160);
      }
    });
    const medir = (width, height) => {
      if (!width || !height) return;
      const changed = width !== this.vw || height !== this.vh;
      this.vw = width;
      this.vh = height;
      if (changed && !this.userCam && !this.running) this.fit(false);
    };
    this.ro.observe(vp);
  }

  /* ---------- Carga del flujo ---------- */
  load(wf) {
    this.abort(true);
    this.wf = wf;
    this.titleEl.textContent = wf.title;
    this.nodes.clear();
    this.edges = [];
    this.nodeLayer.innerHTML = '';
    this.labelLayer.innerHTML = '';
    this.edgeSvg.querySelectorAll('path').forEach(p => p.remove());
    for (const def of wf.nodes) this.addNode(def);
    for (const spec of wf.edges) this.addEdge(spec);
    for (const n of this.nodes.values()) this.renderHandles(n);
    this.renderEdges();
    this.userCam = false;
    this.clearLogs('No execution yet');
    // El observador da las medidas tras componer la rejilla, sin forzar
    // una maqueta dentro de la creación de los nodos.
    if (this.vw && this.vh) this.fit(false);
  }

  addNode(def) {
    const kind = def.kind || 'default';
    const outs = def.outputs ?? (kind === 'configuration' ? [] : ['']);
    const ins = def.inputs ?? (kind === 'trigger' || kind === 'configuration' ? [] : ['']);
    const w = def.w ?? (kind === 'configurable' ? 224 : kind === 'configuration' ? 80 : 96);
    const ports = Math.max(outs.length, ins.length);
    const h = def.h ?? (kind === 'configuration' ? 80 : ports > 2 ? 96 + (ports - 2) * 32 : 96);
    const n = { ...def, kind, outs, ins, w, h, ai: def.ai || [], runs: 0, items: 0 };
    const e = el('div', `nd nd--${kind}`);
    e.dataset.id = def.id;
    e.style.cssText = `--w:${w}px;--h:${h}px;--icon-color:${iconColor(def.icon)};`;
    e.innerHTML = `
      ${kind === 'trigger' ? `<span class="bolt">${ui('zap')}</span>` : ''}
      <div class="ic">${iconMarkup(def.icon)}</div>
      <div class="desc"><div class="lbl">${def.name}</div>${def.sub ? `<div class="sub">${def.sub}</div>` : ''}</div>
      <div class="st">${ui('check', 'stroke-width="3"')}<span class="cnt"></span></div>
      <div class="tb" aria-hidden="true"><span title="Execute step">${ui('play')}</span><span title="Deactivate">${ui('power')}</span><span title="Delete">${ui('trash')}</span><span title="More">${ui('dots')}</span></div>`;
    n.el = e;
    n.cnt = e.querySelector('.cnt');
    this.place(n);
    this.nodeLayer.append(e);
    this.nodes.set(def.id, n);
    return n;
  }

  place(n) {
    n.el.style.transform = `translate(${n.x}px, ${n.y}px)`;
  }

  // Notacion: 'a > b', 'a.1 > b', 'a > b.1' (principal) y 'a ~ b.model' (IA)
  addEdge(spec) {
    const ai = spec.includes('~');
    const [L, R] = spec.split(ai ? '~' : '>').map(s => s.trim());
    const [from, fo] = L.split('.');
    const [to, ti] = R.split('.');
    const e = { from, to, ai, out: ai ? 0 : +(fo || 0), in: ai ? ti : +(ti || 0), items: 0, runs: 0 };
    e.paths = [];
    e.label = el('div', 'n8n-edge-label');
    this.labelLayer.append(e.label);
    this.edges.push(e);
  }

  /* ---------- Geometria ---------- */
  portPos(n, side, i) {
    if (side === 'out') return { x: n.x + n.w, y: n.y + (n.h * (i + 1)) / (n.outs.length + 1) };
    if (side === 'in') return { x: n.x, y: n.y + (n.h * (i + 1)) / (n.ins.length + 1) };
    if (side === 'ai') {
      const a = n.ai.find(q => q.t === i);
      return { x: n.x + a.x, y: n.y + n.h };
    }
    return { x: n.x + n.w / 2, y: n.y }; // salida de subnodo
  }

  edgeGeom(e) {
    const a = this.nodes.get(e.from);
    const b = this.nodes.get(e.to);
    if (e.ai) {
      const s = this.portPos(a, 'top');
      const t = this.portPos(b, 'ai', e.in);
      const sx = s.x, sy = s.y - 8, tx = t.x, ty = t.y + 8;
      const o = ctrlOffset(sy - ty);
      const c1 = { x: sx, y: sy - o }, c2 = { x: tx, y: ty + o };
      return {
        segs: [`M${sx},${sy} C${c1.x},${c1.y} ${c2.x},${c2.y} ${tx},${ty}`],
        lx: 0.125 * sx + 0.375 * c1.x + 0.375 * c2.x + 0.125 * tx,
        ly: 0.125 * sy + 0.375 * c1.y + 0.375 * c2.y + 0.125 * ty,
        straight: sx === tx,
      };
    }
    const s = this.portPos(a, 'out', e.out);
    const t = this.portPos(b, 'in', e.in);
    const sx = s.x + 8, sy = s.y, tx = t.x - 8, ty = t.y;
    if (!(sx - 20 > tx)) {
      const o = ctrlOffset(tx - sx);
      const c1 = { x: sx + o, y: sy }, c2 = { x: tx - o, y: ty };
      return {
        segs: [`M${sx},${sy} C${c1.x},${c1.y} ${c2.x},${c2.y} ${tx},${ty}`],
        lx: 0.125 * sx + 0.375 * c1.x + 0.375 * c2.x + 0.125 * tx,
        ly: 0.125 * sy + 0.375 * c1.y + 0.375 * c2.y + 0.125 * ty,
        straight: sy === ty,
      };
    }
    // Conexion hacia atras: dos tramos smoothstep que rodean el nodo de origen
    const mx = (sx + tx) / 2, my = sy + 130;
    return {
      segs: [
        stepPath([{ x: sx, y: sy }, { x: sx + 40, y: sy }, { x: sx + 40, y: my }, { x: mx, y: my }]),
        stepPath([{ x: mx, y: my }, { x: tx - 40, y: my }, { x: tx - 40, y: ty }, { x: tx, y: ty }]),
      ],
      lx: mx, ly: my, straight: false,
    };
  }

  renderEdges(only) {
    for (const e of this.edges) {
      if (only && e.from !== only && e.to !== only) continue;
      const g = this.edgeGeom(e);
      while (e.paths.length < g.segs.length) {
        const p = svg('path', { class: `n8n-edge${e.ai ? ' ai' : ''}` });
        this.edgeSvg.append(p);
        e.paths.push(p);
      }
      e.paths.forEach((p, i) => {
        p.setAttribute('d', g.segs[i] || '');
        p.classList.toggle('ok', e.ok === true);
        const last = i === g.segs.length - 1;
        if (!e.ai && last) p.setAttribute('marker-end', `url(#${this.id}-arrow${e.ok ? '-ok' : ''})`);
        else p.removeAttribute('marker-end');
      });
      e.label.style.transform = `translate(${g.lx}px, ${g.ly}px) translate(-50%, -50%) translateY(-12px)${g.straight ? ' translateY(-100%)' : ''}`;
    }
  }

  renderHandles(n) {
    n.el.querySelectorAll('.hd, .plus').forEach(x => x.remove());
    const connectedOut = i => this.edges.some(e => !e.ai && e.from === n.id && e.out === i);
    const connectedAi = t => this.edges.some(e => e.ai && e.to === n.id && e.in === t);
    const bw = 1.5;
    n.ins.forEach((lab, i) => {
      const hd = el('div', 'hd in');
      hd.style.left = `${-8 - bw}px`;
      hd.style.top = `calc(${((i + 1) / (n.ins.length + 1)) * 100}% - 8px)`;
      hd.innerHTML = `<div class="dot"></div>${lab ? `<span class="hl">${lab}</span>` : ''}`;
      n.el.append(hd);
    });
    n.outs.forEach((lab, i) => {
      const hd = el('div', 'hd out');
      hd.style.left = `calc(100% + ${bw - 8}px)`;
      hd.style.top = `calc(${((i + 1) / (n.outs.length + 1)) * 100}% - 8px)`;
      hd.innerHTML = `<div class="dot"></div>${lab ? `<span class="hl">${lab}</span>` : ''}`;
      n.el.append(hd);
      if (!connectedOut(i)) {
        const p = this.plusSvg(false);
        p.style.left = `calc(100% + ${bw + 8}px)`;
        p.style.top = `calc(${((i + 1) / (n.outs.length + 1)) * 100}% - 10px)`;
        n.el.append(p);
      }
    });
    n.ai.forEach(a => {
      const hd = el('div', 'hd in bottom');
      hd.style.left = `${a.x - 8 - bw}px`;
      hd.style.top = `calc(100% + ${bw - 8}px)`;
      hd.innerHTML = `<div class="dia"></div><span class="hl${a.req ? ' req' : ''}">${a.label}</span>`;
      n.el.append(hd);
      if (!connectedAi(a.t) || a.t === 'tool') {
        const p = this.plusSvg(true);
        p.style.left = `${a.x - 10 - bw}px`;
        p.style.top = `calc(100% + ${bw + 9}px)`;
        n.el.append(p);
      }
    });
    if (n.kind === 'configuration' && n.out) {
      const hd = el('div', 'hd out top');
      hd.style.left = `calc(50% - 8px)`;
      hd.style.top = `${-8 - bw}px`;
      hd.innerHTML = `<div class="dia"></div>${n.out.label ? `<span class="hl">${n.out.label}</span>` : ''}`;
      n.el.append(hd);
    }
  }

  plusSvg(vertical) {
    const s = svg('svg', { class: 'plus', 'aria-hidden': 'true' });
    if (vertical) {
      s.setAttribute('width', '20');
      s.setAttribute('height', '68');
      s.setAttribute('viewBox', '0 0 20 68');
      s.innerHTML = `<line x1="10" y1="0" x2="10" y2="47"/><g transform="translate(0,46)"><rect x="1" y="1" width="18" height="18" rx="4"/><path class="p" transform="translate(4,4)" d="M6.6 5.4h4.75v1.2H6.6v4.75H5.4V6.6H.65V5.4H5.4V.65h1.2z"/></g>`;
    } else {
      s.setAttribute('width', '68');
      s.setAttribute('height', '20');
      s.setAttribute('viewBox', '0 0 68 20');
      s.innerHTML = `<line x1="0" y1="10" x2="47" y2="10"/><g transform="translate(46,0)"><rect x="1" y="1" width="18" height="18" rx="4"/><path class="p" transform="translate(4,4)" d="M6.6 5.4h4.75v1.2H6.6v4.75H5.4V6.6H.65V5.4H5.4V.65h1.2z"/></g>`;
    }
    return s;
  }

  bounds() {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const n of this.nodes.values()) {
      x0 = Math.min(x0, n.x - (n.kind === 'trigger' ? 36 : 0));
      y0 = Math.min(y0, n.y - (n.kind === 'configuration' ? 24 : 0));
      x1 = Math.max(x1, n.x + n.w + 24);
      y1 = Math.max(y1, n.y + n.h + (n.kind === 'configuration' ? 66 : n.ai.length ? 72 : 48));
    }
    for (const e of this.edges) {
      if (e.ai) continue;
      const a = this.nodes.get(e.from), b = this.nodes.get(e.to);
      if (a.x + a.w - 20 > b.x) y1 = Math.max(y1, a.y + a.h / 2 + 150);
    }
    return { x0, y0, x1, y1 };
  }

  /* ---------- Vista ---------- */
  setView(v) {
    this.view = v;
    this.pane.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.z})`;
    // las rayas se desplazan con el lienzo al arrastrarlo, sin escalar (igual que en n8n)
    this.pattern.setAttribute('patternTransform', `translate(${(v.x % 22).toFixed(2)} ${(v.y % 22).toFixed(2)}) rotate(45)`);
  }

  animateView(t, dur = 700) {
    cancelAnimationFrame(this.raf);
    if (reduceMotion.matches || dur === 0) return this.setView(t);
    const f = { ...this.view };
    const t0 = performance.now();
    const step = now => {
      const k = ease(clamp((now - t0) / dur, 0, 1));
      this.setView({ x: f.x + (t.x - f.x) * k, y: f.y + (t.y - f.y) * k, z: f.z + (t.z - f.z) * k });
      if (k < 1) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  size() {
    return { W: this.vp.clientWidth, H: this.vp.clientHeight };
  }

  // zoom CSS efectivo del lienzo: el raton llega en pixeles de pantalla y la vista va sin escalar
  cssZoom() {
    return this.vp.currentCSSZoom || 1;
  }

  fitView() {
    const { W, H } = this.vw && this.vh ? { W: this.vw, H: this.vh } : this.size();
    if (!W || !H) return null;
    const b = this.bounds();
    const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
    const usableH = H - 70;
    const z = clamp(Math.min((W * 0.92) / bw, (usableH * 0.92) / bh), 0.15, 1);
    return { z, x: (W - bw * z) / 2 - b.x0 * z, y: (usableH - bh * z) / 2 - b.y0 * z + 6 };
  }

  fit(animate = true) {
    const v = this.fitView();
    if (!v) return;
    this.fitZ = v.z;
    animate ? this.animateView(v, 800) : this.setView(v);
  }

  zoomBy(f, cx, cy) {
    const { W, H } = this.size();
    cx ??= W / 2;
    cy ??= H / 2;
    const v = this.view;
    const z = clamp(v.z * f, 0.15, 2);
    const k = z / v.z;
    this.animateView({ z, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k }, 220);
  }

  focus(ids, lead = 0.16) {
    if (this.userCam) return;
    const { W, H } = this.size();
    if (!W) return;
    const list = [].concat(ids).map(i => this.nodes.get(i)).filter(Boolean);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const n of list) {
      x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y);
      x1 = Math.max(x1, n.x + n.w); y1 = Math.max(y1, n.y + n.h + 30);
    }
    // el encuadre tiene que caber entero (nodo y sus subnodos con sus nombres) en ancho y alto
    const usableH = H - 70;
    const z = clamp(Math.min(this.followZoom, (usableH - 40) / (y1 - y0 + 60), (W * 0.9) / (x1 - x0 + 80)), 0.3, 1);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    // con encuadres anchos el adelanto lateral sacaria el borde de la vista: se reduce
    const room = Math.max(0, (W - (x1 - x0 + 80) * z) / 2) / W;
    const ld = Math.min(lead, room);
    this.animateView({ z, x: W * (0.5 - ld) - cx * z, y: usableH / 2 - cy * z }, 750);
  }

  /* ---------- Interaccion ---------- */
  bindPointer() {
    const vp = this.vp;
    let pan = null, drag = null;
    vp.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      if (e.target.closest('.n8n-controls, .n8n-run')) return;
      const nodeEl = e.target.closest('.nd');
      if (nodeEl) {
        const n = this.nodes.get(nodeEl.dataset.id);
        drag = { n, sx: e.clientX, sy: e.clientY, ox: n.x, oy: n.y, moved: false };
      } else {
        pan = { sx: e.clientX, sy: e.clientY, ox: this.view.x, oy: this.view.y };
        vp.classList.add('is-panning');
      }
      vp.setPointerCapture(e.pointerId);
    });
    vp.addEventListener('pointermove', e => {
      if (pan) {
        this.userCam = true;
        cancelAnimationFrame(this.raf);
        const cz = this.cssZoom();
        this.setView({ ...this.view, x: pan.ox + (e.clientX - pan.sx) / cz, y: pan.oy + (e.clientY - pan.sy) / cz });
      } else if (drag) {
        const s = this.view.z * this.cssZoom();
        const dx = (e.clientX - drag.sx) / s, dy = (e.clientY - drag.sy) / s;
        if (!drag.moved && Math.hypot(dx, dy) < 3) return;
        drag.moved = true;
        drag.n.x = Math.round((drag.ox + dx) / GRID) * GRID;
        drag.n.y = Math.round((drag.oy + dy) / GRID) * GRID;
        this.place(drag.n);
        this.renderEdges(drag.n.id);
      }
    });
    const end = () => {
      pan = drag = null;
      vp.classList.remove('is-panning');
    };
    vp.addEventListener('pointerup', end);
    vp.addEventListener('pointercancel', end);
    vp.addEventListener('wheel', e => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      this.userCam = true;
      const r = vp.getBoundingClientRect();
      const f = Math.exp(-e.deltaY * 0.0025);
      const v = this.view;
      const z = clamp(v.z * f, 0.15, 2);
      const k = z / v.z;
      const cz = this.cssZoom();
      const cx = (e.clientX - r.left) / cz, cy = (e.clientY - r.top) / cz;
      cancelAnimationFrame(this.raf);
      this.setView({ z, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k });
    }, { passive: false });
  }

  /* ---------- Ejecucion ---------- */
  setState(n, st) {
    n.el.classList.remove('run', 'wait', 'ok');
    if (st) n.el.classList.add(st);
  }

  reset() {
    for (const n of this.nodes.values()) {
      this.setState(n, null);
      n.runs = 0;
      n.cnt.textContent = '';
    }
    for (const e of this.edges) {
      e.ok = false;
      e.items = 0;
      e.runs = 0;
      e.label.classList.remove('show', 'ok');
    }
    this.renderEdges();
  }

  clearLogs(msg) {
    this.logList.innerHTML = '';
    this.logSum.innerHTML = `<span>${msg}</span>`;
  }

  logRow(n, child = false) {
    const row = el('div', `lg running${child ? ' child' : ''}`);
    row.style.setProperty('--icon-color', iconColor(n.icon));
    row.innerHTML = `<span class="li">${iconMarkup(n.icon)}</span><span class="ln">${n.name}</span><span class="lt"><span class="tm">Running</span></span>`;
    this.logList.append(row);
    this.logList.scrollTop = this.logList.scrollHeight;
    return row;
  }

  finishRow(row, ms, tokens) {
    row.classList.remove('running');
    row.querySelector('.lt').innerHTML = `<span class="tm">Success in ${fmtMs(ms)}</span>${tokens ? `<span class="tok">${fmtN(tokens)} Tokens</span>` : ''}`;
  }

  sleep(ms) {
    return new Promise((res, rej) => {
      if (this.aborted) return rej(ABORT);
      const entry = { rej };
      const fin = () => {
        this.pending.delete(entry);
        this.aborted ? rej(ABORT) : res();
      };
      // en pausa, la espera termina pero el paso siguiente aguarda a seguir()
      entry.t = setTimeout(() => (this.pausado ? this.enEspera.push(fin) : fin()), ms);
      this.pending.add(entry);
    });
  }

  // Pausa: la ejecucion se queda en el paso en que estaba, con nodos y registro intactos, y sigue desde
  // ahi. Antes, al salir de la vista se abortaba y al volver todo se borraba y empezaba de cero.
  pausar() { this.pausado = true; }
  seguir() {
    this.pausado = false;
    for (const f of this.enEspera.splice(0)) f();
  }
  esperar() {
    return this.pausado ? new Promise(r => this.enEspera.push(r)) : Promise.resolve();
  }

  visual(ms) {
    return clamp(380 + ms * 0.42, 560, 2300);
  }

  markEdges(n, outs, items) {
    for (const e of this.edges) {
      if (e.ai || e.from !== n.id || !outs.includes(e.out)) continue;
      e.ok = true;
      e.runs++;
      e.items += items;
      e.label.textContent = e.runs > 1 ? `${e.items} items total` : `${e.items} item${e.items === 1 ? '' : 's'}`;
      e.label.classList.add('show', 'ok');
    }
    this.renderEdges(n.id);
  }

  async exec(id, o = {}) {
    if (this.aborted) throw ABORT;
    const n = this.nodes.get(id);
    if (o.focus !== false) this.focus(o.focus || (n.ai.length ? [id, ...this.subnodesOf(id)] : id));
    this.setState(n, o.wait ? 'wait' : 'run');
    const row = this.logRow(n);
    const ms = o.ms ?? 20;
    let tokens = 0;
    if (o.sub && o.sub.length) {
      await this.sleep(260);
      for (const [sid, sms = 400, tok = 0] of o.sub) {
        const s = this.nodes.get(sid);
        this.setState(s, 'run');
        const srow = this.logRow(s, true);
        await this.sleep(clamp(260 + sms * 0.4, 420, 1400));
        s.runs++;
        this.setState(s, 'ok');
        if (s.runs > 1) s.cnt.textContent = s.runs;
        tokens += tok;
        this.finishRow(srow, sms, tok);
        for (const e of this.edges) if (e.ai && e.from === sid && e.to === id) e.ok = true;
        this.renderEdges(sid);
        await this.sleep(120);
      }
      await this.sleep(240);
    } else {
      await this.sleep(o.vis ?? this.visual(ms));
    }
    n.runs++;
    this.setState(n, 'ok');
    if (n.runs > 1) n.cnt.textContent = n.runs;
    this.finishRow(row, ms, tokens || o.tokens);
    this.totalTokens += tokens || o.tokens || 0;
    this.totalMs += ms;
    this.markEdges(n, o.out ?? [0], o.items ?? 1);
    this.updateSum(true);
    if (o.after) await o.after();
    await this.sleep(o.pause ?? 140);
  }

  async waitTrigger(id, action, o = {}) {
    const n = this.nodes.get(id);
    this.focus(id, 0.1);
    this.setState(n, 'wait');
    this.execLabel.textContent = 'Waiting for trigger event';
    this.logSum.innerHTML = '<span class="run">Waiting for trigger event</span>';
    await action();
    if (this.aborted) throw ABORT;
    this.execLabel.textContent = 'Executing workflow';
    await this.exec(id, { ms: o.ms ?? 2, vis: 420, out: o.out, items: o.items, focus: false });
  }

  subnodesOf(id) {
    return this.edges.filter(e => e.ai && e.to === id).map(e => e.from);
  }

  updateSum(running) {
    const t = running ? '<span class="run">Running</span>' : `<span class="ok">Success in ${fmtMs(this.totalMs)}</span>`;
    this.logSum.innerHTML = t + (this.totalTokens ? `<span>${fmtN(this.totalTokens)} Tokens</span>` : '');
  }

  async play(runFn, device) {
    if (this.running) return;
    this.running = true;
    this.aborted = false;
    this.totalMs = 0;
    this.totalTokens = 0;
    this.userCam = false;
    this.reset();
    this.logList.innerHTML = '';
    this.execBtn.classList.add('busy');
    this.execBtn.querySelector('svg').outerHTML = ui('spinner', 'class="spin"');
    this.execLabel.textContent = 'Executing workflow';
    this.logSum.innerHTML = '<span class="run">Running</span>';
    let ok = true;
    try {
      await runFn({
        exec: (id, o) => this.exec(id, o),
        trigger: (id, action, o) => this.waitTrigger(id, action, o),
        sleep: ms => this.sleep(ms),
        device,
      });
    } catch (err) {
      ok = false;
      if (err !== ABORT) console.error(err);
    }
    this.running = false;
    this.execBtn.classList.remove('busy');
    this.execBtn.querySelector('svg').outerHTML = ui('flask');
    this.execLabel.textContent = 'Execute workflow';
    if (ok) {
      this.updateSum(false);
      if (!this.userCam) setTimeout(() => !this.running && !this.userCam && this.fit(true), 700);
    } else {
      for (const n of this.nodes.values()) if (n.el.classList.contains('run') || n.el.classList.contains('wait')) this.setState(n, null);
      this.logSum.innerHTML = '<span>Execution stopped</span>';
    }
    return ok;
  }

  abort(silent) {
    if (!this.running) return;
    this.aborted = true;
    for (const p of this.pending) {
      clearTimeout(p.t);
      p.rej(ABORT);
    }
    this.pending.clear();
    for (const f of this.enEspera.splice(0)) f();
    if (this.abortHook) this.abortHook();
    if (!silent) this.userCam = false;
  }
}
