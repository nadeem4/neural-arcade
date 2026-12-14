import { mount, ship, keepBest, makeLab, FELL, deg } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import runs from './runs.js';
import { YARD, LAG, episode } from '../reality-gap/sim.js';
import { WIDTHS, best, narrow, WORDS } from './sim.js';

const ID = 'domain-randomization';
const row = w => runs.find(r => r.width === w);

mount(document.querySelector('.st-root'), kit => {
  let lab, yard, sim, tried = [], from = 0, idx = 1, job = null, watching = null, shown = null, mine = null, view;

  const fresh = () => tried.slice(from);
  const seen = () => [...new Set(tried)].sort((a, b) => a - b);
  const open = i => { from = tried.length; idx = i; sim = yard; kit.show(yard); };
  const go = async w => {
    sim = lab; kit.show(lab); kit.reset(lab, .03); watching = w; await view.wait(1200); watching = null;
    const r = row(w);
    await ship(kit, view, yard, { begin: () => { job = episode(yard, r.p, { delay: LAG, push: r.push }); }, running: () => !!job });
    sim = yard; shown = r; tried.push(w); mine = keepBest(ID, r.yard);
  };
  const dial = () => kit.dial('width', WORDS.dial(WIDTHS[idx]), 0, WIDTHS.length - 1, 1, idx);
  const input = el => { idx = +el.value; el.previousElementSibling.textContent = WORDS.dial(WIDTHS[idx]); };
  const table = () => sheetTable(WORDS.tableHead, seen().map(w => WORDS.tableRow(row(w))), seen().indexOf(best(runs, tried)));

  return {
    alt: WORDS.alt,
    ready() { lab = makeLab(); yard = kit.makeSim(YARD); sim = yard; kit.show(yard); },
    tick() {
      kit.glow = !!job; kit.speed = job ? 3 : 1;
      if (!job) { kit.F = 0; if (Math.abs(yard.s.th) > FELL) yard.tick(0); return; }
      job.step(); kit.F = job.u;
      if (job.fell) kit.float(WORDS.floatFell);
      if (job.done) job = null;
    },
    chips: () => watching != null ? ['', WORDS.chipTrain(watching)] : [WORDS.chipLean(deg(sim.s.th)), WORDS.chipYard(shown)],
    build({ view: v, btn }) {
      view = v;
      return {
        place: 7,
        OPEN: { ...WORDS.open, sync() { open(1); } },
        STEPS: [
          { title: WORDS.oneTitle, task: WORDS.oneTask,
            controls: () => btn(WORDS.oneButton, 'go', { off: fresh().includes(0) }),
            act: () => go(0),
            done: () => fresh().includes(0),
            tale: () => WORDS.oneTale(runs),
            means: WORDS.oneMeans,
            next: WORDS.oneNext,
            sync() { open(0); } },
          { title: WORDS.twoTitle, task: WORDS.twoTask,
            live: dial, input,
            controls: () => btn(WORDS.train, 'go'),
            act: () => go(WIDTHS[idx]),
            done: () => best(runs, narrow(fresh())) != null,
            tale: () => WORDS.twoTale(runs, narrow(fresh())),
            means: WORDS.twoMeans,
            next: WORDS.twoNext,
            sync() { open(1); } },
          { title: WORDS.threeTitle, task: WORDS.threeTask,
            live: dial, input,
            controls: () => btn(WORDS.train, 'go'),
            act: () => go(WIDTHS[idx]),
            done: () => fresh().some(w => w >= .5),
            tale: () => WORDS.threeTale(runs, narrow(tried), Math.min(...fresh().filter(w => w >= .5))),
            extra: table,
            means: WORDS.threeMeans,
            next: WORDS.threeNext,
            sync() { open(WIDTHS.indexOf(.6)); } },
          { title: WORDS.fourTitle, done: () => true,
            tale: () => WORDS.fourTale(runs, seen()),
            extra: () => `${table()}<p>${WORDS.yourBest(mine)}</p>`,
            means: WORDS.fourMeans,
            sync() { open(idx); } },
        ],
        reset() { tried = []; from = 0; idx = 1; job = null; shown = null; },
        auto: {
          1: () => go(0),
          2: () => go(best(runs)),
          3: () => go(WIDTHS.find(w => w >= .5)),
        },
      };
    },
  };
});
