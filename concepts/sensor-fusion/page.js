// Lesson 6 on the outpost stage: the robot steers by an accelerometer, a gyro and then a blend of the two, and the learner finds a blend that keeps it up.
import { mount, deg, FELL } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { LEAN, DEFAULT, MIN, STEP, ACCEL_ONLY, GYRO_ONLY, BLEND, WORDS, trial, ok } from './sim.js';

mount(document.querySelector('.st-root'), kit => {
  let sim, sc = 0, a = BLEND, tr = null, est = 0, out = {}, view;
  const run = async mix => {
    a = mix; kit.reset(sim, LEAN); est = 0; tr = trial(sim, a);
    while (tr) await view.wait(50);
    await view.wait(600);
  };
  const lastOf = n => out[n].at(-1);
  const dial = {
    live: () => kit.dial('a', WORDS.dial(a), MIN, 1, STEP, a),
    input(el) { a = +el.value; el.previousElementSibling.textContent = WORDS.dial(a); },
  };

  return {
    alt: WORDS.alt,
    ready() { sim = kit.makeSim(); kit.show(sim); kit.reset(sim, LEAN); },
    tick() {
      const { s } = sim;
      kit.glow = !!tr; kit.speed = tr ? 2 : 1;
      if (!tr) { kit.F = 0; if (Math.abs(s.th) > FELL) sim.tick(0); return; }
      const r = tr.step();
      kit.F = tr.u; est = tr.est;
      if (!r) return;
      (out[sc] ??= []).push(r); tr = null;
      kit.float(ok(r) ? WORDS.floatUp : r.fell ? WORDS.floatFell : WORDS.floatOff);
    },
    chips: () => [WORDS.chips.lean(deg(sim.s.th)), tr || sc > 0 ? WORDS.chips.says(deg(est)) : ''],
    build({ view: v, btn }) {
      view = v;
      const step = (n, key, mix, extra) => ({
        title: WORDS[`${key}Title`], task: WORDS[`${key}Task`],
        controls: () => btn(WORDS[`${key}Btn`], 'go'),
        async act() { await run(mix ?? a); },
        sync() { sc = n; est = 0; },
        ...extra,
      });
      return {
        place: 2,
        OPEN: { ...WORDS.open, sync() { sc = 0; tr = null; est = 0; kit.reset(sim, LEAN); } },
        STEPS: [
          step(1, 'shaky', ACCEL_ONLY, { done: () => !!out[1], tale: () => WORDS.shakyTale(lastOf(1)), means: WORDS.shakyMeans, next: WORDS.shakyNext }),
          step(2, 'drift', GYRO_ONLY, { done: () => !!out[2], tale: () => WORDS.driftTale(lastOf(2)), means: WORDS.driftMeans, next: WORDS.driftNext }),
          step(3, 'blend', null, {
            ...dial,
            done: () => !!out[3]?.some(ok),
            tale: () => WORDS.blendTale(out[3].findLast(ok), lastOf(1), out[3].filter(r => !ok(r)).length),
            means: WORDS.blendMeans,
            next: WORDS.blendNext,
            sync() { sc = 3; a = DEFAULT; },
          }),
          { title: WORDS.endTitle, task: WORDS.endTask, done: () => true, tale: () => WORDS.endTale, means: WORDS.endMeans,
            extra: () => sheetTable(WORDS.table, WORDS.rows(lastOf(1), lastOf(2), out[3].findLast(ok)), 2),
            sync() { sc = 4; } },
        ],
        reset() { out = {}; a = BLEND; },
        auto: { 1: () => run(ACCEL_ONLY), 2: () => run(GYRO_ONLY), 3: () => run(BLEND) },
      };
    },
  };
});
