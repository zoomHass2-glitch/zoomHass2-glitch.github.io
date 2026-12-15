// Telefono que muestra lo que ve el cliente mientras el flujo se ejecuta.
// Todas las esperas pasan por el sleep del lienzo para que "Stop" las corte.

const SV = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 13 5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 11"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15Zm6-3.5a1 1 0 1 0-2 0 4 4 0 0 1-8 0 1 1 0 1 0-2 0 6 6 0 0 0 5 5.9V20H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-2.6a6 6 0 0 0 5-5.9Z"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.1v13.8a1 1 0 0 0 1.5.9l10.6-6.9a1 1 0 0 0 0-1.7L9.5 4.2A1 1 0 0 0 8 5.1Z"/></svg>',
  ticks: '<svg viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m1 6.5 3 3 6-7"/><path d="m7.5 9.5 0 0 6-7"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>',
};

const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

export class Phone {
  constructor(root) {
    this.root = root;
    this.sleep = ms => new Promise(r => setTimeout(r, ms));
    this.clock = new Date(2026, 10, 23, 10, 24);
    root.classList.add('phone');
    root.innerHTML = `
      <div class="ph-frame">
        <div class="ph-island"></div>
        <div class="ph-status"><span class="ph-time">10:24</span><span class="ph-sig"><i></i><i></i><i></i><i></i><b></b></span></div>
        <div class="ph-screen"></div>
        <div class="ph-notes" aria-live="polite"></div>
        <div class="ph-home"></div>
      </div>`;
    this.screen = root.querySelector('.ph-screen');
    this.notes = root.querySelector('.ph-notes');
    this.timeEl = root.querySelector('.ph-time');
  }

  tick(min = 1) {
    this.clock = new Date(this.clock.getTime() + min * 60000);
    const t = this.clock.toTimeString().slice(0, 5);
    this.timeEl.textContent = t;
    return t;
  }

  scene(kind) {
    this.kind = kind;
    this.notes.innerHTML = '';
    this.root.dataset.scene = kind;
    this.desk?.scene(kind);
    const s = this.screen;
    if (kind === 'wa') {
      s.innerHTML = `
        <div class="wa">
          <header class="wa-head"><span class="wa-ic">${SV.back}</span><span class="wa-av">B</span><span class="wa-who"><b>Brillo Joyería</b><small class="wa-st">Cuenta de empresa</small></span><span class="wa-ic">${SV.video}</span><span class="wa-ic">${SV.phone}</span></header>
          <div class="wa-body"><div class="wa-day">Hoy</div><div class="wa-sys">${SV.lock} Esta empresa usa un asistente automático para responderte.</div></div>
          <footer class="wa-foot"><div class="wa-input"><span class="wa-typed"></span><span class="wa-ph">Mensaje</span></div><span class="wa-btn">${SV.mic}</span></footer>
        </div>`;
      this.waBody = s.querySelector('.wa-body');
      this.waTypedEl = s.querySelector('.wa-typed');
      this.waSt = s.querySelector('.wa-st');
      this.waBtn = s.querySelector('.wa-btn');
    } else if (kind === 'form') {
      s.innerHTML = `
        <div class="fm">
          <div class="fm-url">${SV.lock}<span>clinica-demo.do/evaluacion</span></div>
          <div class="fm-page">
            <p class="fm-kick">Clínica Dental Demo</p>
            <h4>Agenda tu evaluación gratis</h4>
            <p class="fm-sub">Te respondemos en minutos.</p>
            <label>Nombre<span class="fm-in" data-f="nombre"></span></label>
            <label>Correo<span class="fm-in" data-f="correo"></span></label>
            <label>Empresa<span class="fm-in" data-f="empresa"></span></label>
            <label>¿Qué necesitas?<span class="fm-in fm-area" data-f="mensaje"></span></label>
            <span class="fm-send">Enviar solicitud</span>
            <div class="fm-done"></div>
          </div>
        </div>`;
    } else if (kind === 'social') {
      s.innerHTML = `
        <div class="ig">
          <header class="ig-head"><b>brillo.joyeria</b><span class="ig-ic">${SV.heart}</span></header>
          <div class="ig-prof"><span class="ig-av"><img src="assets/img/hassiel-alexander-logo-128.webp" alt=""></span>
            <span class="ig-stats"><span><b class="ig-n">24</b>posts</span><span><b>3.1K</b>seguidores</span><span><b>180</b>seguidos</span></span></div>
          <p class="ig-bio"><b>Brillo Joyería</b>Joyas hechas a mano en Santo Domingo.</p>
          <div class="ig-tabs"><span>${SV.grid}</span></div>
          <div class="ig-grid">${Array.from({ length: 9 }, (_, i) => `<span class="ig-cell${i < 3 ? ' empty' : ''}" data-i="${i}">${i >= 3 ? `<img src="assets/img/${['diamante-central-macro-render-3d', 'anillo-plata-diamante-perfil-render-3d', 'banda-diamantes-engastados-render-3d', 'anillo-modelo-3d-por-piezas-blender', 'anillo-solitario-diamante-render-3d', 'piedra-central-con-garras-render-3d'][i - 3]}.webp" alt="" loading="lazy">` : ''}</span>`).join('')}</div>
          <div class="ig-toast"></div>
        </div>`;
      this.igN = 24;
    } else if (kind === 'tg') {
      s.innerHTML = `
        <div class="tg">
          <header class="tg-head"><span class="wa-ic">${SV.back}</span><span class="tg-av">CB</span><span class="wa-who"><b>Contabilidad Bot</b><small>bot</small></span></header>
          <div class="tg-body"><div class="tg-sys">El bot te avisa de cada factura registrada.</div></div>
          <footer class="tg-foot"><span class="tg-in">Mensaje</span></footer>
        </div>`;
      this.tgBody = s.querySelector('.tg-body');
    }
  }

  scroll(body) {
    body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' });
    const msgs = body.querySelectorAll('.msg, .tg-msg');
    if (msgs.length > 10) msgs[0].remove();
  }

  async notify({ app, icon, title, body }) {
    const n = document.createElement('div');
    n.className = 'ph-note';
    n.innerHTML = `<img src="${icon}" alt=""><span><small>${app}<em>ahora</em></small><b>${esc(title)}</b><span>${esc(body)}</span></span>`;
    this.notes.append(n);
    await this.sleep(60);
    n.classList.add('in');
    setTimeout(() => {
      n.classList.remove('in');
      setTimeout(() => n.remove(), 500);
    }, 3800);
  }

  /* WhatsApp */
  async waType(text) {
    const ph = this.screen.querySelector('.wa-ph');
    ph.style.display = 'none';
    this.waBtn.innerHTML = SV.send;
    for (let i = 1; i <= text.length; i += 2) {
      this.waTypedEl.textContent = text.slice(0, i);
      await this.sleep(34);
    }
    this.waTypedEl.textContent = text;
    await this.sleep(260);
    this.waTypedEl.textContent = '';
    ph.style.display = '';
    this.waBtn.innerHTML = SV.mic;
  }

  async waSend({ text, audio, image, loc }) {
    await this.sleep(500);
    if (loc) await this.sleep(900);
    if (text && !image) await this.waType(text);
    if (audio) {
      this.waBtn.classList.add('rec');
      await this.sleep(1100);
      this.waBtn.classList.remove('rec');
    }
    if (image) {
      await this.sleep(500);
      await this.waType(text || '');
    }
    const t = this.tick();
    const m = document.createElement('div');
    m.className = `msg out${audio ? ' audio' : ''}${image ? ' img' : ''}${loc ? ' loc' : ''}`;
    let inner = '';
    if (loc) inner += `<span class="loc-map"><span class="loc-pin">${SV.pin}</span></span><span class="loc-t"><b>Ubicación</b>${esc(loc)}</span>`;
    if (image) inner += `<img src="${image}" alt="">`;
    if (audio) {
      const bars = Array.from({ length: 28 }, (_, i) => `<i style="height:${Math.round(22 + 70 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)))}%"></i>`).join('');
      inner += `<span class="au-play">${SV.play}</span><span class="au-wave">${bars}</span><span class="au-av">${SV.mic}</span><span class="au-dur">${audio}</span>`;
    }
    if (text) inner += `<p>${esc(text)}</p>`;
    m.innerHTML = `${inner}<span class="meta">${t}<span class="tk">${SV.ticks}</span></span>`;
    this.waBody.append(m);
    this.desk?.waIn({ text, audio, image, loc }, t);
    this.lastOut = m;
    this.scroll(this.waBody);
    await this.sleep(350);
  }

  waTyping(on) {
    if (!this.waSt) return;
    if (on && this.lastOut) this.lastOut.classList.add('read');
    this.waSt.textContent = on ? 'escribiendo...' : 'en línea';
    this.waSt.classList.toggle('typing', on);
    this.desk?.waTyping(on);
  }

  async waReceive(text, doc) {
    this.waTyping(false);
    const t = this.tick();
    const m = document.createElement('div');
    m.className = `msg in${doc ? ' doc' : ''}`;
    m.innerHTML = doc
      ? `<span class="doc-ic">${SV.doc}<b>PDF</b></span><span class="doc-n">${esc(doc)}<small>1 página, 84 kB</small></span><span class="meta">${t}</span>`
      : `<p>${esc(text)}</p><span class="meta">${t}</span>`;
    this.waBody.append(m);
    this.desk?.waOut(text, doc, t);
    this.scroll(this.waBody);
    await this.sleep(300);
  }

  /* Formulario */
  async formFill(data) {
    const s = this.screen;
    s.querySelector('.fm-done').classList.remove('show');
    s.querySelector('.fm-send').classList.remove('busy');
    s.querySelectorAll('.fm-in').forEach(f => (f.textContent = ''));
    await this.sleep(400);
    for (const [k, v] of Object.entries(data)) {
      const f = s.querySelector(`[data-f="${k}"]`);
      f.classList.add('focus');
      for (let i = 1; i <= v.length; i += 2) {
        f.textContent = v.slice(0, i);
        await this.sleep(26);
      }
      f.textContent = v;
      f.classList.remove('focus');
      await this.sleep(120);
    }
    const b = s.querySelector('.fm-send');
    b.classList.add('press');
    await this.sleep(260);
    b.classList.remove('press');
    b.classList.add('busy');
    b.textContent = 'Enviando...';
    this.desk?.lead(data);
  }

  formDone(text) {
    const s = this.screen;
    const b = s.querySelector('.fm-send');
    b.classList.remove('busy');
    b.textContent = 'Enviar solicitud';
    const d = s.querySelector('.fm-done');
    d.textContent = text;
    d.classList.add('show');
    this.desk?.leadDone(text);
  }

  /* Instagram */
  socialGenerating(i) {
    const c = this.screen.querySelector(`.ig-cell[data-i="${2 - i}"]`);
    if (c) c.classList.add('loading');
    this.desk?.socialGenerating(i);
  }

  socialPost(i, img, caption) {
    const s = this.screen;
    const c = s.querySelector(`.ig-cell[data-i="${2 - i}"]`);
    if (c) {
      c.classList.remove('empty', 'loading');
      c.innerHTML = `<img src="${img}" alt="">`;
      c.classList.add('new');
    }
    this.igN++;
    s.querySelector('.ig-n').textContent = this.igN;
    const t = s.querySelector('.ig-toast');
    t.innerHTML = `<b>Publicado</b>${esc(caption)}`;
    t.classList.remove('show');
    void t.offsetWidth;
    t.classList.add('show');
    this.desk?.socialPost(i, img, caption);
  }

  socialReset() {
    this.desk?.socialReset();
    const s = this.screen;
    this.igN = 24;
    s.querySelector('.ig-n').textContent = 24;
    s.querySelectorAll('.ig-cell').forEach(c => {
      if (+c.dataset.i < 3) {
        c.className = 'ig-cell empty';
        c.innerHTML = '';
      }
    });
  }

  /* Telegram */
  async tgReceive(lines) {
    const t = this.tick(2);
    const m = document.createElement('div');
    m.className = 'tg-msg';
    m.innerHTML = lines.map((l, i) => (i === 0 ? `<b>${esc(l)}</b>` : `<span>${esc(l)}</span>`)).join('') + `<small>${t}</small>`;
    this.tgBody.append(m);
    this.desk?.tgReceive(lines);
    this.scroll(this.tgBody);
    await this.sleep(200);
  }
}
