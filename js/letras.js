// Texto animado de los titulos, sin GPU: solo transform y opacity.
//
// Brillo (titulos de portadilla y "Hablemos"): cada letra se ilumina, sube y vuelve en una ola que
// recorre la palabra en bucle. Adaptado de Shimmering Text (PrequelUI Animate, licencia MIT).
//
// Barrido en cursiva (frases y titulos de bloque): las palabras suben a su sitio una tras otra, lo
// marcado con <em> pasa a cursiva letra a letra y las marcas <i class="ist-m"></i> se abren entre
// palabras. Adaptado de Italic Sweep Scroll Text (kedhareswer): aqui corre al entrar en la pantalla,
// no con el scroll, y las marcas crecen con scale en vez de con width.
//
// El texto original queda para lectores de pantalla en un span oculto; lo animado va en aria-hidden.

const SR = 'fx-sr';

// el degradado del titulo se reparte entre las piezas: cada una pinta el trozo que le toca
function repartir(el, piezas) {
  const W = el.clientWidth, H = el.clientHeight;
  el.style.setProperty('--bw', W + 'px');
  el.style.setProperty('--bh', H + 'px');
  for (const p of piezas) {
    let x = 0, y = 0;
    for (let n = p; n && n !== el; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    p.style.setProperty('--bx', -x + 'px');
    p.style.setProperty('--by', -y + 'px');
  }
}

/* ---------------- Brillo ---------------- */
function brillo(el) {
  const texto = el.textContent.trim();
  el.textContent = '';
  const sr = document.createElement('span');
  sr.className = SR;
  sr.textContent = texto;
  const vis = document.createElement('span');
  vis.setAttribute('aria-hidden', 'true');
  const chars = [];
  texto.split(/\s+/).forEach((w, i, all) => {
    const ws = document.createElement('span');
    ws.className = 'fxw';
    for (const ch of w) {
      const c = document.createElement('span');
      c.className = 'fxc';
      c.textContent = ch;
      ws.append(c);
      chars.push(c);
    }
    vis.append(ws);
    if (i < all.length - 1) vis.append(' ');
  });
  el.append(sr, vis);
  el.classList.add('fx-g', 'fx-brillo');
  const medir = () => repartir(el, chars);
  let anims = [];
  const parar = () => { anims.forEach(a => a.cancel()); anims = []; };
  const arrancar = () => {
    parar();
    // del preview medido: unos 0,13 s entre letras y 1,5 s por letra, la letra en reposo apagada y en
    // la cresta encendida, subida y algo mas grande. Un titulo gigante apagado en reposo se ve gris, asi
    // que aqui reposa entero: la ola apaga cada letra justo antes de encenderla y subirla.
    const st = 0.085, d = 1.25, pausa = 1.8;
    const P = chars.length * st + d + pausa;
    const a = d / P;
    chars.forEach((c, i) => {
      anims.push(c.animate([
        { opacity: 1, transform: 'none', offset: 0 },
        { opacity: 0.55, transform: 'translateY(0.015em)', offset: a * 0.22 },
        { opacity: 1, transform: 'translateY(-0.06em) scale(1.08)', offset: a * 0.55 },
        { opacity: 1, transform: 'none', offset: a },
        { opacity: 1, transform: 'none', offset: 1 },
      ], { duration: P * 1000, delay: 700 + i * st * 1000, iterations: Infinity, easing: 'ease-in-out' }));
    });
  };
  return { el, medir, arrancar, parar };
}

/* ---------------- Morfo: una palabra que cambia de tipografia ----------------
   Lo marcado con <em class="morf"> arranca en la serif cursiva de la casa y, a cada tic de las marcas
   del mismo titulo, se transforma en la siguiente de cinco geometricas. Cada letra viaja del sitio y
   tamano que tiene en la fuente vieja al que tendra en la nueva, inclinandose mientras cruza: la vieja
   se funde en la nueva sin desenfoque ni filtros, solo transform y opacity. Cada version se escala para
   medir lo mismo que la serif, asi la linea no salta. */
export const MORF = [
  { f: "'Instrument Serif', Georgia, serif", w: 400, s: 'italic' },
  { f: "'Unbounded', sans-serif", w: 800 },
  { f: "'Poiret One', sans-serif", w: 400 },
  { f: "'Major Mono Display', monospace", w: 400 },
  { f: "'Comfortaa', sans-serif", w: 700 },
  { f: "'Monoton', sans-serif", w: 400 },
];
const MORF_ESC = 1.08;      // la serif va un poco mas grande que el titulo, como .ist-i

function morfo(texto) {
  const el = document.createElement('span');
  el.className = 'ist-w mf';
  const capas = MORF.map((m, i) => {
    const l = document.createElement('span');
    l.className = 'mf-l';
    l.style.fontFamily = m.f;
    l.style.fontWeight = m.w;
    l.style.fontStyle = m.s || 'normal';
    l.style.opacity = i ? 0 : '';
    const cs = [...texto].map(ch => {
      const c = document.createElement('span');
      c.className = ch === ' ' ? 'mf-c mf-sp' : 'mf-c';
      if (ch !== ' ') c.textContent = ch;
      l.append(c);
      return c;
    });
    el.append(l);
    return { l, cs, r: 1 };
  });
  let i = 0, anims = [];
  const medir = () => {
    for (const c of capas) c.l.style.fontSize = MORF_ESC + 'em';
    const w0 = capas[0].l.offsetWidth;
    for (const c of capas.slice(1)) {
      const w = c.l.offsetWidth;
      c.r = w ? Math.max(0.4, Math.min(1.45, w0 / w)) : 1;
      c.l.style.fontSize = (MORF_ESC * c.r).toFixed(4) + 'em';
    }
  };
  const limpiar = () => { anims.forEach(a => a.cancel()); anims = []; };
  const mostrar = j => capas.forEach((c, k) => (c.l.style.opacity = k === j ? '' : 0));
  const ir = j => {
    limpiar();
    const A = capas[i], B = capas[j];
    mostrar(i);
    B.l.style.opacity = '';
    // dura menos que un tic (1,02 s): 460 ms por letra y 26 ms entre letras, unos 0,7 s en total
    const ez = 'cubic-bezier(0.65, 0, 0.35, 1)', D = 460, ST = 26;
    const sy = B.r / A.r;
    const n = A.cs.length;
    for (let k = 0; k < n; k++) {
      const a = A.cs[k], b = B.cs[k];
      if (a.classList.contains('mf-sp')) continue;
      const dx = b.offsetLeft + b.offsetWidth / 2 - (a.offsetLeft + a.offsetWidth / 2);
      const dy = b.offsetTop + b.offsetHeight / 2 - (a.offsetTop + a.offsetHeight / 2);
      const sx = (b.offsetWidth / (a.offsetWidth || 1)) || 1;
      // las letras del centro cruzan algo despues, como una onda que recorre la palabra
      const o = { duration: D, delay: k * ST, easing: ez, fill: 'both' };
      const g = k % 2 ? 1 : -1;
      anims.push(a.animate([
        { transform: 'none', opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 0.06 * a.offsetHeight}px) scale(${(1 + sx) / 2}, ${(1 + sy) / 2 * 0.82}) skewX(${g * 12}deg)`, opacity: 0.25, offset: 0.42 },
        { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy}) skewX(${g * 4}deg)`, opacity: 0 },
      ], o));
      anims.push(b.animate([
        { transform: `translate(${-dx}px, ${-dy}px) scale(${1 / sx}, ${1 / sy}) skewX(${-g * 4}deg)`, opacity: 0 },
        { transform: `translate(${-dx * 0.5}px, ${-dy * 0.5 - 0.06 * b.offsetHeight}px) scale(${(1 + 1 / sx) / 2}, ${(1 + 1 / sy) / 2 * 0.82}) skewX(${-g * 12}deg)`, opacity: 0.3, offset: 0.58 },
        { transform: 'none', opacity: 1 },
      ], o));
    }
    i = j;
    const fin = anims.at(-1)?.finished;
    fin?.then(() => { if (i === j) { limpiar(); mostrar(j); } }, () => {});
  };
  return {
    el,
    letras: () => capas.flatMap(c => c.cs.filter(x => !x.classList.contains('mf-sp'))),
    medir,
    siguiente: () => ir((i + 1) % capas.length),
    reset: () => { limpiar(); i = 0; mostrar(0); },
  };
}

/* ---------------- Barrido en cursiva ---------------- */
const U = 0.085;            // segundos por paso (un paso = lo que separa el arranque de dos palabras)
const SOLAPE = 3.5;         // pasos que tarda una palabra en subir
const LETRA = 0.93, ESPERA = 2, MARCA = 5.75, ABRE = 2;
const SUBE = 0.59;          // em por debajo de su linea al empezar
const expoIO = 'cubic-bezier(0.87, 0, 0.13, 1)';

function barrido(el) {
  // fichas: palabras (con el tramo en cursiva), saltos de linea y marcas
  const fichas = [];
  let cur = null, pegar = false;
  const cortar = () => { if (cur && cur.t) fichas.push(cur); cur = null; };
  const texto = (s, em) => {
    for (const ch of s) {
      if (/\s/.test(ch)) { cortar(); pegar = false; continue; }
      if (!cur) { cur = { k: 'w', t: '', a: -1, b: -1, pegado: pegar }; pegar = false; }
      if (em) { if (cur.a < 0) cur.a = cur.t.length; cur.b = cur.t.length + ch.length; }
      cur.t += ch;
    }
  };
  const recorrer = (n, em) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) texto(c.textContent, em);
      else if (c.nodeName === 'BR') { cortar(); fichas.push({ k: 'br' }); }
      else if (c.matches?.('.ist-m')) { cortar(); fichas.push({ k: 'm' }); }
      // la palabra que cambia de tipografia va entera como una ficha; lo que la sigue sin espacio, pegado
      else if (c.matches?.('.morf')) { cortar(); fichas.push({ k: 'w', t: c.textContent.trim(), a: -1, b: -1, morf: true, pegado: pegar }); pegar = true; }
      else recorrer(c, em || c.nodeName === 'EM');
    }
  };
  recorrer(el, false);
  cortar();

  const sr = document.createElement('span');
  sr.className = SR;
  sr.innerHTML = el.innerHTML.replace(/<i class="ist-m"><\/i>\s*/g, '').replace(/<br\s*\/?>/g, ' ');
  const vis = document.createElement('span');
  vis.setAttribute('aria-hidden', 'true');
  const palabras = [], marcas = [];
  fichas.forEach((f, i) => {
    if (f.k === 'br') { vis.append(document.createElement('br')); return; }
    if (f.k === 'm') {
      const m = document.createElement('span');
      m.className = 'ist-slot';
      m.innerHTML = '<span class="ist-pc"></span><span class="ist-pc"></span>';
      vis.append(m, ' ');
      marcas.push({ el: m, antes: palabras.length });
      return;
    }
    let w;
    if (f.morf) {
      f.mf = morfo(f.t);
      w = f.mf.el;
    } else {
      w = document.createElement('span');
      w.className = 'fxw ist-w';
    }
    if (f.morf) {
      // sin cursiva por letras: la palabra ya llega en la serif y de ahi cambia sola
    } else if (f.a >= 0) {
      w.append(f.t.slice(0, f.a));
      const it = document.createElement('span');
      it.className = 'ist-i';
      const rs = document.createElement('span');
      rs.className = 'ist-r';
      w.append(it, rs, f.t.slice(f.b));
      f.it = it;
      f.rs = rs;
    } else w.textContent = f.t;
    f.el = w;
    vis.append(w);
    if (i < fichas.length - 1 && !fichas[i + 1].pegado) vis.append(' ');
    palabras.push(f);
  });
  el.textContent = '';
  el.append(sr, vis);
  el.classList.add('fx-ist');
  const grad = getComputedStyle(el).backgroundClip === 'text';
  if (grad) el.classList.add('fx-g');

  // cuantas letras estan en cursiva en cada palabra
  const poner = (f, n) => {
    if (!f.it || f.n === n) return;
    f.n = n;
    f.it.textContent = f.t.slice(f.a, f.a + n);
    f.rs.textContent = f.t.slice(f.a + n, f.b);
  };
  // momento (en pasos) en que cada letra en cursiva cambia, como en el original
  let c = -1000, fin = 0;
  palabras.forEach((f, s) => {
    f.ls = [];
    for (let k = f.a; k < f.b; k++) { c = Math.max(c + LETRA, s + ESPERA); f.ls.push(c); }
    fin = Math.max(fin, s + SOLAPE, c);
  });
  marcas.forEach(m => { m.s = m.antes ? m.antes - 1 + MARCA : 0; fin = Math.max(fin, m.s + ABRE); });

  const medir = () => {
    // la palabra con cursiva mide distinto en cada estado: se reserva la mayor para que la linea no salte
    for (const f of palabras) {
      if (!f.it) continue;
      f.el.style.minWidth = '';
      const n0 = f.n;
      poner(f, f.b - f.a);
      const w1 = f.el.offsetWidth;
      poner(f, 0);
      const w0 = f.el.offsetWidth;
      f.mw = Math.max(w0, w1) + 'px';
      poner(f, n0 ?? f.b - f.a);
      if (raf) f.el.style.minWidth = f.mw;
    }
    for (const m of morfos) m.medir();
    if (grad) repartir(el, piezas());
  };
  const morfos = palabras.filter(f => f.mf).map(f => f.mf);
  const piezas = () => [...palabras.filter(f => !f.mf).map(f => f.el), ...morfos.flatMap(m => m.letras())];
  // el reloj del morfo son las marcas del mismo titulo: cambia cuando la primera pieza empieza a encogerse
  // (30 % de su ciclo, 1,02 s en este titulo); sin marcas, cada 1,02 s
  let vivo = false, morfT = 0, morfI = 0;
  const tic = () => {
    clearTimeout(morfT);
    if (!vivo) return;
    const ciclo = reloj ? parseFloat(getComputedStyle(reloj).animationDuration) * 1000 || 1020 : 1020;
    morfT = setTimeout(() => { if (vivo && !raf) morfos.forEach(m => m.siguiente()); }, ciclo * 0.3);
  };
  const reloj = el.querySelector('.ist-pc');
  if (morfos.length && reloj) {
    reloj.addEventListener('animationstart', tic);
    reloj.addEventListener('animationiteration', tic);
  }

  let anims = [], raf = 0;
  // el ancho se reserva solo durante el barrido: en reposo cada palabra mide lo que mide su cursiva
  const final = () => {
    palabras.forEach(f => { poner(f, f.b - f.a); f.el.style.minWidth = ''; });
  };
  const parar = () => {
    anims.forEach(a => a.cancel());
    anims = [];
    cancelAnimationFrame(raf);
    raf = 0;
    vivo = false;
    clearTimeout(morfT);
    clearInterval(morfI);
    morfos.forEach(m => m.reset());
    final();
  };
  const arrancar = (entrada = true) => {
    parar();
    vivo = true;
    if (morfos.length && !reloj) morfI = setInterval(tic, 1020);
    if (!entrada) return;
    palabras.forEach(f => { poner(f, 0); if (f.mw) f.el.style.minWidth = f.mw; });
    const t0 = performance.now() + 250;
    palabras.forEach((f, s) => {
      const o = { delay: 250 + s * U * 1000, duration: SOLAPE * U * 1000, fill: 'backwards' };
      anims.push(f.el.animate([{ transform: `translateY(${SUBE}em)` }, { transform: 'none' }], { ...o, easing: expoIO }));
      anims.push(f.el.animate([{ opacity: 0 }, { opacity: 1 }], { ...o, duration: o.duration * 0.25, easing: 'linear' }));
    });
    marcas.forEach(m => {
      anims.push(m.el.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], {
        delay: 250 + (m.s + 0.25) * U * 1000, duration: ABRE * U * 1000 * 1.6, easing: expoIO, fill: 'backwards',
      }));
    });
    // las letras pasan a cursiva por pasos (cambio de texto, no se anima ninguna propiedad)
    const tick = now => {
      const te = (now - t0) / 1000 / U;
      let quedan = false;
      for (const f of palabras) {
        if (!f.it) continue;
        let n = 0;
        while (n < f.ls.length && te >= f.ls[n]) n++;
        poner(f, n);
        if (n < f.ls.length) quedan = true;
      }
      if (quedan) raf = requestAnimationFrame(tick);
      else { raf = 0; final(); if (grad) repartir(el, piezas()); }
    };
    raf = requestAnimationFrame(tick);
  };
  // modo ligero: sin barrido ni marcas, pero la palabra sigue cambiando de tipografia con su propio reloj
  // (son unas diez letras con transform y opacity: no cuesta pintado)
  const morfar = morfos.length ? () => {
    parar();
    vivo = true;
    morfI = setInterval(() => morfos.forEach(m => m.siguiente()), 1400);
  } : null;
  final();
  return { el, medir, arrancar, parar, morfar };
}

const sinMov = matchMedia('(prefers-reduced-motion: reduce)');

export function letras({ reduce }) {
  const items = [
    ...[...document.querySelectorAll('.panel-head .panel-title:not([data-propio]), .foot-title')].map(brillo),
    ...[...document.querySelectorAll('.ax-t, .ae-t, .scr.block .block-head h3')].map(barrido),
  ];
  const medirTodo = () => items.forEach(i => i.medir());
  medirTodo();
  document.fonts?.ready.then(medirTodo);
  // las geometricas del morfo se piden aparte: hasta que llegan no se puede igualar su ancho al de la serif
  if (document.fonts && document.querySelector('.mf')) {
    Promise.allSettled(MORF.map(m => document.fonts.load(`${m.s || 'normal'} ${m.w} 40px ${m.f}`, 'loquesa'))).then(medirTodo);
  }
  const ro = new ResizeObserver(es => {
    for (const e of es) items.find(i => i.el === e.target)?.medir();
  });
  items.forEach(i => ro.observe(i.el));

  // se anima solo la pantalla activa; al salir, todo vuelve a su estado final. La entrada se ve una vez:
  // al volver a una pantalla ya vista el titulo esta en su sitio (antes desaparecia y volvia a entrar)
  const vistos = new Set();
  const scr = new Map();
  for (const i of items) {
    const s = i.el.closest('.scr');
    if (!s) continue;
    if (!scr.has(s)) scr.set(s, []);
    scr.get(s).push(i);
  }
  const estado = new Map();
  const revisar = () => {
    for (const [s, its] of scr) {
      const on = s.classList.contains('is-on');
      if (estado.get(s) === on) continue;
      estado.set(s, on);
      for (const i of its) {
        i.parar();
        if (on && !reduce.matches) { i.arrancar(!vistos.has(i)); vistos.add(i); }
        else if (on && i.morfar && !sinMov.matches) i.morfar();
      }
    }
  };
  const mo = new MutationObserver(revisar);
  for (const s of scr.keys()) mo.observe(s, { attributes: true, attributeFilter: ['class'] });
  revisar();
  reduce.addEventListener?.('change', () => { estado.clear(); revisar(); });
}
