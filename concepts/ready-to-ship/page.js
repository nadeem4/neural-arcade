import { mount, ship, keepBest, makeLab, FELL, deg } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import runs from '../reality-gap/runs.js';
import { YARD, LAG, episode } from '../reality-gap/sim.js';
import { GUARD, OFF, WATCH, guard, batch, easy, goodGuard, hardGate, WORDS } from './sim.js';

const ID = 'ready-to-ship', P = runs.p;
const fresh = () => ({ easy: null, mix: null, guard: null, hard: null, yard: null });

mount(document.querySelector('.st-root'), kit => {
  let lab, yard, sim, view, job = null, chip = null, g = null;
  let r = fresh(), at = GUARD.start, last = null, mine = null;

  const show = (s, on) => { sim = s; kit.show(s); if (on) kit.reset(s, .03); };
  const dial = () => kit.dial('guard', WORDS.guardDial(at), GUARD.min, GUARD.max, GUARD.step, at);
  const input = el => { at = +el.value; el.previousElementSibling.textContent = WORDS.guardDial(at); };
  const run = async (kind, limit) => {
    show(lab, true);
    const out = await batch(kind, P, limit, async (done, ok) => { chip = WORDS.chipBatch(kind, done, ok); await view.wait(0); });
    chip = null; show(yard);
    return out;
  };
  const one = async () => { show(lab, true); chip = WORDS.chipEasy; await view.wait(300); r.easy = easy(P); chip = null; show(yard); };
  const two = async () => { r.mix = await run('mix', OFF); };
  const three = async () => { r.guard = last = await run('mix', at); };
  const four = async () => { r.hard = last = await run('hard', at); };
  const five = async () => {
    await ship(kit, view, yard, { begin: () => { g = guard(yard, P, r.hard.at); job = episode(yard, g.pick, { delay: LAG, push: 40 }); }, running: () => !!job });
    sim = yard;
  };

  return {
    alt: WORDS.alt,
    ready() { lab = makeLab(YARD); yard = kit.makeSim(YARD); show(yard); },
    tick() {
      kit.glow = !!job; kit.speed = job ? 3 : 1;
      if (!job) { kit.F = 0; if (Math.abs(yard.s.th) > FELL) yard.tick(0); return; }
      job.step(); kit.F = job.u;
      if (job.fell) kit.float(WORDS.floatFell);
      if (job.done) { r.yard = !!job.ok; job = null; }
    },
    chips: () => [WORDS.chipLean(deg(sim.s.th)), chip ?? (sim === lab ? WORDS.chipLab : WORDS.chipYard)],
    build({ view: v, btn }) {
      view = v;
      return {
        place: 7,
        OPEN: { ...WORDS.open, sync() { sim = yard; kit.show(yard); } },
        STEPS: [
          { title: WORDS.oneTitle, task: WORDS.oneTask,
            controls: () => btn(WORDS.oneButton, 'go', { off: r.easy != null }),
            act: one,
            done: () => r.easy != null,
            tale: () => WORDS.oneTale(r.easy),
            means: WORDS.oneMeans,
            next: WORDS.oneNext,
            sync() { r = fresh(); show(yard); } },
          { title: WORDS.twoTitle, task: WORDS.twoTask,
            controls: () => btn(WORDS.testButton, 'go', { off: r.mix != null }),
            act: two,
            done: () => r.mix != null,
            tale: () => WORDS.twoTale(r.easy, r.mix),
            means: WORDS.twoMeans,
            next: WORDS.twoNext,
            sync() { r.mix = r.guard = r.hard = r.yard = null; show(yard); } },
          { title: WORDS.threeTitle, task: WORDS.threeTask,
            live: () => `${dial()}${last ? `<p>${WORDS.threeTale(last)} ${WORDS.threeHint(last)}</p>` : ''}`, input,
            controls: () => btn(WORDS.testButton, 'go'),
            act: three,
            done: () => !!r.guard && goodGuard(r.guard),
            tale: () => WORDS.threeTale(r.guard),
            extra: () => sheetTable(WORDS.threeHead, WORDS.threeRows(r.mix, r.guard), 1),
            means: WORDS.threeMeans,
            next: WORDS.threeNext,
            sync() { r.guard = r.hard = r.yard = last = null; show(yard); } },
          { title: WORDS.fourTitle, task: WORDS.fourTask,
            live: () => `${dial()}${last ? `<p>${WORDS.fourTale(last)} ${WORDS.fourHint}</p>` : ''}`, input,
            controls: () => btn(WORDS.testButton, 'go'),
            act: four,
            done: () => !!r.hard && hardGate(r.hard),
            tale: () => WORDS.fourTale(r.hard),
            means: () => WORDS.fourMeans(r.hard),
            next: WORDS.fourNext,
            sync() { r.hard = r.yard = last = null; show(yard); } },
          { title: WORDS.fiveTitle, task: WORDS.fiveTask,
            controls: () => btn(WORDS.fiveButton, 'go', { off: r.yard != null }),
            act: async () => { await five(); mine = keepBest(ID, r.hard.ok); },
            done: () => r.yard != null,
            tale: () => WORDS.fiveTale(r.yard),
            extra: () => `${sheetTable(WORDS.fiveHead, WORDS.fiveRows(r), 4)}${mine == null ? '' : `<p>${WORDS.yourBest(mine)}</p>`}`,
            means: WORDS.fiveMeans,
            sync() { r.yard = null; show(yard); } },
        ],
        reset() { r = fresh(); at = GUARD.start; last = null; mine = null; job = null; chip = null; },
        auto: {
          1: one,
          2: two,
          3: async () => { at = WATCH[0]; await three(); },
          4: async () => { at = WATCH[1]; await four(); },
          5: async () => { await five(); mine = keepBest(ID, r.hard.ok); },
        },
      };
    },
  };
});
