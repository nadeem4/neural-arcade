// Lesson 2 on the outpost stage: record one drive, play it back as a script, then see what a little dust does to it and what looking and correcting changes.
import { mount, hold } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { N, START, GOAL, DUSTY, WORDS, runner } from './sim.js';

mount(document.querySelector('.st-root'), kit => {
  let clean, dusty, cur, run = null, mode = 'hold', hx = START, hk = 0, u = 0, job = null, script = [], out = {}, view;
  const setup = sim => { kit.show(sim); kit.reset(sim, 0, START); cur = sim; mode = 'hold'; hx = START; hk = 0; job = null; run = null; kit.flag(GOAL); };
  const start = async (key, sim, m) => {
    setup(sim);
    run = runner(sim, m === 'replay' ? script : undefined); mode = m; job = key;
    while (job) await view.wait(50);
    await view.wait(700);
  };
  const end = r => {
    if (job === 'rec') script = run.sent;
    out[job] = r; job = null; kit.F = 0;
    if (r.fell) { mode = 'down'; kit.float(WORDS.chips.down); } else { hx = GOAL; mode = run.sent.length ? 'hold' : 'stop'; }
  };

  return {
    alt: WORDS.alt,
    ready() { clean = kit.makeSim(); dusty = kit.makeSim(DUSTY); setup(clean); },
    tick() {
      kit.glow = mode === 'drive' || mode === 'hold';
      if (mode === 'stop') return;
      if (mode === 'down') return cur.tick(0);
      if (mode === 'hold') { if (hk++ % 2 === 0) u = hold(cur.s, hx); return cur.tick(u); }
      const r = run.step();
      kit.F = run.u;
      if (r) end(r);
    },
    chips: () => {
      const c = WORDS.chips;
      return [c.flag(Math.abs(GOAL - cur.s.x)), mode === 'down' ? `<span class="st-neg">${c.down}</span>` : mode === 'replay' ? c.replay(Math.min(N, (run.k >> 1) + 1)) : c[mode === 'hold' ? 'wait' : mode]];
    },
    build({ view: v, btn }) {
      view = v;
      const step = (i, p, key, sim, m, extra) => ({
        title: WORDS[`${p}Title`],
        task: WORDS[`${p}Task`],
        controls: () => btn(WORDS.go[i], 'go'),
        act: () => start(key, sim(), m),
        done: () => !!out[key],
        tale: () => WORDS[`${p}Tale`](out[key]),
        means: WORDS[`${p}Means`],
        next: WORDS[`${p}Next`],
        sync() { setup(sim()); },
        ...extra,
      });
      return {
        place: 0,
        OPEN: { ...WORDS.open, sync() { setup(clean); } },
        STEPS: [
          step(0, 'rec', 'rec', () => clean, 'drive'),
          step(1, 'clean', 'clean', () => clean, 'replay'),
          step(2, 'dust', 'dusty', () => dusty, 'replay'),
          step(3, 'ctl', 'ctl', () => dusty, 'drive', { extra: () => sheetTable(['', 'Floor', 'What happened'], WORDS.ctlRows(out), 2) }),
        ],
        reset() { out = {}; },
      };
    },
  };
});
