// Click-to-play YouTube facade: the page shows a local thumbnail button; nothing is requested
// from YouTube until it is clicked, then the player opens in a dialog over the page. Markup: <div class="video" data-youtube="ID" data-title="..."><button class="video-play">...</button></div>

export function embedUrl(id) {
  if (!/^[\w-]{6,20}$/.test(id)) throw new Error('Not a YouTube id: ' + id);
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
}

export function iframeAttrs(id, title) {
  return {
    src: embedUrl(id), title,
    allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
    allowfullscreen: true,
  };
}

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
};

// One modal dialog over the whole page, at every width. Closing removes it and puts focus back where it was.
export function openVideo(id, title) {
  const back = document.activeElement;
  const dlg = el('dialog', 'video-dialog');
  dlg.setAttribute('aria-label', title);
  const close = el('button', 'video-close', 'Close');
  close.setAttribute('type', 'button');
  const frame = document.createElement('iframe');
  for (const [k, v] of Object.entries(iframeAttrs(id, title))) frame.setAttribute(k, v === true ? '' : v);
  const stage = el('div', 'video-stage');
  stage.append(frame);
  const head = el('div', 'video-head');
  head.append(el('p', 'video-title', title), close);
  dlg.append(head, stage);
  close.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { dlg.remove(); back?.focus?.(); });
  document.body.append(dlg);
  dlg.showModal();
}

export function initVideos(root = document) {
  for (const box of root.querySelectorAll('.video[data-youtube]')) {
    box.querySelector('.video-play')?.addEventListener('click', () => openVideo(box.dataset.youtube, box.dataset.title || 'Video'));
  }
}

if (typeof document !== 'undefined') initVideos();
