import { mountMap } from '../../../assets/world-map/screen.js';
import { partLine } from '../../../assets/world-map/card.js';
import { titleHtml } from './menu.js';
import { introLength } from './intro.js';
import { makeMapSound } from './sound.js';

// Wires the temple screen already written into `el` by the page (the loader, the title and the menu) and adds what only the temple has: the intro film, its caption and sound, and the recording mode. Returns refresh(), which reads progress again, and ready, which settles once the scene has loaded.
export function mountWorld(el, track, { storage, calm = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const rec = new URLSearchParams(location.search).has('record');
  if (rec) document.documentElement.classList.add('tm-rec');
  const snd = makeMapSound();
  const paintSound = () => el.querySelectorAll('[data-snd]').forEach(b => { b.lastChild.textContent = snd.on ? 'Sound: on' : 'Sound: off'; b.setAttribute('aria-pressed', snd.on); });
  const film = el.querySelector('.tm-film');
  const [capLabel, capTitle, capText] = el.querySelectorAll('.tm-cap > *');
  let shown = null, lit = 0, stepAt = 0;
  const caption = c => {
    if (c === shown) return;
    shown = c;
    capLabel.parentNode.classList.toggle('off', !c);
    if (c) { capLabel.textContent = c.label ?? partLine(track, c.stop); capTitle.textContent = c.title; capText.textContent = c.text; }
  };
  const introFrame = s => {
    caption(s.caption);
    if (s.lit > lit) snd.play('chime');
    lit = s.lit;
    const step = Math.floor(s.pos * 0.65);
    if (s.moving && step !== stepAt) snd.play('step');
    stepAt = step;
  };

  const map = mountMap(el, track, {
    storage,
    calm,
    module: () => import('./scene.js'),
    hooks: {
      title: titleHtml,
      click(e) {
        const b = e.target.closest('[data-snd],[data-go="intro"]');
        if (!b) return false;
        if ('snd' in b.dataset) snd.press();
        else { snd.begin(); map.setMode('intro'); }
        paintSound();
        return true;
      },
      mode(m, scene) {
        if (m !== 'intro') { film.hidden = true; return false; }
        shown = null; lit = 0; stepAt = 0;
        scene.startIntro({ frame: introFrame, end: () => map.setMode('map') });
        el.querySelector('.tm-top [data-go]').focus({ preventScroll: true });
        film.hidden = false;
        return true;
      },
      ready(scene) {
        if (!rec) return false;
        map.setMode('intro');
        window.__tm = { frames: n => Math.ceil(introLength(calm) / 1000 * n), seek: ms => { caption(scene.seek(ms).caption); } };
        return true;
      },
      visible: on => snd.hush(!on),
    },
  });
  paintSound();

  return { refresh() { map.refresh(); paintSound(); }, ready: map.ready };
}
