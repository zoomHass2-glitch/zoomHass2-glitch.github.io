// Cierre de la seccion 01: una animacion pequena encima de cada modulo de preguntas. Canvas 2D puro,
// sin librerias; todas comparten un solo bucle que solo corre mientras la pantalla se ve.
const TAU = Math.PI * 2;
const ACC = '#ff6d5a', ACC2 = '#ea4b71', INK = 'rgba(244,241,234,', OK = '#5be38a';
const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const fase = (t, a, b) => ease((t - a) / (b - a));

function nodo(g, x, y, s, on) {
  g.fillStyle = on ? ACC : 'rgba(255,255,255,0.08)';
  g.strokeStyle = on ? ACC : INK + '0.35)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.roundRect(x - s / 2, y - s / 2, s, s, s * 0.28);
  g.fill();
  g.stroke();
}

const DIBUJOS = {
  // fichas de codigo que se ordenan solas y se convierten en tres nodos conectados
  codigo(g, w, h, t) {
    const c = t % 6, y = h / 2;
    const xs = [w * 0.22, w * 0.5, w * 0.78];
    const fichas = 9;
    for (let i = 0; i < fichas; i++) {
      const k = Math.floor(i / 3);
      const sx = w * 0.12 + (i % 5) * w * 0.17 + (i > 4 ? w * 0.08 : 0);
      const sy = h * (i > 4 ? 0.66 : 0.34);
      const p = fase(c, 0.6 + i * 0.08, 2 + i * 0.08) * (1 - fase(c, 5.3, 5.9));
      const x = sx + (xs[k] - sx) * p, yy = sy + (y - sy) * p;
      const ww = (14 + (i * 7) % 18) * (1 - p) + 4 * p;
      g.fillStyle = INK + (0.5 - 0.4 * p) + ')';
      g.fillRect(x - ww / 2, yy - 2, ww, 4);
    }
    const on = fase(c, 2.2, 2.6) * (1 - fase(c, 5.3, 5.9));
    if (on > 0) {
      g.globalAlpha = on;
      g.strokeStyle = INK + '0.35)';
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(xs[0], y); g.lineTo(xs[2], y); g.stroke();
      const pp = ((c - 2.6) / 1.2) % 1;
      if (c > 2.6) { g.fillStyle = ACC; g.beginPath(); g.arc(xs[0] + (xs[2] - xs[0]) * pp, y, 3, 0, TAU); g.fill(); }
      xs.forEach((x, i) => nodo(g, x, y, 22, c > 2.6 + i * 0.4 || c > 4));
      g.globalAlpha = 1;
    }
  },
  // la semana de pruebas: siete dias que se marcan, una copia de seguridad que baja y el ciclo del mantenimiento
  seguro(g, w, h, t) {
    const c = t % 7, n = 7, s = Math.min(18, (w * 0.62) / n - 4), x0 = w * 0.08, y = h * 0.34;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * (s + 4);
      const on = c > 0.4 + i * 0.35;
      g.fillStyle = on ? ACC : 'rgba(255,255,255,0.07)';
      g.beginPath(); g.roundRect(x, y - s / 2, s, s, 4); g.fill();
      if (on) {
        g.strokeStyle = '#160805'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x + s * 0.25, y); g.lineTo(x + s * 0.45, y + s * 0.2); g.lineTo(x + s * 0.78, y - s * 0.22); g.stroke();
      }
      // copia: la misma fila baja como sombra
      const b = fase(c, 3.2 + i * 0.06, 3.9 + i * 0.06) * (1 - fase(c, 6.4, 6.9));
      if (b > 0) {
        g.strokeStyle = INK + (0.35 * b) + ')'; g.lineWidth = 1;
        g.beginPath(); g.roundRect(x, y - s / 2 + (s + 8) * b, s, s, 4); g.stroke();
      }
    }
    // mantenimiento: un aro que gira sin parar
    const cx = w * 0.86, cy = h / 2, r = Math.min(18, h * 0.3);
    g.strokeStyle = INK + '0.18)'; g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    g.strokeStyle = ACC2; g.lineCap = 'round';
    g.beginPath(); g.arc(cx, cy, r, t * 2.2, t * 2.2 + 1.6); g.stroke();
    g.lineCap = 'butt';
    for (let k = 0; k < 6; k++) {
      const a = k * TAU / 6 + t * 0.6;
      g.fillStyle = INK + '0.4)';
      g.fillRect(cx + Math.cos(a) * r * 0.55 - 1.5, cy + Math.sin(a) * r * 0.55 - 1.5, 3, 3);
    }
  },
  // datos que giran dentro del servidor; uno sale hacia la nube del proveedor y la otra vuelta se queda en un modelo local
  privado(g, w, h, t) {
    const cx = w * 0.26, cy = h / 2, R = Math.min(h * 0.42, w * 0.18);
    g.strokeStyle = ACC; g.lineWidth = 1.5;
    g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
    for (let i = 0; i < 10; i++) {
      const a = t * (0.7 + (i % 3) * 0.25) + i * 1.9, rr = R * (0.25 + ((i * 37) % 60) / 100);
      g.fillStyle = INK + '0.75)';
      g.beginPath(); g.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 1.8, 0, TAU); g.fill();
    }
    const c = t % 8, local = c >= 4, cc = c % 4;
    const nx = w * 0.8, ny = cy;
    // destino: nube (proveedor) o chip (local)
    g.strokeStyle = INK + (local ? '0.15)' : '0.5)'); g.lineWidth = 1.2;
    g.beginPath();
    g.arc(nx - 10, ny + 2, 9, Math.PI * 0.5, Math.PI * 1.5); g.arc(nx, ny - 5, 11, Math.PI, 0); g.arc(nx + 11, ny + 2, 9, -Math.PI * 0.5, Math.PI * 0.5); g.closePath();
    g.stroke();
    g.setLineDash([3, 4]);
    g.beginPath(); g.moveTo(cx + R + 4, cy); g.lineTo(nx - 22, ny); g.stroke();
    g.setLineDash([]);
    const chip = 12;
    g.strokeStyle = local ? OK : INK + '0.2)';
    g.strokeRect(cx - chip / 2, cy - chip / 2, chip, chip);
    const p = fase(cc, 0.5, 2.2);
    if (cc > 0.5 && cc < 3.2) {
      const x = local ? cx + Math.cos(t * 3) * chip * 0.3 : cx + R * 0.4 + (nx - 22 - cx - R * 0.4) * p;
      g.fillStyle = local ? OK : ACC2;
      g.beginPath(); g.arc(x, local ? cy : cy, 3.2, 0, TAU); g.fill();
    }
    g.fillStyle = INK + '0.55)';
    g.font = '600 9px Geist, system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(local ? 'IA local' : 'API del proveedor', local ? cx : nx, local ? cy + R + 0 - 2 : ny + 22);
  },
  // tu servidor o la nube de n8n: dos torres con luces y un flujo que alterna entre ellas
  donde(g, w, h, t) {
    const torres = [w * 0.3, w * 0.7], c = t % 6, cual = c < 3 ? 0 : 1;
    torres.forEach((x, k) => {
      const bw = 34, bh = h * 0.78, y0 = (h - bh) / 2;
      g.strokeStyle = k === cual ? ACC : INK + '0.25)'; g.lineWidth = 1.3;
      g.beginPath(); g.roundRect(x - bw / 2, y0, bw, bh, 5); g.stroke();
      for (let r = 0; r < 4; r++) {
        const y = y0 + 8 + r * (bh - 12) / 4;
        g.fillStyle = INK + '0.12)'; g.fillRect(x - bw / 2 + 6, y, bw - 16, 3);
        const blink = (Math.sin(t * (5 + r * 1.7) + k * 2 + r) > 0.2) && k === cual;
        g.fillStyle = blink ? OK : INK + '0.2)';
        g.beginPath(); g.arc(x + bw / 2 - 6, y + 1.5, 1.8, 0, TAU); g.fill();
      }
    });
    const p = fase(c % 3, 0.2, 1.4);
    const from = torres[1 - cual], to = torres[cual];
    g.strokeStyle = INK + '0.18)'; g.setLineDash([2, 4]);
    g.beginPath(); g.moveTo(torres[0] + 20, h / 2); g.lineTo(torres[1] - 20, h / 2); g.stroke(); g.setLineDash([]);
    if (p > 0 && p < 1) {
      const x = from + (to - from) * p;
      g.fillStyle = ACC; g.beginPath(); g.arc(x, h / 2, 3, 0, TAU); g.fill();
    }
  },
  // registro de ejecuciones: el pulso corre, una falla salta en rojo y sale el aviso
  falla(g, w, h, t) {
    const y = h * 0.55, vel = 60, step = 26;
    const off = (t * vel) % step;
    const c = t % 5, mal = c > 2 && c < 4.2;
    g.lineWidth = 1.5;
    for (let x = -off, i = Math.floor(t * vel / step); x < w * 0.72; x += step, i++) {
      const roja = mal && x > w * 0.36 && x < w * 0.36 + step;
      g.strokeStyle = roja ? ACC2 : INK + '0.4)';
      g.beginPath();
      g.moveTo(x, y); g.lineTo(x + step * 0.35, y);
      g.lineTo(x + step * 0.45, y - (roja ? h * 0.42 : h * 0.18) * (i % 3 === 0 ? 1 : 0.4));
      g.lineTo(x + step * 0.55, y + h * 0.1); g.lineTo(x + step * 0.65, y); g.lineTo(x + step, y);
      g.stroke();
    }
    // la campana del aviso
    const bx = w * 0.85, by = h * 0.48, a = mal ? Math.sin(t * 18) * 0.35 * (1 - fase(c, 3.2, 4.2)) : 0;
    g.save(); g.translate(bx, by - 10); g.rotate(a);
    g.strokeStyle = mal ? ACC : INK + '0.35)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-9, 12); g.quadraticCurveTo(-9, -2, 0, -3); g.quadraticCurveTo(9, -2, 9, 12); g.lineTo(-11, 12); g.lineTo(11, 12); g.stroke();
    g.beginPath(); g.arc(0, 15, 2.5, 0, TAU); g.stroke();
    g.restore();
    if (mal) {
      const k = fase(c, 2.3, 2.7);
      g.globalAlpha = k;
      g.fillStyle = ACC;
      g.beginPath(); g.arc(bx + 10, by - 16, 5, 0, TAU); g.fill();
      g.globalAlpha = 1;
    }
  },
  // tus apps alrededor del flujo: cada una se enciende cuando el pulso llega
  apps(g, w, h, t) {
    const cx = w / 2, cy = h / 2, n = 7, rx = Math.min(w * 0.38, 120), ry = h * 0.36;
    const act = Math.floor(t * 1.4) % n;
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n + t * 0.25;
      const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      const on = i === act;
      g.strokeStyle = on ? ACC : INK + '0.14)'; g.lineWidth = on ? 1.5 : 1;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke();
      if (on) {
        const p = (t * 1.4) % 1;
        g.fillStyle = ACC; g.beginPath(); g.arc(cx + (x - cx) * p, cy + (y - cy) * p, 2.5, 0, TAU); g.fill();
      }
      g.fillStyle = on ? ACC : '#1a1a22';
      g.strokeStyle = on ? ACC : INK + '0.35)';
      g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.stroke();
    }
    nodo(g, cx, cy, 20, true);
  },
};

export function faqAnim(root, reduce) {
  const items = [...root.querySelectorAll('canvas[data-fq]')].map(cv => ({ cv, g: cv.getContext('2d'), f: DIBUJOS[cv.dataset.fq], w: 0, h: 0 }));
  if (!items.length) return { show() {}, hide() {} };
  let raf = 0, t = 0, last = 0, visible = false, open = true;
  const size = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    for (const it of items) {
      it.w = it.cv.clientWidth; it.h = it.cv.clientHeight;
      it.cv.width = Math.max(1, Math.round(it.w * dpr)); it.cv.height = Math.max(1, Math.round(it.h * dpr));
      it.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    draw();
  };
  const draw = () => {
    for (const it of items) {
      it.g.clearRect(0, 0, it.w, it.h);
      if (it.f && it.w) it.f(it.g, it.w, it.h, t);
    }
  };
  const frame = now => {
    raf = requestAnimationFrame(frame);
    if (last && now - last < 30) return; // 30 imagenes por segundo
    t += last ? Math.min(0.06, (now - last) / 1000) : 0;
    last = now;
    draw();
  };
  const sync = () => {
    const on = open && visible && !document.hidden && !reduce.matches;
    if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    if (!on) { if (reduce.matches) t = 3.1; draw(); }
  };
  new ResizeObserver(size).observe(root);
  new IntersectionObserver(([e]) => { visible = e.intersectionRatio > 0; sync(); }, { threshold: [0, 0.01] }).observe(root);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', sync);
  return { show() { open = true; sync(); }, hide() { open = false; sync(); } };
}
