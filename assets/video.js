// Click-to-play YouTube facade: the page shows a local thumbnail button; nothing is requested
// from YouTube until it is clicked. Markup: <div class="video" data-youtube="ID" data-title="..."><button class="video-play">...</button></div>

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

const attr = t => t.replace(/[&"<>]/g, c => '&#' + c.charCodeAt(0) + ';');

export const dialogHtml = title => `<dialog class="video-dialog" aria-label="${attr(title)}"><button class="video-close" type="button">Close</button><div class="video-stage"></div></dialog>`;

const makeFrame = box => {
  const f = document.createElement('iframe');
  for (const [k, v] of Object.entries(iframeAttrs(box.dataset.youtube, box.dataset.title || 'Video'))) f.setAttribute(k, v === true ? '' : v);
  return f;
};

// The player replaces the thumbnail; on a lesson page 861px and wider, the thumbnail opens a dialog and closing it removes the iframe.
export function initVideos(root = document) {
  for (const box of root.querySelectorAll('.video[data-youtube]')) {
    const play = box.querySelector('.video-play');
    play?.addEventListener('click', () => {
      if (!box.closest('.lesson-page') || !matchMedia('(min-width: 861px)').matches) {
        const f = makeFrame(box);
        box.replaceChildren(f);
        f.focus();
        return;
      }
      box.insertAdjacentHTML('beforeend', dialogHtml(box.dataset.title || 'Video'));
      const dlg = box.querySelector('dialog');
      const close = () => dlg.close();
      dlg.querySelector('.video-stage').append(makeFrame(box));
      dlg.querySelector('.video-close').addEventListener('click', close);
      dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
      dlg.addEventListener('close', () => dlg.remove());
      dlg.showModal();
    });
  }
}

if (typeof document !== 'undefined') initVideos();
