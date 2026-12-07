// Track page runtime: re-renders the generated list with the saved progress, and opens the 3D screen when the track has a world.
import { mountSite } from './site.js';
import { trackById } from './tracks/index.js';
import { loadProgress } from './tracks/progress.js';
import { trackBodyHtml } from './tracks/track-view.js';

export function renderTrack(doc, track, storage) {
  const el = doc.getElementById('track');
  if (!el) return;
  const world = doc.getElementById('world');
  el.innerHTML = trackBodyHtml(track, { done: loadProgress(storage), base: '../' });
  if (world) el.querySelector('#world').replaceWith(world);
}

const hasWebgl2 = () => {
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
};

if (typeof document !== 'undefined') {
  mountSite('../');
  const track = trackById(document.body.dataset.track);
  if (track) {
    let storage = null;
    try { storage = localStorage; } catch { /* blocked: render with no progress */ }
    renderTrack(document, track, storage);
    const el = document.getElementById('world');
    if (el && hasWebgl2()) {
      import('../worlds/temple/map/screen.js').then(({ mountWorld }) => {
        document.getElementById('track').classList.add('has-world');
        const world = mountWorld(el, track, { storage });
        const place = () => {
          el.style.setProperty('--tm-top', `${el.getBoundingClientRect().top + scrollY}px`);
          el.style.setProperty('--tm-sb', `${innerWidth - document.documentElement.clientWidth}px`);
        };
        place();
        addEventListener('resize', place);
        addEventListener('pageshow', e => { if (e.persisted) { renderTrack(document, track, storage); world.refresh(); } });
      });
    }
  }
}
