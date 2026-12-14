import { mount, ship, keepBest, makeLab, FELL, deg } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import runs from './runs.js';
import { YARD, episode, pushOf } from '../reality-gap/sim.js';
import { KINDS, TICK, WIGGLES, GATE, DEMO, DELAYS, studentPick, chart, WORDS } from './sim.js';

const ID = 'teacher-student';
const student = w => runs.students.find(s => s.wiggle === w);

mount(document.querySelector('.st-root'), kit => {
  let lab, yard, sim, view, job = null, chip = null;
  let taught = false, told = false, trained = [], from = 0, idx = 3, tested = null, mine = null;

  const passed = () => trained.slice(from).filter(s => s.acc >= GATE).at(-1);
  const latest = () => passed() ?? student(.6);
  const show = (s, on) => { sim = s; kit.show(s); if (on) kit.reset(s, .03); };
  const labPause = async text => { chip = text; show(lab, true); await view.wait(1200); chip = null; };
  const ride = async (p, o) => {
    await ship(kit, view, yard, { begin: () => { job = episode(yard, p, o); }, running: () => !!job });
    sim = yard;
  };
  const dial = () => kit.dial('wiggle', WORDS.wiggleDial(WIGGLES[idx]), 0, WIGGLES.length - 1, 1, idx);
  const input = el => { idx = +el.value; el.previousElementSibling.textContent = WORDS.wiggleDial(WIGGLES[idx]); };
  const test = i => ({ delay: TICK * DELAYS[i], push: pushOf(i), seed: 50 + i });
  const demo = s => ({ ...DEMO, wiggle: s.wiggle });
  const compare = async () => { const i = runs.blind.test; await ride(runs.teachers[0], test(i)); await ride(runs.teachers[DELAYS[i]], test(i)); told = true; };
  const watch = async () => { const s = latest(); await ride(studentPick(s.w, runs.teachers), demo(s)); tested = s; mine = keepBest(ID, s.yard); };
  const teach = async () => { for (let i = 1; i <= KINDS; i++) await labPause(WORDS.chipTeacher(i)); taught = true; show(yard); };

  return {
    alt: WORDS.alt,
    ready() { lab = makeLab(YARD); yard = kit.makeSim(YARD); show(yard); },
    tick() {
      kit.glow = !!job; kit.speed = job ? 3 : 1;
      if (!job) { kit.F = 0; if (Math.abs(yard.s.th) > FELL) yard.tick(0); return; }
      job.step(); kit.F = job.u;
      if (job.fell) kit.float(WORDS.floatFell);
      if (job.done) job = null;
    },
    chips: () => chip ? ['', chip] : [WORDS.chipLean(deg(sim.s.th)), WORDS.chipYard],
    build({ view: v, btn }) {
      view = v;
      const open = () => { from = trained.length; sim = yard; kit.show(yard); };
      return {
        place: 7,
        OPEN: { ...WORDS.open, sync() { open(); } },
        STEPS: [
          { title: WORDS.oneTitle, task: WORDS.oneTask,
            controls: () => btn(WORDS.oneButton, 'go', { off: taught }),
            act: teach,
            done: () => taught,
            tale: () => WORDS.oneTale(runs.teachers),
            means: WORDS.oneMeans,
            next: WORDS.oneNext,
            sync() { taught = false; show(yard); } },
          { title: WORDS.twoTitle, task: WORDS.twoTask,
            controls: () => btn(WORDS.twoButton, 'go', { off: told }),
            act: compare,
            done: () => told,
            tale: () => WORDS.twoTale(runs),
            means: WORDS.twoMeans,
            next: WORDS.twoNext,
            sync() { told = false; show(yard); } },
          { title: WORDS.threeTitle, task: WORDS.threeTask,
            live: () => `${dial()}${trained.length > from ? `<p>${WORDS.threeTale(trained.at(-1))}</p>` : ''}`, input,
            controls: () => btn(WORDS.train, 'go'),
            act: async () => { await labPause(WORDS.chipStudent); trained.push(student(WIGGLES[idx])); show(yard); },
            done: () => !!passed(),
            tale: () => WORDS.threeTale(trained.at(-1)),
            means: WORDS.threeMeans,
            next: WORDS.threeNext,
            sync() { open(); } },
          { title: WORDS.fourTitle, task: WORDS.fourTask,
            controls: () => btn(WORDS.fourButton, 'go', { off: !!tested }),
            act: watch,
            done: () => !!tested,
            tale: () => WORDS.fourTale(tested, student(0)),
            extra: () => tested ? chart(kit, tested.guesses, student(0).guesses) : '',
            means: WORDS.fourMeans,
            next: WORDS.fourNext,
            sync() { tested = null; show(yard); } },
          { title: WORDS.fiveTitle, done: () => true,
            tale: () => WORDS.fiveTale(runs, tested ?? latest()),
            extra: () => `${sheetTable(WORDS.fiveHead, WORDS.fiveRows(runs, tested ?? latest()), 3)}${mine == null ? '' : `<p>${WORDS.yourBest(mine)}</p>`}`,
            means: WORDS.fiveMeans,
            sync() { show(yard); } },
        ],
        reset() { taught = told = false; trained = []; from = 0; idx = 3; tested = null; job = null; chip = null; },
        auto: {
          1: teach,
          2: compare,
          3: async () => { idx = 3; await labPause(WORDS.chipStudent); trained.push(student(.6)); },
          4: watch,
        },
      };
    },
  };
});
