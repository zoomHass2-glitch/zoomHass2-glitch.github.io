// Telefonos 3D de la 1.2. La imagen (render de Blender) lleva las pantallas transparentes; detras van
// pantallas de HTML real, colocadas en perspectiva con matrix3d sobre las esquinas medidas en el render.
// El iPhone es el telefono del cliente (js/flow-devices.js); el Duo medio doblado es el del negocio:
// a la izquierda la lista (chats, leads, calendario, compras) y a la derecha el detalle de lo ultimo.

// esquinas de cada pantalla en el render de 1600x1200 (arriba izquierda, arriba derecha, abajo derecha,
// abajo izquierda), sacadas de s1.py (modelos reales de Sketchfab: iPhone Duo de Pikkme e iPhone 15 Pro Max
// de Polyman_3D, ambos CC-BY) junto con assets/img/telefono-plegable-panel-de-negocio.webp y iphone-15-pro-max-chat-de-cliente.webp
const RENDER = { w: 1600, h: 1200 };
export const QUADS = {
  // la mitad izquierda pisa 2 px a la derecha para tapar la junta de antialiasing en la bisagra
  duoL: [[173.31, 282.94], [597.16, 285.9], [609.89, 858.9], [199.28, 909.5]],
  duoR: [[595.16, 285.91], [1013.06, 279.31], [1014.89, 859.72], [607.89, 858.92]],
  iphone: [[1030.57, 207.86], [1458.27, 233.23], [1363.11, 1118.64], [953.24, 1055.58]],
};

// homografia del rectangulo w x h al cuadrilatero q, como matrix3d (columnas)
function homografia(w, h, q, s) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q.map(([x, y]) => [x * s, y * s]);
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map(v => +v.toFixed(6)).join(',')})`;
}

export function colocar(fig) {
  const scrs = [...fig.querySelectorAll('[data-q]')];
  const poner = () => {
    const s = fig.clientWidth / RENDER.w;
    if (!s) return;
    const matrices = scrs.map(el => homografia(el.offsetWidth, el.offsetHeight, QUADS[el.dataset.q], s));
    scrs.forEach((el, i) => { el.style.transform = matrices[i]; });
  };
  new ResizeObserver(poner).observe(fig);
}

/* Movimiento de los telefonos: solo el del scroll. Al desplazar la pagina cada telefono se queda un poco
   atras respecto a ella (paralaje), el de delante (iPhone) algo mas, y su sombra de contacto lo sigue a
   menos distancia. Sin vaiven propio, sin mirar al cursor y sin elevarse: Hassiel pidio quitar esos
   efectos (2026-12-01). Se escribe en el propio evento de scroll; no hay bucle de animacion. */
const CAPA = { duo: { par: 0.1 }, iphone: { par: 0.17 } };
export function mover(fig, reduce) {
  const st = [...fig.querySelectorAll('[data-ph]')].map(el => ({ el, par: CAPA[el.dataset.ph].par, sombra: fig.querySelector(`.dev-sombra[data-s="${el.dataset.ph}"]`) }));
  let visible = false;
  const poner = () => {
    if (!visible) return;
    if (reduce.matches) { for (const s of st) { s.el.style.transform = ''; if (s.sombra) s.sombra.style.transform = ''; } return; }
    const r = fig.getBoundingClientRect();
    // posicion de la figura respecto al centro de la ventana: -1 arriba del todo, 1 abajo del todo
    const d = Math.max(-1.2, Math.min(1.2, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));
    const alto = fig.offsetHeight;
    for (const s of st) {
      const y = d * s.par * alto;
      s.el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      if (s.sombra) s.sombra.style.transform = `translate3d(0, ${(y * 0.7).toFixed(1)}px, 0)`;
    }
  };
  addEventListener('scroll', poner, { capture: true, passive: true });
  addEventListener('resize', poner);
  reduce.addEventListener?.('change', poner);
  new IntersectionObserver(([e]) => { visible = e.intersectionRatio > 0; poner(); }, { threshold: [0, 0.01] }).observe(fig);
}

const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const AV = ['#ff6d5a', '#7c5cff', '#00a884', '#f5a524', '#3b82f6'];
const ini = n => n.split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase();

const SEMILLA = {
  wa: {
    app: 'WhatsApp Business', titulo: 'Chats',
    filas: [['Ana Rosario', 'Gracias, paso el sábado', '9:12'], ['Pedro Díaz', 'Perfecto, me lo aparta', '8:47'], ['Marisol Cabral', 'Nota de voz', 'Ayer'], ['Joyería Real', 'Pedido confirmado', 'Ayer']],
  },
  form: {
    app: 'CRM', titulo: 'Leads de la web',
    filas: [['Julio Santos', 'Panadería Santos', '64'], ['Rosa Gil', 'Estudio Gil', '41'], ['Tomás Reyes', 'Taller Reyes', '58']],
  },
  social: {
    app: 'Calendario de contenido', titulo: 'Hoy, 8:00',
    filas: [['Post 1', 'Plata y diamantes', 'Pendiente'], ['Post 2', 'Banda engastada', 'Pendiente'], ['Post 3', 'Piedra central', 'Pendiente']],
  },
  tg: {
    app: 'Contabilidad', titulo: 'Libro de compras',
    filas: [['Supermercado Nacional', 'B0100000118', 'RD$ 3,240.00'], ['Claro Dominicana', 'B0100000097', 'RD$ 2,150.00'], ['Edesur', 'B0100000085', 'RD$ 4,870.30']],
  },
};

export class Desk {
  constructor(izq, der) {
    this.izq = izq;
    this.der = der;
  }

  scene(kind) {
    this.kind = kind;
    const S = SEMILLA[kind];
    this.izq.dataset.k = kind;
    this.der.dataset.k = kind;
    this.izq.innerHTML = `
      <div class="dk-bar"><span class="dk-app">${S.app}</span><span class="dk-dot"></span></div>
      <p class="dk-h">${S.titulo}</p>
      <ul class="dk-list">${S.filas.map((f, i) => this.fila(f, i)).join('')}</ul>`;
    this.lista = this.izq.querySelector('.dk-list');
    this.vacio();
  }

  fila([a, b, c], i = 0, cls = '') {
    const av = this.kind === 'social' ? `<span class="dk-av dk-th"></span>` : `<span class="dk-av" style="--c:${AV[(i + a.length) % AV.length]}">${ini(a)}</span>`;
    return `<li class="dk-row ${cls}">${av}<span class="dk-t"><b>${esc(a)}</b><small>${esc(b)}</small></span><span class="dk-m">${esc(c)}</span></li>`;
  }

  nueva(f, cls = 'new') {
    this.lista.insertAdjacentHTML('afterbegin', this.fila(f, 0, cls));
    const li = this.lista.firstElementChild;
    while (this.lista.children.length > 6) this.lista.lastElementChild.remove();
    return li;
  }

  vacio() {
    const txt = { wa: 'Las conversaciones que atiende el asistente aparecen aquí.', form: 'Cada formulario llega calificado.', social: 'Las publicaciones de hoy salen solas.', tg: 'Cada factura se registra sola.' }[this.kind];
    this.der.innerHTML = `<div class="dk-bar"><span class="dk-app">${this.kind === 'wa' ? 'María Peña' : 'Detalle'}</span><small class="dk-st"></small></div><div class="dk-body"><p class="dk-empty">${txt}</p></div>`;
    this.cuerpo = this.der.querySelector('.dk-body');
    this.st = this.der.querySelector('.dk-st');
    this.chat = null;
  }

  pon(html) {
    this.cuerpo.innerHTML = html;
  }

  /* WhatsApp: el mismo chat visto por el negocio */
  waIn({ text, audio, image, loc }, t) {
    if (!this.chat) {
      this.pon('');
      this.chat = this.cuerpo;
      this.filaChat = this.nueva(['María Peña', '', t], 'new on');
    }
    const prev = text || (audio ? `Nota de voz ${audio}` : image ? 'Foto' : loc ? 'Ubicación' : '');
    this.filaChat.querySelector('small').textContent = prev;
    this.filaChat.querySelector('.dk-m').textContent = t;
    let inner = '';
    if (image) inner += `<img src="${image}" alt="">`;
    if (audio) inner += `<span class="dk-au"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>${audio}</span>`;
    if (loc) inner += `<span class="dk-loc">Ubicación: ${esc(loc)}</span>`;
    if (text) inner += `<span>${esc(text)}</span>`;
    this.burbuja('in', inner, t);
  }

  waTyping(on) {
    if (this.st) this.st.textContent = on ? 'Asistente IA escribiendo...' : '';
  }

  waOut(text, doc, t) {
    if (!this.chat) return;
    this.waTyping(false);
    const inner = doc ? `<span class="dk-doc">PDF ${esc(doc)}</span>` : `<span>${esc(text)}</span>`;
    this.burbuja('out', `<em>Asistente IA</em>${inner}`, t);
    if (this.filaChat) this.filaChat.querySelector('small').textContent = doc ? 'Cotización enviada' : text;
  }

  burbuja(lado, inner, t) {
    this.chat.insertAdjacentHTML('beforeend', `<div class="dk-msg ${lado}">${inner}<small>${t}</small></div>`);
    while (this.chat.children.length > 7) this.chat.firstElementChild.remove();
  }

  /* Formulario: el lead entra al CRM */
  lead(d) {
    this.leadFila = this.nueva([d.nombre, d.empresa === '-' ? d.correo : d.empresa, '...'], 'new on');
    this.pon(`
      <div class="dk-card">
        <span class="dk-av dk-big" style="--c:${AV[0]}">${ini(d.nombre)}</span>
        <b class="dk-n">${esc(d.nombre)}</b><small>${esc(d.correo)}</small>
        <dl><dt>Empresa</dt><dd>${esc(d.empresa)}</dd><dt>Mensaje</dt><dd>${esc(d.mensaje)}</dd></dl>
        <p class="dk-score"><span>Calificando con IA...</span><i><b></b></i></p>
      </div>`);
  }

  leadDone(text) {
    if (!this.leadFila) return;
    const caliente = /WhatsApp/.test(text);
    const sc = caliente ? 92 : 23;
    this.leadFila.querySelector('.dk-m').textContent = sc;
    this.leadFila.classList.toggle('hot', caliente);
    const p = this.cuerpo.querySelector('.dk-score');
    if (p) {
      p.classList.add(caliente ? 'hot' : 'cold');
      p.querySelector('span').textContent = caliente ? `Lead caliente, ${sc}/100. Ventas avisado.` : `Solo mira precios, ${sc}/100. Guía enviada.`;
      p.querySelector('b').style.transform = `scaleX(${sc / 100})`;
    }
  }

  /* Instagram: el calendario de hoy se va cumpliendo */
  socialReset() {
    this.scene('social');
  }

  socialGenerating(i) {
    const li = this.lista.children[i];
    if (!li) return;
    li.classList.add('busy');
    li.querySelector('.dk-m').textContent = 'Redactando';
  }

  socialPost(i, img, caption) {
    const li = this.lista.children[i];
    if (li) {
      li.classList.remove('busy');
      li.classList.add('done');
      li.querySelector('.dk-m').textContent = 'Publicado';
      li.querySelector('.dk-th').style.backgroundImage = `url(${img})`;
    }
    this.pon(`<figure class="dk-post"><img src="${img}" alt=""><figcaption><b>brillo.joyeria</b> ${esc(caption)}</figcaption><small>Publicado en Instagram ahora</small></figure>`);
  }

  /* Telegram: la factura queda en el libro de compras */
  tgReceive(lines) {
    const dato = k => (lines.find(l => l.startsWith(k)) || '').split(': ').slice(1).join(': ');
    this.nueva([dato('Proveedor'), dato('NCF'), dato('Total')], 'new on');
    this.pon(`<div class="dk-inv"><p class="dk-ok">Registrada</p>${lines.slice(1, -1).map(l => { const [k, ...v] = l.split(': '); return `<p><span>${esc(k)}</span><b>${esc(v.join(': '))}</b></p>`; }).join('')}<small>${esc(lines[lines.length - 1])}</small></div>`);
  }
}
