import { mapState, enterLesson } from './state.js';
import { sides } from './sides.js';
import { LAYOUT } from './layout.js';
import { titleHtml, pinsHtml, stripNameHtml, cardHtml, partLine, drawerHtml, countHtml } from './menu.js';
import { introLength } from './intro.js';
import { makeMapSound } from './sound.js';
import { STOPS } from '../stops.js';
import { loadProgress } from '../../../assets/tracks/progress.js';
import { openVideo } from '../../../assets/video.js';
import { makeLoader, counter } from '../../../assets/stage/loader.js';

// Wires the temple screen already written into `el` by the page (the loader, the title and the menu), brings it up to date with progress and loads the 3D scene behind it; the loader goes and the menu fades in once the scene and the explorer have loaded, or failed to. Returns refresh(), which reads progress again.
export function mountWorld(el, track, { storage, calm = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const base = '../';
  let done = loadProgress(storage), s = mapState(done, track);
  const $ = sel => el.querySelector(sel);
  const [title, bar, strip, panel, pinsEl, canvas, fps, film] = ['.tm-title', '.tm-bar', '.tm-strip', '.tm-panel', '.tm-pins', '.tm-cv', '.tm-fps', '.tm-film'].map($);
  const params = new URLSearchParams(location.search), rec = params.has('record');
  if (rec) document.documentElement.classList.add('tm-rec');
  const snd = makeMapSound();
  const paintSound = () => el.querySelectorAll('[data-snd]').forEach(b => { b.lastChild.textContent = snd.on ? 'Sound: on' : 'Sound: off'; b.setAttribute('aria-pressed', snd.on); });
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

  let opener = null, lastAt = '', scene = null, failed = false, mode = 'title', active = -1, cur = s.here, want = null;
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
    if ((m === 'map' || m === 'intro') && !scene) {
      if (failed) { if (m === 'map') { opener = document.activeElement; $('.tm-drawer').showModal(); } }
      else want = m;
      return;
    }
    const before = mode;
    mode = m;
    if (m === 'intro') {
      shown = null; lit = 0; stepAt = 0;
      scene.startIntro({ frame: introFrame, end: () => setMode('map') });
      $('.tm-top [data-go]').focus({ preventScroll: true });
    } else scene.setMode(m);
    title.hidden = m !== 'title';
    film.hidden = m !== 'intro';
    bar.hidden = strip.hidden = pinsEl.hidden = m !== 'map';
    if (m !== 'map') { active = -1; panel.hidden = true; pins().forEach(p => p.classList.remove('on', 'cur')); }
    else showStrip();
    if (m === 'title') $('.tm-first').focus({ preventScroll: true });
    if (m === 'map' && before === 'intro') $('.tm-strip [data-open]')?.focus({ preventScroll: true });
  };

  const refresh = () => {
    done = loadProgress(storage);
    s = mapState(done, track);
    title.innerHTML = titleHtml(s, base);
    paintSound();
    $('.tm-count').innerHTML = countHtml(s);
    $('.tm-drawer').outerHTML = drawerHtml(s, done, base);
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
    if (e.target.matches('.tm-drawer')) { e.target.close(); return; }
    const b = e.target.closest('[data-go],[data-room],[data-step],[data-open],[data-snd],[data-drawer],[data-drawer-close],[data-video]');
    if (!b) return;
    if ('drawer' in b.dataset) { e.preventDefault(); opener = b; select(-1); $('.tm-drawer').showModal(); }
    else if ('drawerClose' in b.dataset) $('.tm-drawer').close();
    else if (b.dataset.video) openVideo(b.dataset.video, b.dataset.title);
    else if ('snd' in b.dataset) { snd.press(); paintSound(); }
    else if (b.dataset.go === 'intro') { snd.begin(); paintSound(); setMode('intro'); }
    else if (b.dataset.go) setMode(b.dataset.go);
    else if (b.dataset.room) select(+b.dataset.room);
    else if (b.dataset.step) { cur = (cur + +b.dataset.step + STOPS.length) % STOPS.length; showStrip(); }
    else select(cur);
  });
  el.addEventListener('close', e => { if (e.target.matches('.tm-drawer')) opener?.focus({ preventScroll: true }); }, true);
  canvas.addEventListener('click', e => {
    if (mode !== 'map') return;
    const i = scene.pick(e.clientX, e.clientY);
    if (i >= 0 && i !== active) select(i);
  });
  el.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.target.closest('dialog[open]')) return;
    if (mode === 'intro') setMode('map');
    else if (active >= 0) select(-1);
    else if (mode === 'map') setMode('title');
  });

  const room = /^#room-(\d+)$/.exec(location.hash)?.[1] - 1;
  const showFps = params.has('fps');
  fps.hidden = !showFps;

  const ready = (async () => {
    try {
      const { createScene, LOAD_TOTAL } = await import('./scene.js');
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
    if (rec) {
      setMode('intro');
      window.__tm = { frames: n => Math.ceil(introLength(calm) / 1000 * n), seek: ms => { caption(scene.seek(ms).caption); } };
      return;
    }
    let seen = true;
    const sync = () => {
      const on = seen && !document.hidden;
      on ? scene.start() : scene.stop();
      snd.hush(!on);
    };
    new IntersectionObserver(([x]) => { seen = x.isIntersecting; sync(); }).observe(el);
    document.addEventListener('visibilitychange', sync);
    sync();
    if (room >= 0 && room < STOPS.length) {
      setMode('map');
      if (s.here > room) { scene.stand(LAYOUT[room].at); await scene.walk(s.at); select(s.here); }
      else select(room);
    } else if (want) setMode(want);
  })();

  return { refresh, ready };
}
