// Lesson 4 on the outpost stage: P, D and I are added one at a time to park the robot on a mark, and the last test tilts the strip.
import { mount, FELL } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { WORDS, SLOPE, P_HELD, D_HELD, trial, startOf, limitOf, settled, parked, rows } from './sim.js';

const RANGE = { P: [1, 12, 1], D: [0, 20, 1], I: [0, 8, .5] };

mount(document.querySelector('.st-root'), kit => {
  let flat, hill, sim, sc = 0, v = { P: P_HELD, D: 0, I: 0 }, tr = null, runs = { 1: [], 2: [], 3: [] }, view;
  const place = () => { sim = sc >= 3 ? hill : flat; kit.show(sim); kit.reset(sim, 0, startOf(sim)); kit.flag(0); };
  const run = async () => {
    place(); tr = trial(sim, v, limitOf(sim));
    while (tr) await view.wait(50);
    await view.wait(600);
  };
  const endless = () => { place(); tr = trial(sim, v); };
  const dial = n => ({
    live: () => kit.dial(n, WORDS.dial(n, v[n]), ...RANGE[n], v[n]),
    input(el) { v[n] = +el.value; el.previousElementSibling.textContent = WORDS.dial(n, v[n]); },
  });

  return {
    alt: WORDS.alt,
    ready() { flat = kit.makeSim(); hill = kit.makeSim({ slope: SLOPE }); sim = flat; place(); },
    tick() {
      const { s } = sim;
      kit.speed = sc === 3 ? 2 : 1; kit.glow = !!tr;
      if (!tr) { kit.F = 0; if (Math.abs(s.th) > FELL) sim.tick(0); return; }
      const r = tr.step();
      kit.F = tr.u;
      if (!r) return;
      if (sc === 4) return endless();
      runs[sc].push(r); tr = null;
      kit.float(r.fell ? WORDS.floatFell : r.off ? WORDS.floatOff : WORDS.floatNear(r.x));
    },
    chips: () => [WORDS.chips.off(sim.s.x), WORDS.chips.set(v.P, v.I, v.D)],
    build({ view: vw, btn }) {
      view = vw;
      const go = () => btn('Let go', 'go');
      const step = (n, key, name, { set, ...rest }) => ({
        title: WORDS[`${key}Title`],
        task: WORDS[`${key}Task`],
        ...dial(name),
        controls: go,
        act: run,
        ...rest,
        sync() { sc = n; tr = null; Object.assign(v, set); place(); },
      });
      return {
        place: 1,
        OPEN: { ...WORDS.open, sync() { sc = 0; tr = null; v = { P: P_HELD, D: 0, I: 0 }; place(); } },
        STEPS: [
          step(1, 'p', 'P', {
            set: { D: 0, I: 0 },
            done: () => runs[1].length >= 2,
            tale: () => WORDS.pTale(runs[1].at(-2), runs[1].at(-1)),
            means: WORDS.pMeans,
            next: WORDS.pNext,
          }),
          step(2, 'd', 'D', {
            set: { P: P_HELD, I: 0 },
            done: () => runs[2].some(settled),
            tale: () => WORDS.dTale(runs[2].findLast(settled), runs[2].find(r => r.fell)),
            means: WORDS.dMeans,
            next: WORDS.dNext,
          }),
          step(3, 'i', 'I', {
            set: { P: P_HELD, D: D_HELD, I: 0 },
            done: () => runs[3].some(parked),
            tale: () => WORDS.iTale(runs[3].find(r => r.I === 0 && !r.fell), runs[3].findLast(parked)),
            means: WORDS.iMeans,
            next: WORDS.iNext,
          }),
          {
            title: WORDS.endTitle, tale: WORDS.endTale, means: WORDS.endMeans,
            extra: () => sheetTable(WORDS.table, rows(runs[1].at(-1), runs[2].findLast(settled), runs[3].findLast(parked))),
            sync() { sc = 4; v = { P: P_HELD, D: D_HELD, I: runs[3].findLast(parked).I }; endless(); },
          },
        ],
        reset() { runs = { 1: [], 2: [], 3: [] }; },
        auto: { 1: () => { v.P = runs[1].length ? 3 : 6; return run(); }, 2: () => { v.D = 12; return run(); }, 3: () => { v.I = runs[3].length ? 2 : 0; return run(); } },
      };
    },
  };
});
