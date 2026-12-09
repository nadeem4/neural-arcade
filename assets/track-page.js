// Track page runtime: re-renders the generated list with the saved progress, and opens the 3D screen when the track has a world.
import { mountSite } from './site.js';
import { trackById } from './tracks/index.js';
import { loadProgress } from './tracks/progress.js';
import { trackBodyHtml } from './tracks/track-view.js';

const SCREENS = { temple: () => import('../worlds/temple/map/screen.js'), outpost: () => import('../worlds/outpost/map/screen.js') };

export function renderTrack(doc, track, storage) {
  const el = doc.getElementById('track');
  if (!el) return;
  const world = doc.getElementById('world');
  el.innerHTML = trackBodyHtml(track, { done: loadProgress(storage), base: '../' });
  if (world) el.querySelector('#world').replaceWith(world);
}

if (typeof document !== 'undefined') {
  mountSite('../');
  const track = trackById(document.body.dataset.track);
  if (track) {
    let storage = null;
    try { storage = localStorage; } catch { /* blocked: render with no progress */ }
    renderTrack(document, track, storage);
    const el = document.getElementById('world');
    const html = document.documentElement;
    if (el && html.classList.contains('gl2')) {
      (SCREENS[track.world]?.() ?? Promise.reject()).then(({ mountWorld }) => {
        document.getElementById('track').classList.add('has-world');
        const world = mountWorld(el, track, { storage });
        const place = () => {
          el.style.setProperty('--tm-top', `${el.getBoundingClientRect().top + scrollY}px`);
        };
        place();
        addEventListener('resize', place);
        addEventListener('pageshow', e => { if (e.persisted) { renderTrack(document, track, storage); world.refresh(); } });
      }).catch(() => html.classList.remove('gl2'));
    }
  }
}
