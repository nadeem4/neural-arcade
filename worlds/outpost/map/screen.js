import { mountMap } from '../../../assets/world-map/screen.js';
import { titleHtml } from './menu.js';
import { makeMapSound } from './sound.js';

export function mountWorld(el, track, { storage, calm = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const snd = makeMapSound();
  const paintSound = () => el.querySelectorAll('[data-snd]').forEach(b => { b.lastChild.textContent = snd.on ? 'Sound: on' : 'Sound: off'; b.setAttribute('aria-pressed', snd.on); });
  const map = mountMap(el, track, {
    storage,
    calm,
    module: () => import('./scene.js'),
    hooks: {
      title: titleHtml,
      click(e) {
        if (e.target.closest('[data-snd]')) snd.press(); else snd.begin();
        paintSound();
        return false;
      },
      arrive: () => snd.play('arrive'),
      visible: on => snd.hush(!on),
    },
  });
  paintSound();
  return { refresh() { map.refresh(); paintSound(); }, ready: map.ready };
}
