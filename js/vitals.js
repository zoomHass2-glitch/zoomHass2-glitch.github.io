// Core Web Vitals de la visita real, leidos con PerformanceObserver.
// Se importa primero desde main.js para no perder entradas tempranas
// (aunque buffered: true recupera las que ya ocurrieron).

const V = { lcp: null, cls: 0, inp: null, fcp: null, ttfb: null };
const subs = new Set();
let queued = false;
const emit = () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const snap = { ...V };
    subs.forEach(f => f(snap));
  });
};

function watch(type, cb, extra = {}) {
  try {
    if (!PerformanceObserver.supportedEntryTypes?.includes(type)) return;
    new PerformanceObserver(list => {
      cb(list.getEntries());
      emit();
    }).observe({ type, buffered: true, ...extra });
  } catch {
    /* tipo no soportado en este navegador */
  }
}

watch('largest-contentful-paint', es => {
  const e = es[es.length - 1];
  if (e) V.lcp = e.renderTime || e.startTime;
});

watch('paint', es => {
  for (const e of es) if (e.name === 'first-contentful-paint') V.fcp = e.startTime;
});

// CLS con ventanas de sesion: 1 s entre cambios, 5 s como maximo por ventana
let win = 0;
let winStart = 0;
let lastShift = 0;
watch('layout-shift', es => {
  for (const e of es) {
    if (e.hadRecentInput) continue;
    if (e.startTime - lastShift > 1000 || e.startTime - winStart > 5000) {
      win = 0;
      winStart = e.startTime;
    }
    win += e.value;
    lastShift = e.startTime;
    if (win > V.cls) V.cls = win;
  }
});

// INP: la interaccion mas lenta (con pocas interacciones coincide con el p98)
const byId = new Map();
watch(
  'event',
  es => {
    for (const e of es) {
      if (!e.interactionId) continue;
      const d = Math.max(byId.get(e.interactionId) || 0, e.duration);
      byId.set(e.interactionId, d);
      if (V.inp == null || d > V.inp) V.inp = d;
    }
  },
  { durationThreshold: 16 },
);

const nav = performance.getEntriesByType('navigation')[0];
if (nav) V.ttfb = Math.max(0, nav.responseStart - (nav.activationStart || 0));

export const vitals = () => ({ ...V });
export function onVitals(fn) {
  subs.add(fn);
  fn({ ...V });
  return () => subs.delete(fn);
}
