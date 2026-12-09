import { mountStage } from '../../assets/stage/stage.js';
import { ICON } from '../../assets/stage/icons.js';
import { flatLessons, lessonById } from '../../assets/tracks/model.js';
import { linkLessons } from '../../assets/tracks/links.js';
import { loadMujoco } from './mujoco.js';
import { makeSim, DT } from './robot.js';
import { makeScene } from './scene.js';
import { loadedAfter } from './loading.js';
import { makeView } from './view.js';
import { SAYS, FAILED } from './says.js';

const padHtml = `<span class="st-keys">You can also hold the Left or Right arrow key.</span><div class="st-pad"><button class="st-b" type="button" data-hold="-1" aria-label="Drive left">${ICON.back}</button><button class="st-b" type="button" data-hold="1" aria-label="Drive right">${ICON.next}</button></div>`;

// `make(kit)` is the lesson: it returns { alt, ready(), tick(), chips(), build(api) }. The world runs tick() every DT of the frame clock, scaled by kit.speed, and draws the robot from kit.sim.
export function play(root, make) {
  const id = document.body.dataset.lesson, self = lessonById(id);
  const say = root.querySelector('.st-ld-say');
  const mujoco = loadMujoco();
  const scene = makeScene(self.partIndex);
  let mj, setChips = () => {}, lastChips = '', ready = false;
  const pending = [];

  const kit = {
    sim: null, F: 0, speed: 1, glow: false, held: 0, onHold: null, padHtml,
    makeSim: () => makeSim(mj),
    show: sim => { kit.sim = sim; },
    reset(sim, th = 0, x = 0, rise = true) {
      if (rise && sim === kit.sim) scene.lift();
      sim.reset(th, x); kit.F = 0;
    },
    float(text) {
      const { W, H, pad } = scene.box(), el = root.querySelector('[data-st="floats"]');
      el.innerHTML = `<span class="st-fl st-pit" style="left:${(W - pad.r) / 2}px;top:${pad.t + (H - pad.t - pad.b) * .3}px;white-space:nowrap">${text}</span>`;
      setTimeout(() => { el.innerHTML = ''; }, 950);
    },
  };
  const L = make(kit);

  let last = 0, acc = 0;
  const frame = now => {
    const el = Math.min(.1, (now - last) / 1000);
    last = now; acc += el * kit.speed;
    while (acc >= DT) { L.tick(); acc -= DT; }
    scene.draw(kit.sim, { now, el, glow: kit.glow, force: kit.F });
    const [l, r] = L.chips();
    if (l + r !== lastChips) { lastChips = l + r; setChips(l, r); }
    requestAnimationFrame(frame);
  };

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
    for (const o of [b.OPEN, ...b.STEPS]) { const f = o.sync; o.sync = () => (ready ? f.call(o) : pending.push(() => f.call(o))); }
    return b;
  };
  const loaded = paint => loadedAfter([...scene.files, mujoco])(paint).then(values => {
    mj = values.at(-1);
    scene.build(values.slice(0, -1));
    L.ready();
    ready = true; pending.pop()?.();
    last = performance.now(); requestAnimationFrame(frame);
  }).catch(e => { say.textContent = FAILED; throw e; });

  const inTrack = flatLessons().filter(l => l.trackId === self.trackId);
  mountStage(root, build, {
    makeView: (cv, gl) => makeView(cv, gl, scene, L.alt),
    loaded, says: SAYS,
    link: html => linkLessons(html, inTrack, id, '../'),
  });
}
