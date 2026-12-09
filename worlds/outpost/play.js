import { mountStage, float } from '../../assets/stage/stage.js';
import { counter } from '../../assets/stage/loader.js';
import { ICON } from '../../assets/stage/icons.js';
import { flatLessons, lessonById } from '../../assets/tracks/model.js';
import { linkLessons } from '../../assets/tracks/links.js';
import { loadMujoco } from './mujoco.js';
import { makeSim, DT } from './robot.js';
import { makeScene } from './scene.js';
import { makeView } from './view.js';
import { FAILED } from './says.js';

const padHtml = `<span class="st-keys">You can also hold the Left or Right arrow key.</span><div class="st-pad"><button class="st-b" type="button" data-hold="-1" aria-label="Drive left">${ICON.back}</button><button class="st-b" type="button" data-hold="1" aria-label="Drive right">${ICON.next}</button></div>`;

// `make(kit)` is the lesson: it returns { alt, ready(), tick(), chips(), build(api) }. The world runs tick() every DT of the frame clock, scaled by kit.speed, and draws the robot from kit.sim.
export function play(root, make) {
  const id = document.body.dataset.lesson, self = lessonById(id);
  const say = root.querySelector('.st-ld-say');
  const mujoco = loadMujoco();
  const scene = makeScene(self.partIndex);
  let mj, setChips = () => {}, lastChips = '', ready = false, visible = true, looping = false, pending = null;

  const kit = {
    sim: null, F: 0, speed: 1, glow: false, held: 0, onHold: null, padHtml,
    makeSim: opts => makeSim(mj, opts),
    reset(sim, th = 0, x = 0, rise = true) {
      if (rise && sim === kit.sim) scene.lift();
      sim.reset(th, x); kit.F = 0;
    },
    show(sim) { kit.sim = sim; scene.show(sim); },
    flag: x => scene.flag(x),
    dial: (id, label, min, max, step, value) => `<label class="st-line" for="${id}">${label}</label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" style="width:100%;min-height:44px">`,
    float(text) {
      const { W, H, pad } = scene.box();
      float(root, text, 'st-pit', (W - pad.r) / 2, pad.t + (H - pad.t - pad.b) * .3, ';white-space:nowrap');
    },
  };
  const L = make(kit);

  const fps = new URLSearchParams(location.search).has('fps') && root.querySelector('.st-box').appendChild(Object.assign(document.createElement('p'), { className: 'op-fps' }));
  let last = 0, acc = 0, frames = 0, since = 0;
  const frame = now => {
    if (!visible) { looping = false; return; }
    if (fps && ++frames && (since += now - last) >= 1000) { fps.textContent = `${Math.round(frames * 1000 / since)} frames a second`; frames = since = 0; }
    const el = Math.min(.1, (now - last) / 1000);
    last = now; acc += el * kit.speed;
    while (acc >= DT) { L.tick(); acc -= DT; }
    scene.draw(kit.sim, { now, el, glow: kit.glow, force: kit.F });
    const [l, r] = L.chips();
    if (l + r !== lastChips) { lastChips = l + r; setChips(l, r); }
    requestAnimationFrame(frame);
  };

  const resume = () => {
    if (!ready || !visible || looping) return;
    looping = true; last = performance.now(); requestAnimationFrame(frame);
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; resume(); }).observe(root);

  const press = d => {
    if (d && !root.querySelector('[data-hold]')) return;
    if (d === kit.held) return;
    kit.held = d; kit.onHold?.(d);
  };
  root.addEventListener('pointerdown', e => { const b = e.target.closest('[data-hold]'); if (b) { e.preventDefault(); press(+b.dataset.hold); } });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => press(0));
  root.addEventListener('contextmenu', e => { if (e.target.closest('[data-hold]')) e.preventDefault(); });
  addEventListener('keydown', e => {
    const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!d || e.repeat || !root.querySelector('[data-hold]')) return;
    e.preventDefault(); press(d);
  });
  addEventListener('keyup', e => { if ((e.key === 'ArrowLeft' && kit.held < 0) || (e.key === 'ArrowRight' && kit.held > 0)) press(0); });

  // The opening card shows at once; a scene that needs the simulator waits for it.
  const build = api => {
    setChips = api.chips;
    const b = L.build(api);
    for (const o of [b.OPEN, ...b.STEPS]) { const f = o.sync; o.sync = () => (ready ? f.call(o) : (pending = () => f.call(o))); }
    return b;
  };
  const loaded = paint => {
    const files = [...scene.files, mujoco], tick = counter(files.length, paint);
    for (const f of files) f.then(tick, () => {});
    return Promise.all(files).then(values => {
      mj = values.at(-1);
      scene.build(values.slice(0, -1));
      L.ready();
      ready = true; pending?.();
      resume();
    }).catch(() => {
      say.innerHTML = `${FAILED} <a href="">Reload the page</a> to try again.`;
      return new Promise(() => {}); // the loader stays up: mountStage fades it only when loaded settles
    });
  };

  const inTrack = flatLessons().filter(l => l.trackId === self.trackId);
  mountStage(root, build, {
    makeView: (cv, gl) => makeView(cv, gl, scene, L.alt),
    loaded,
    link: html => linkLessons(html, inTrack, id, '../'),
  });
}
