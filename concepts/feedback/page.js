// Lesson 3 on the outpost stage: one dial sets how hard the robot pushes back against its lean, and the learner finds what too little and too much do.
import { mount, deg, DT, FELL } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { LEAN, WORDS, trial, told, isLow, isHigh, isOk } from './sim.js';

mount(document.querySelector('.st-root'), kit => {
  let sim, kp = 8, sc = 0, tr = null, tries = [], view;
  const found = { low: () => tries.findLast(isLow), high: () => tries.findLast(isHigh), ok: () => tries.findLast(isOk) };
  const go = btn => () => btn('Let go', 'go');
  const run = async () => {
    kit.reset(sim, LEAN); tr = trial(sim, kp);
    while (tr) await view.wait(50);
    await view.wait(600);
  };
  const dial = {
    live: () => kit.dial('kp', WORDS.dial(kp), 0, 60, 1, kp),
    input(el) { kp = +el.value; el.previousElementSibling.textContent = WORDS.dial(kp); },
  };
  const endless = () => { kit.reset(sim, LEAN); tr = trial(sim, kp, Infinity); };

  return {
    alt: WORDS.alt,
    ready() { sim = kit.makeSim(); kit.show(sim); },
    tick() {
      const { s } = sim;
      kit.glow = !!tr;
      if (!tr) { kit.F = 0; if (Math.abs(s.th) > FELL) sim.tick(0); return; }
      const r = tr.step();
      kit.F = tr.u;
      if (!r) return;
      if (sc === 4) return endless();
      tries.push(r); tr = null;
      kit.float(r.fell ? WORDS.floatFell(r.t) : r.off ? WORDS.floatOff : WORDS.floatUp);
    },
    chips: () => [tr ? WORDS.chips.up(tr.k * DT) : WORDS.chips.lean(deg(sim.s.th)), WORDS.chipDial(kp)],
    build({ view: v, btn }) {
      view = v;
      const step = (n, key, extra) => ({
        title: WORDS[`${key}Title`],
        task: WORDS[`${key}Task`],
        ...dial,
        controls: go(btn),
        act: run,
        done: () => !!found[key](),
        tale: () => WORDS[`${key}Tale`](found[key]()),
        means: WORDS[`${key}Means`],
        next: WORDS[`${key}Next`],
        sync() { sc = n; tr = null; kit.reset(sim, LEAN); },
        ...extra,
      });
      return {
        place: 1,
        OPEN: { ...WORDS.open, sync() { sc = 0; tr = null; kit.reset(sim, 0); } },
        STEPS: [
          step(1, 'low'),
          step(2, 'high'),
          step(3, 'ok', { extra: () => { const last = tries.slice(-5); return sheetTable(WORDS.table, last.map(t => [t.kp, told(t)]), last.findLastIndex(isOk)); } }),
          { title: WORDS.endTitle, tale: () => WORDS.endTale(kp), means: WORDS.endMeans, sync() { sc = 4; kp = found.ok()?.kp ?? 8; endless(); } },
        ],
        reset() { tries = []; },
        auto: { 1: () => { kp = 2; return run(); }, 2: () => { kp = 40; return run(); }, 3: () => { kp = 8; return run(); } },
      };
    },
  };
});
