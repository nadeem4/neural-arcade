import { mountMap } from '../../../assets/world-map/screen.js';
import { paintSound } from '../../../assets/world-map/shell.js';
import { titleHtml } from './menu.js';
import { makeMapSound } from './sound.js';

export function mountWorld(el, track, { storage, calm = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const snd = makeMapSound();
  const paint = () => paintSound(el, snd.on);
  const map = mountMap(el, track, {
    storage,
    calm,
    module: () => import('./scene.js'),
    hooks: {
      title: titleHtml,
      click(e) {
        if (e.target.closest('[data-snd]')) snd.press(); else snd.begin();
        paint();
        return false;
      },
      arrive: () => snd.play('arrive'),
      visible: on => snd.hush(!on),
    },
  });
  paint();
  return { refresh() { map.refresh(); paint(); }, ready: map.ready };
}
