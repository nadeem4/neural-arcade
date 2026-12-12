// Lesson 5 on the outpost stage: three faults of a real motor are switched on one at a time, then the controller strength is turned down to suit the machine.
import { mount, FELL } from '../../worlds/outpost/index.js';
import { LEAN, BIG, SMALL, BIG_TICKS, SMALL_TICKS, FULL, WEAK, READ, SLOW, LATE_READS, STRENGTH, FAULTS, WORDS, trial, calm } from './sim.js';

mount(document.querySelector('.st-root'), kit => {
  let sim, sc = 0, f = { ...FAULTS }, tr = null, last = null, out = {}, view;
  const set = o => { f = { ...FAULTS, ...o }; tr = null; kit.reset(sim, LEAN); };
  const run = async (newtons = SMALL, ticks = SMALL_TICKS) => {
    kit.reset(sim, LEAN); last = null; tr = trial(sim, f, newtons, ticks);
    while (tr) await view.wait(50);
    await view.wait(500);
    return last;
  };
  const endless = () => { kit.reset(sim, LEAN); tr = trial(sim, f, SMALL, SMALL_TICKS); };
  const dial = {
    live: () => kit.dial('g', WORDS.dial(f.g), ...STRENGTH, Math.round(f.g * 100)),
    input(el) { f.g = el.value / 100; el.previousElementSibling.textContent = WORDS.dial(f.g); },
  };

  return {
    alt: WORDS.alt,
    ready() { sim = kit.makeSim(); kit.show(sim); kit.reset(sim, LEAN); },
    tick() {
      const { s } = sim;
      kit.glow = !!tr;
      if (!tr) { kit.F = 0; if (Math.abs(s.th) > FELL) sim.tick(0); return; }
      const r = tr.step();
      kit.F = tr.u;
      if (!r) return;
      if (sc === 5) return endless();
      last = r; tr = null;
      if (r.fell) kit.float(WORDS.floatFell);
    },
    chips: () => [WORDS.chips.lean(Math.round(Math.abs(sim.s.th) * 57.3)), [, WORDS.chips.motor(f.lim), WORDS.chips.late(f.late), WORDS.chips.loop(f.every), WORDS.chips.late(f.late), WORDS.chips.late(f.late)][sc] ?? ''],
    build({ view: vw, btn }) {
      view = vw;
      const sw = (name, offLabel, onLabel, on) => kit.seg(name, btn(offLabel, 'off', { on: !on }) + btn(onLabel, 'on', { on }));
      const weak = () => f.lim < FULL ? 'weak' : 'full';
      return {
        place: 1,
        OPEN: { ...WORDS.open, sync() { sc = 0; set({}); } },
        STEPS: [
          { title: WORDS.weakTitle, task: WORDS.weakTask,
            controls: () => sw('Motor force', 'Full force', 'Limited', f.lim < FULL) + btn('Push it', 'push'),
            async act(a) { if (a !== 'push') return set({ lim: a === 'on' ? WEAK : FULL }); out[weak()] = await run(BIG, BIG_TICKS); },
            done: () => !!out.full && !!out.weak,
            tale: () => WORDS.weakTale(out.full, out.weak), means: WORDS.weakMeans, next: WORDS.weakNext,
            sync() { sc = 1; set({}); } },
          { title: WORDS.lateTitle, task: WORDS.lateTask,
            controls: () => sw('Motor delay', 'On time', WORDS.late, !!f.late),
            async act(a) { set({ late: a === 'on' ? LATE_READS : 0 }); out[f.late ? 'late' : 'ontime'] = await run(); },
            done: () => !!out.late,
            tale: () => WORDS.lateTale(out.late, out.ontime), means: WORDS.lateMeans, next: WORDS.lateNext,
            sync() { sc = 2; set({}); } },
          { title: WORDS.slowTitle, task: WORDS.slowTask,
            controls: () => sw('Loop time', ...WORDS.every, f.every > READ),
            async act(a) { set({ every: a === 'on' ? SLOW : READ }); out[f.every > READ ? 'slow' : 'fast'] = await run(); },
            done: () => !!out.slow,
            tale: () => WORDS.slowTale(out.slow, out.fast), means: WORDS.slowMeans, next: WORDS.slowNext,
            sync() { sc = 3; set({}); } },
          { title: WORDS.tuneTitle, task: WORDS.tuneTask, ...dial,
            controls: () => btn('Try it', 'go'),
            async act() { set({ late: LATE_READS, g: f.g }); (out.tune ??= []).push(await run()); },
            done: () => !!out.tune?.some(calm),
            tale: () => WORDS.tuneTale(out.tune.findLast(calm), out.late), means: WORDS.tuneMeans, next: WORDS.tuneNext,
            sync() { sc = 4; set({ late: LATE_READS }); } },
          { title: WORDS.endTitle, tale: () => WORDS.endTale(f.g), means: WORDS.endMeans,
            sync() { sc = 5; set({ late: LATE_READS, g: out.tune.findLast(calm).g }); endless(); } },
        ],
        reset() { out = {}; },
        auto: {
          1: async () => { set({ lim: out.full ? WEAK : FULL }); out[weak()] = await run(BIG, BIG_TICKS); },
          2: async () => { set({ late: LATE_READS }); out.late = await run(); },
          3: async () => { set({ every: SLOW }); out.slow = await run(); },
          4: async () => { set({ late: LATE_READS, g: .5 }); (out.tune ??= []).push(await run()); },
        },
      };
    },
  };
});
