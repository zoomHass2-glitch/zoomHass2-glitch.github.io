import { tituloVideo } from './titulos.js';
import { surface4 } from './surface4.js';
import { estante } from './estante.js';
// Seccion 04: mesa de edicion con cinco renders propios, reels verticales y
// tours de propiedades en YouTube.
import { YT } from './data.js';
import { fillYT } from './yt.js';
import { alAcercarse, esperaMedia } from './cerca.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const FPS = 30;
const CLIPS = [
  { src: 'closeup_solido', name: 'Modelo', in: 1, len: 5 },
  { src: 'closeup_render', name: 'Render', in: 2.4, len: 5 },
  { src: 'anillo1', name: 'Anillo 1', in: 1, len: 5 },
  { src: 'anillo2', name: 'Anillo 2', in: 2, len: 5 },
  { src: 'anillo3', name: 'Anillo 3', in: 2, len: 5 },
];
const TITLES = [
  { t: 0.6, len: 3.8, text: 'Del modelo al render' },
  { t: 10.4, len: 4, text: 'Hecho a mano, en 3D' },
  { t: 20.3, len: 4.4, text: 'Hassiel Style' },
];
const TOTAL = CLIPS.reduce((a, c) => a + c.len, 0);
let acc = 0;
for (const c of CLIPS) {
  c.start = acc;
  acc += c.len;
}

const tc = t => {
  const f = Math.floor(t * FPS);
  const ff = f % FPS;
  const s = Math.floor(f / FPS);
  const p = n => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}:${p(ff)}`;
};

function editor(root) {
  const screen = root.querySelector('.nle-screen');
  const monitor = root.querySelector('.nle-monitor');
  const titleOv = root.querySelector('.nle-title-ov');
  const tcEl = root.querySelector('.nle-tc');
  const playBtn = root.querySelector('.nle-play');
  const tl = root.querySelector('.nle-tl');
  const head = root.querySelector('.nle-head');
  const lanes = Object.fromEntries([...root.querySelectorAll('.nle-track')].map(t => [t.dataset.t, t.querySelector('.nle-lane')]));
  const wave = root.querySelector('.nle-wave');
  const ruler = root.querySelector('.nle-ruler');

  // Filtro SVG para la temperatura de color (canales rojo y azul)
  const fx = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  fx.setAttribute('width', '0');
  fx.setAttribute('height', '0');
  fx.style.position = 'absolute';
  fx.innerHTML = '<filter id="nle-temp" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"/></filter>';
  root.append(fx);
  const matrix = fx.querySelector('feColorMatrix');

  const vids = CLIPS.map((c, i) => {
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = i === 0 ? 'auto' : 'metadata';
    v.poster = `assets/video/${c.src}.webp`;
    v.src = `assets/video/${c.src}.mp4`;
    v.setAttribute('aria-hidden', 'true');
    screen.append(v);
    return v;
  });
  const ref = document.createElement('canvas');
  ref.className = 'ref';
  ref.width = 640;
  ref.height = 360;
  screen.append(ref);
  const rctx = ref.getContext('2d');

  // Regla en segundos
  for (let s = 0; s <= TOTAL; s += 5) {
    const sp = document.createElement('span');
    sp.style.left = `${(s / TOTAL) * 100}%`;
    sp.textContent = tc(s).slice(3, 8);
    if (s === TOTAL) sp.style.translate = 'calc(-100% - 3px) 0';
    ruler.append(sp);
  }
  // Clips en V1 con su miniatura y titulos en V2
  CLIPS.forEach((c, i) => {
    const d = document.createElement('div');
    d.className = 'nle-clip v1';
    d.dataset.name = c.name;
    d.dataset.i = i;
    d.style.left = `${(c.start / TOTAL) * 100}%`;
    d.style.width = `calc(${(c.len / TOTAL) * 100}% - 2px)`;
    d.style.backgroundImage = `url(assets/video/${c.src}.webp)`;
    lanes.V1.append(d);
  });
  TITLES.forEach(ti => {
    const d = document.createElement('div');
    d.className = 'nle-clip v2';
    d.style.left = `${(ti.t / TOTAL) * 100}%`;
    d.style.width = `${(ti.len / TOTAL) * 100}%`;
    d.textContent = `T  ${ti.text}`;
    lanes.V2.append(d);
  });

  // Onda de audio procedimental con golpes cada medio segundo
  const drawWave = () => {
    const w = wave.clientWidth;
    const h = wave.clientHeight;
    if (!w) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    wave.width = w * dpr;
    wave.height = h * dpr;
    const g = wave.getContext('2d');
    g.scale(dpr, dpr);
    g.fillStyle = '#6ee7a8';
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let x = 0; x < w; x += 2) {
      const t = (x / w) * TOTAL;
      const beat = Math.exp(-((t % 0.5) * 9));
      const env = 0.35 + 0.25 * Math.sin(t * 0.7) + 0.15 * Math.sin(t * 2.3);
      const a = Math.min(1, env * (0.45 + 0.55 * beat) + rnd() * 0.18) * (h / 2 - 3);
      g.fillRect(x, h / 2 - a, 1.4, a * 2);
    }
  };
  new ResizeObserver(drawWave).observe(wave);

  /* Etalonaje */
  const grade = { exp: 8, con: 14, sat: 22, tmp: -12 };
  const applyGrade = () => {
    const k = grade.tmp / 100;
    matrix.setAttribute('values', `${1 + k * 0.6} 0 0 0 ${k * 0.04}  0 ${1 + k * 0.08} 0 0 0  0 0 ${1 - k * 0.6} 0 ${-k * 0.04}  0 0 0 1 0`);
    const f = `url(#nle-temp) brightness(${1 + grade.exp / 100}) contrast(${1 + grade.con / 100}) saturate(${1 + grade.sat / 100})`;
    vids.forEach(v => (v.style.filter = f));
  };
  root.querySelectorAll('input[data-g]').forEach(inp => {
    const out = root.querySelector(`output[data-o="${inp.dataset.g}"]`);
    const sync = () => {
      grade[inp.dataset.g] = +inp.value;
      out.textContent = +inp.value > 0 ? `+${inp.value}` : inp.value;
      applyGrade();
    };
    inp.addEventListener('input', sync);
    sync();
  });
  root.querySelector('.nle-compare').addEventListener('change', e => {
    monitor.classList.toggle('cmp', e.target.checked);
    ref.classList.toggle('on', e.target.checked);
  });

  /* Reproduccion */
  let t = 0;
  let cur = -1;
  let playing = false;
  let raf = 0;
  let visible = false;
  let open = true;
  let userPaused = false;
  const clipAt = time => {
    for (let i = CLIPS.length - 1; i >= 0; i--) if (time >= CLIPS[i].start) return i;
    return 0;
  };
  const showClip = (i, time) => {
    const c = CLIPS[i];
    const v = vids[i];
    if (i !== cur) {
      vids.forEach((x, j) => {
        x.classList.toggle('on', j === i);
        if (j !== i) x.pause();
      });
      lanes.V1.querySelectorAll('.nle-clip').forEach((d, j) => d.classList.toggle('on', j === i));
      cur = i;
      if (vids[i + 1]) vids[i + 1].preload = 'auto';
    }
    const want = c.in + (time - c.start);
    if (Math.abs(v.currentTime - want) > 0.25) v.currentTime = want;
    if (playing && v.paused) v.play().catch(() => {});
  };
  const ui = () => {
    head.style.left = `calc(44px + (100% - 44px) * ${t / TOTAL})`;
    tcEl.textContent = tc(t);
    const ti = TITLES.find(x => t >= x.t && t < x.t + x.len);
    if (ti) titleOv.textContent = ti.text;
    titleOv.classList.toggle('show', !!ti);
    if (monitor.classList.contains('cmp') && vids[cur] && vids[cur].readyState >= 2) rctx.drawImage(vids[cur], 0, 0, ref.width, ref.height);
  };
  const seek = time => {
    t = Math.max(0, Math.min(TOTAL - 0.001, time));
    showClip(clipAt(t), t);
    ui();
  };
  const frame = () => {
    raf = 0;
    if (!playing) return;
    const c = CLIPS[cur];
    const v = vids[cur];
    // El reloj maestro sigue al video activo para no derivar
    t = c.start + Math.max(0, v.currentTime - c.in);
    if (t >= c.start + c.len - 0.02 || v.ended) {
      const n = (cur + 1) % CLIPS.length;
      t = CLIPS[n].start;
      showClip(n, t);
    }
    ui();
    raf = requestAnimationFrame(frame);
  };
  const icon = p => (playBtn.innerHTML = p ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5.1v13.8a1 1 0 0 0 1.5.9l10.6-6.9a1 1 0 0 0 0-1.7L9.5 4.2A1 1 0 0 0 8 5.1Z" fill="currentColor"/></svg>');
  const play = () => {
    if (playing) return;
    playing = true;
    icon(true);
    playBtn.setAttribute('aria-label', 'Pausar');
    showClip(clipAt(t), t);
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const pause = () => {
    playing = false;
    icon(false);
    playBtn.setAttribute('aria-label', 'Reproducir');
    vids.forEach(v => v.pause());
    cancelAnimationFrame(raf);
    raf = 0;
  };
  playBtn.addEventListener('click', () => {
    if (playing) {
      userPaused = true;
      pause();
    } else {
      userPaused = false;
      play();
    }
  });

  // Cabezal arrastrable sobre la linea de tiempo
  let drag = null;
  const xToT = e => {
    const b = tl.getBoundingClientRect();
    // los 44 px de cabecera de pista estan sin escalar; el rectangulo viene escalado
    const lead = 44 * (tl.currentCSSZoom || 1);
    return ((e.clientX - b.left - lead) / (b.width - lead)) * TOTAL;
  };
  tl.addEventListener('pointerdown', e => {
    drag = { was: playing };
    pause();
    tl.setPointerCapture(e.pointerId);
    seek(xToT(e));
  });
  tl.addEventListener('pointermove', e => drag && seek(xToT(e)));
  const end = () => {
    if (!drag) return;
    if (drag.was) play();
    drag = null;
  };
  tl.addEventListener('pointerup', end);
  tl.addEventListener('pointercancel', end);
  tl.addEventListener('keydown', e => {
    const d = { ArrowRight: 1 / FPS, ArrowLeft: -1 / FPS }[e.key];
    if (d == null) return;
    e.preventDefault();
    pause();
    seek(t + d * (e.shiftKey ? FPS : 1));
  });
  tl.tabIndex = 0;
  tl.setAttribute('aria-label', 'Línea de tiempo: flechas para avanzar o retroceder un fotograma, con Mayúsculas un segundo');

  seek(0);
  const kick = () => {
    if (visible && open && !userPaused && !reduce.matches) play();
    else if (!visible || !open) pause();
  };
  new IntersectionObserver(
    ([e]) => {
      visible = e.intersectionRatio > 0;
      kick();
    },
    { threshold: 0.4 },
  ).observe(monitor);

  return {
    show() {
      open = true;
      kick();
    },
    hide() {
      open = false;
      pause();
    },
  };
}

function reels(root) {
  const vids = [...root.querySelectorAll('.reel video')];
  const io = new IntersectionObserver(
    es => {
      for (const e of es) {
        const v = e.target;
        if (e.isIntersecting) {
          if (!v.src) v.src = v.dataset.src;
          if (!reduce.matches) v.play().catch(() => {});
        } else v.pause();
      }
    },
    { threshold: 0.45 },
  );
  vids.forEach(v => io.observe(v));
  // la fuente se pone dos pantallas antes, para que el primer fotograma ya este al verse
  vids.forEach(v => alAcercarse(v, () => { if (!v.src) { v.preload = 'metadata'; v.src = v.dataset.src; } return esperaMedia(v, 'loadeddata'); }));
  return { hide: () => vids.forEach(v => v.pause()) };
}

function ytTabs(root) {
  const list = root.querySelector('.yt-grid[data-yt="rd"]');
  const tabs = [...root.querySelectorAll('[data-yt-tab]')];
  const set = k => {
    tabs.forEach(b => b.setAttribute('aria-selected', String(b.dataset.ytTab === k)));
    list.dataset.yt = k;
    fillYT(list, YT[k]);
  };
  tabs.forEach(b => b.addEventListener('click', () => set(b.dataset.ytTab)));
  set('rd');
}

export function init(panel) {
  tituloVideo(panel.querySelector('.panel-head .panel-title'));
  surface4(panel.querySelector(':scope > .panel-head'), reduce);
  estante(panel.querySelector(':scope > [data-est]'), reduce);
  const n = panel.querySelector('.nle'), rs = panel.querySelector('.reels');
  const nle = n ? editor(n) : null;
  const r = rs ? reels(rs) : null;
  ytTabs(panel);
  return {
    show: () => nle?.show(),
    hide: () => {
      nle?.hide();
      r?.hide();
    },
  };
}
