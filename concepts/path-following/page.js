// Lesson 10 on the outpost stage, seen from above: a small model of a robot drives a path with two corners, aiming a chosen distance ahead of itself.
import { mount } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { P, YARD, OFF, LIM, NEAR, FAR, MIN_AIM, MAX_AIM, AIM_STEP, fresh, step, result, passed, WORDS } from './sim.js';

const shift = ([x, y]) => [x + OFF, y + OFF];
const idle = L => ({ ...fresh(L), on: false });

mount(document.querySelector('.st-root'), kit => {
  let L = 1, r = idle(1), runs = [], from = 0, view;
  const mine = () => runs.slice(from), last = f => mine().findLast(f);
  const near = q => q.L <= NEAR, far = q => q.L >= FAR;
  const drive = async () => {
    r = fresh(L);
    while (r.on) await view.wait(50);
    runs.push(result(r));
    await view.wait(500);
  };
  const dial = {
    live: () => kit.dial('L', WORDS.label(L), MIN_AIM, MAX_AIM, AIM_STEP, L),
    input(el) { L = +el.value; el.previousElementSibling.textContent = WORDS.label(L); if (!r.on) r = idle(L); },
  };
  const place = () => kit.top(...shift([r.x, r.y]), r.th);
  const scene = () => { L = 1; r = idle(1); from = runs.length; place(); };

  return {
    yard: YARD,
    alt: WORDS.alt,
    ready: place,
    tick() {
      kit.speed = r.on ? 4 : 1;
      if (!r.on) return;
      r = step(r);
      place();
    },
    chips: () => [WORDS.chipAim(r.on ? r.L : L), r.t ? WORDS.chipRun(result(r)) : ''],
    follow: () => ({ path: P.map(shift), band: LIM / 50, trace: r.trace.map(shift), from: shift([r.x, r.y]), aim: shift(r.aim), goal: { label: WORDS.goal, x: P[3][0] + OFF, y: P[3][1] + OFF } }),
    build({ view: v, btn }) {
      view = v;
      const go = () => btn(WORDS.driveBtn, 'go');
      return {
        place: 3,
        OPEN: { ...WORDS.open, sync() { runs = []; scene(); } },
        STEPS: [
          { flat: true, title: WORDS.closeTitle, ...dial, task: WORDS.closeTask, controls: go, act: drive,
            done: () => !!last(near),
            tale: () => WORDS.closeTale(last(near)),
            means: WORDS.closeMeans,
            next: WORDS.closeNext,
            sync: scene },
          { flat: true, title: WORDS.farTitle, ...dial, task: WORDS.farTask, controls: go, act: drive,
            done: () => !!last(far),
            tale: () => WORDS.farTale(last(far)),
            means: WORDS.farMeans,
            next: WORDS.farNext,
            sync: scene },
          { flat: true, title: WORDS.midTitle, ...dial, task: () => WORDS.midTask(mine().at(-1)), controls: go, act: drive,
            done: () => !!last(passed),
            tale: () => WORDS.midTale(last(passed)),
            extra: () => { const by = mine().toSorted((a, b) => a.L - b.L); return sheetTable(WORDS.midHead, by.map(WORDS.midRow), by.findIndex(passed)); },
            means: WORDS.midMeans,
            next: WORDS.midNext,
            sync: scene },
          { flat: true, title: WORDS.layersTitle, done: () => true,
            tale: WORDS.layersTale,
            extra: () => sheetTable(WORDS.layersHead, WORDS.layersRows(...[near, far, passed].map(f => runs.findLast(f))), 1),
            means: WORDS.layersMeans,
            sync() { r = idle(1); place(); } },
        ],
        reset() { runs = []; scene(); },
        auto: { 1: () => { L = .3; return drive(); }, 2: () => { L = 2.5; return drive(); }, 3: () => { L = 1.5; return drive(); } },
      };
    },
  };
}, { physics: false });
