import { mountMap } from '../../../assets/world-map/screen.js';
import { titleHtml } from './menu.js';

export function mountWorld(el, track, { storage, calm = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const map = mountMap(el, track, { storage, calm, module: () => import('./scene.js'), hooks: { title: titleHtml } });
  return { refresh: map.refresh, ready: map.ready };
}
