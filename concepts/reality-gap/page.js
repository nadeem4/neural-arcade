import { mount, ship, makeLab, FELL, deg } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import runs from './runs.js';
import { YARD, LAG, NAMES, episode, setting, WORDS } from './sim.js';

// The lab has no floor, so a robot that falls is held lying at this lean.
const HELD = 1.5;

mount(document.querySelector('.st-root'), kit => {
  let lab, yard, sim, sc = 0, tried = [], from = 0, job = null, watching = null, view;

  const fresh = key => tried.slice(from).includes(key);
  const home = (s = lab) => { sim = s; kit.show(s); kit.reset(s, .03); job = null; };
  const watch = async (key, s, delay) => {
    sim = s;
    await ship(kit, view, s, { begin: () => { job = episode(s, runs.p, { delay, push: runs[key].push }); }, running: () => !!job });
    tried.push(key);
  };
  const train = async () => {
    kit.show(lab); watching = 'train'; await view.wait(1200); watching = null;
    await watch('lab', lab, 0);
  };
  const test = async n => { const { make, delay } = setting(n); await watch(n, make(), delay); };
  const open = n => { sc = n; from = tried.length; home(n === 2 ? yard : lab); };

  return {
    alt: WORDS.alt,
    ready() { lab = makeLab(); yard = kit.makeSim(YARD); home(); },
    tick() {
      kit.glow = !!job; kit.speed = job ? 3 : 1;
      if (!job) {
        kit.F = 0;
        if (Math.abs(sim.s.th) > FELL) { if (sim === yard) sim.tick(0); else Object.assign(sim.s, { th: Math.sign(sim.s.th) * HELD, w: 0, v: 0 }); }
        return;
      }
      job.step(); kit.F = job.u;
      if (job.fell) kit.float(WORDS.floatFell);
      if (job.done) job = null;
    },
    chips: () => watching ? ['', WORDS.chipTrain] : [WORDS.chipLean(deg(sim.s.th)), sim === yard ? WORDS.chipYard : WORDS.chipLab],
    build({ view: v, btn }) {
      view = v;
      return {
        place: 7,
        OPEN: { ...WORDS.open, sync() { sc = 0; home(); } },
        STEPS: [
          { title: WORDS.oneTitle, task: WORDS.oneTask,
            controls: () => btn(WORDS.train, 'go', { off: fresh('lab') }),
            act: train,
            done: () => fresh('lab'),
            tale: () => WORDS.oneTale(runs),
            means: WORDS.oneMeans,
            next: WORDS.oneNext,
            sync() { open(1); } },
          { title: WORDS.twoTitle, task: WORDS.twoTask,
            controls: () => btn(WORDS.ship, 'go', { off: fresh('yard') }),
            act: () => watch('yard', yard, LAG),
            done: () => fresh('yard'),
            tale: () => WORDS.twoTale(runs),
            means: WORDS.twoMeans,
            next: WORDS.twoNext,
            sync() { open(2); } },
          { title: WORDS.threeTitle, task: WORDS.threeTask,
            controls: () => NAMES.map(n => btn(WORDS.testButton(n), n, { off: fresh(n) })).join(''),
            act: test,
            done: () => NAMES.every(fresh),
            tale: () => WORDS.threeTale(runs),
            extra: () => sheetTable(WORDS.threeHead, WORDS.threeRows(runs), WORDS.threeRow(runs)),
            means: WORDS.threeMeans,
            next: WORDS.threeNext,
            sync() { open(3); } },
          { title: WORDS.fourTitle, done: () => true,
            tale: () => WORDS.fourTale(runs),
            extra: () => sheetTable(WORDS.fourHead, WORDS.fourRows(runs), 1),
            means: WORDS.fourMeans,
            sync() { open(4); } },
        ],
        reset() { tried = []; from = 0; },
        auto: {
          1: train,
          2: () => watch('yard', yard, LAG),
          3: () => test(NAMES.find(n => !fresh(n))),
        },
      };
    },
  };
});
