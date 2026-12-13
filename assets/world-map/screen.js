import { mapState, enterLesson } from './state.js';
import { sides } from './sides.js';
import { pinsHtml, stripNameHtml, cardHtml, countHtml } from './card.js';
import { drawerHtml, openDrawer } from './drawer.js';
import { loadProgress } from '../tracks/progress.js';
import { openVideo } from '../video.js';
import { makeLoader, counter } from '../stage/loader.js';

// Wires the screen the page already wrote into `el` (the loader, the title and the pins), brings it up to date with progress and loads the world's 3D scene behind it; the loader goes and the menu fades in once the scene and the hero have loaded, or failed to.
// `module()` resolves to the world's `{ createScene, LOAD_TOTAL }`. `hooks` is how a world adds what only it has: `title(s, base)` is the title screen's markup; `click(e)` and `mode(m, scene)` return true when the world took the press or the mode itself; `ready(scene)` returns true to stop the screen starting its frame loop; `visible(on)` follows the page being seen; `arrive()` is called when the walker's drive ends at a stop.
export function mountMap(el, track, { storage, calm, module, hooks }) {
  const base = '../';
  let done = loadProgress(storage), s = mapState(done, track);
  const $ = sel => el.querySelector(sel);
  const [title, bar, strip, panel, pinsEl, canvas, fps] = ['.tm-title', '.tm-bar', '.tm-strip', '.tm-panel', '.tm-pins', '.tm-cv', '.tm-fps'].map($);
  const params = new URLSearchParams(location.search);

  let lastAt = '', scene = null, failed = false, mode = 'title', active = -1, cur = s.here, want = null;
  const pins = () => [...pinsEl.children];
  const paintPins = () => { pinsEl.innerHTML = pinsHtml(s); lastAt = ''; };

  const showStrip = () => {
    $('.tm-name').innerHTML = stripNameHtml(s, cur);
    pins().forEach((p, k) => p.classList.toggle('cur', k === cur));
  };
  const select = i => {
    const was = active;
    active = i;
    scene?.focus(i);
    pins().forEach((p, k) => p.classList.toggle('on', k === i));
    if (i === -1) {
      panel.hidden = true;
      if (was >= 0) pins()[was].focus({ preventScroll: true });
      return;
    }
    cur = i;
    showStrip();
    panel.innerHTML = cardHtml(s, i, done, base, enterLesson(i, done, track));
    panel.hidden = false;
    panel.scrollTop = 0;
    panel.focus({ preventScroll: true });
  };
  const setMode = m => {
    if (m !== 'title' && !scene) {
      if (failed) { if (m === 'map') openDrawer(el, drawerHtml(s, done, base), document.activeElement); }
      else want = m;
      return;
    }
    const before = mode;
    mode = m;
    if (!hooks.mode?.(m, scene)) scene.setMode(m);
    title.hidden = m !== 'title';
    bar.hidden = strip.hidden = pinsEl.hidden = m !== 'map';
    if (m !== 'map') { active = -1; panel.hidden = true; pins().forEach(p => p.classList.remove('on', 'cur')); }
    else showStrip();
    if (m === 'title') $('.tm-first').focus({ preventScroll: true });
    if (m === 'map' && before !== 'title') $('.tm-strip [data-open]')?.focus({ preventScroll: true });
  };

  const refresh = () => {
    done = loadProgress(storage);
    s = mapState(done, track);
    title.innerHTML = hooks.title(s, base);
    $('.tm-count').innerHTML = countHtml(s);
    paintPins();
    scene?.setState(s);
    scene?.stand(s.at);
    cur = s.here;
    if (mode === 'map') { showStrip(); if (active >= 0) select(active); }
  };
  refresh();
  const loader = makeLoader($('.st-ld'));
  const open = () => { el.classList.add('tm-on'); loader.done(); };

  el.addEventListener('click', e => {
    if (hooks.click?.(e)) return;
    const b = e.target.closest('[data-go],[data-room],[data-step],[data-open],[data-drawer],[data-video]');
    if (!b) return;
    if ('drawer' in b.dataset) { e.preventDefault(); select(-1); openDrawer(el, drawerHtml(s, done, base), b); }
    else if (b.dataset.video) openVideo(b.dataset.video, b.dataset.title, Number(b.dataset.start) || 0);
    else if (b.dataset.go) setMode(b.dataset.go);
    else if (b.dataset.room) select(+b.dataset.room);
    else if (b.dataset.step) { const n = s.world.stops.length; cur = (cur + +b.dataset.step + n) % n; showStrip(); }
    else select(cur);
  });
  canvas.addEventListener('click', e => {
    if (mode !== 'map') return;
    const i = scene.pick(e.clientX, e.clientY);
    if (i >= 0 && i !== active) select(i);
  });
  el.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.target.closest('dialog[open]')) return;
    if (mode !== 'title' && mode !== 'map') setMode('map');
    else if (active >= 0) select(-1);
    else if (mode === 'map') setMode('title');
  });

  const room = /^#room-(\d+)$/.exec(location.hash)?.[1] - 1;
  const showFps = params.has('fps');
  fps.hidden = !showFps;

  const ready = (async () => {
    try {
      const { createScene, LOAD_TOTAL } = await module();
      const tick = counter(LOAD_TOTAL, loader.progress);
      tick();
      const sc = await createScene(canvas, {
        calm,
        onLoad: tick,
        onFrame: at => {
          const key = at.join();
          if (key === lastAt) return;
          lastAt = key;
          const els = pins();
          const flip = sides(at.map(([x, y], i) => ({ x, y, w: els[i].lastChild.offsetWidth })));
          at.forEach(([x, y], i) => {
            els[i].style.transform = `translate(${x}px, ${y}px)`;
            const side = flip[i] ? 'left' : '';
            if ((els[i].dataset.side ?? '') !== side) side ? els[i].dataset.side = side : delete els[i].dataset.side;
          });
        },
        onArrive: () => hooks.arrive?.(),
        onFps: n => { if (showFps) fps.textContent = `${n} frames a second`; },
      });
      sc.setState(s);
      sc.stand(s.at);
      sc.resize();
      sc.setMode(mode);
      scene = sc;
    } catch {
      failed = true;
      el.classList.add('tm-fail');
      open();
      if (want === 'map') setMode('map');
      return;
    }
    await scene.addHero().catch(() => {});
    el.classList.add('tm-3d');
    open();
    new ResizeObserver(() => scene.resize()).observe(canvas);
    if (hooks.ready?.(scene)) return;
    let seen = true;
    const sync = () => {
      const on = seen && !document.hidden;
      on ? scene.start() : scene.stop();
      hooks.visible?.(on);
    };
    new IntersectionObserver(([x]) => { seen = x.isIntersecting; sync(); }).observe(el);
    document.addEventListener('visibilitychange', sync);
    sync();
    if (room >= 0 && room < s.world.stops.length) {
      setMode('map');
      if (s.here > room) { scene.stand(s.world.at(room)); await scene.walk(s.at); select(s.here); }
      else select(room);
    } else if (want) setMode(want);
  })();

  return { refresh, ready, setMode };
}
