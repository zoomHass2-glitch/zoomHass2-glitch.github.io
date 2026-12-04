// Tarjetas de YouTube y reproductor en un popover nativo.
// El iframe solo se crea al abrir (youtube-nocookie) y se vacia al cerrar.

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function fmtDur(s) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(Math.floor(s % 60)).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.1v13.8a1 1 0 0 0 1.5.9l10.6-6.9a1 1 0 0 0 0-1.7L9.5 4.2A1 1 0 0 0 8 5.1Z" fill="currentColor"/></svg>';

export function ytCard(v) {
  const li = document.createElement('li');
  li.innerHTML = `
    <button type="button" class="yt-card" aria-label="Ver ${esc(v.title)}, de ${esc(v.channel)}">
      <span class="yt-thumb"><img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" srcset="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg 320w, https://i.ytimg.com/vi/${v.id}/hqdefault.jpg 480w" sizes="auto, 320px" alt="" loading="lazy" decoding="async" width="320" height="180"><span class="pl">${PLAY}</span><span class="dur">${fmtDur(v.dur)}</span></span>
      ${v.tag ? `<span class="yt-tag" data-t="${esc(v.tag)}">${esc(v.tag)}</span>` : ''}
      <b>${esc(v.title)}</b>
      <small>${esc(v.channel)}</small>
    </button>`;
  li.querySelector('button').addEventListener('click', () => openYT(v));
  return li;
}

export function fillYT(list, items) {
  list.replaceChildren(...items.map(ytCard));
}

let pop;
function getPop() {
  if (pop) return pop;
  pop = document.getElementById('yt-pop');
  pop.addEventListener('toggle', e => {
    if (e.newState === 'closed') pop.querySelector('.yt-pop-frame').replaceChildren();
  });
  return pop;
}

export function openYT(v) {
  const p = getPop();
  p.querySelector('.yt-pop-title').textContent = `${v.title}, ${v.channel}`;
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&modestbranding=1`;
  f.title = v.title;
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  p.querySelector('.yt-pop-frame').replaceChildren(f);
  const a = p.querySelector('.yt-pop-link');
  a.href = `https://www.youtube.com/watch?v=${v.id}`;
  a.textContent = `Ver en YouTube, canal ${v.channel}`;
  if (p.showPopover) p.showPopover();
  else window.open(a.href, '_blank', 'noopener');
}
