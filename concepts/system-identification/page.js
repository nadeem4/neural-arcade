import { mount, ship, keepBest, makeLab, FELL, deg } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import runs from './runs.js';
import { YARD, LAG, episode } from '../reality-gap/sim.js';
import { LIMIT, DIALS, labCurves, gapOf, key, chart, WORDS } from './sim.js';

const ID = 'system-identification';
const gapTo = (d, l) => gapOf(labCurves(d, l), runs.yard);
const [best] = Object.keys(runs.labs).map(k => k.split(',').map(Number));

mount(document.querySelector('.st-root'), kit => {
  let lab, yard, dl = 0, ld = 0, ran = false, tried = [], compared = [], from = 0, fromCmp = 0, job = null, gap = null, watching = false, mine = null, view;

  const fresh = k => tried.slice(from).includes(k);
  const passed = () => compared.filter(c => c.gap <= LIMIT);
  const match = () => passed().at(-1) ?? { dl: best[0], ld: best[1], gap: gapTo(...best) };
  const recorded = () => ({ default: runs.default, ...runs.labs[key(match().dl, match().ld)] });
  const home = () => { kit.show(yard); job = null; };
  const open = () => { from = tried.length; fromCmp = compared.length; home(); };
  const compare = async () => {
    const g = gapTo(dl, ld);
    compared.push({ dl, ld, gap: g }); gap = g;
    kit.float(WORDS.chipGap(g));
  };
  const watch = async (k, r) => {
    kit.show(lab); kit.reset(lab, .03); watching = true; await view.wait(1200); watching = false;
    await ship(kit, view, yard, { begin: () => { job = episode(yard, r.p, { delay: LAG, push: r.push }); }, running: () => !!job });
    tried.push(k);
  };
  const trainAll = async () => {
    const d = recorded();
    for (const k of ['default', 'matched', 'around']) if (!fresh(k)) await watch(k, d[k]);
    mine = keepBest(ID, d.matched.n);
  };
  const dials = () => `${kit.dial('dl', WORDS.delayDial(dl), 0, DIALS, 1, dl)}${kit.dial('ld', WORDS.loadDial(ld), 0, DIALS, 1, ld)}`;
  const input = el => {
    if (el.id === 'dl') dl = +el.value; else ld = +el.value;
    el.previousElementSibling.textContent = el.id === 'dl' ? WORDS.delayDial(dl) : WORDS.loadDial(ld);
  };

  return {
    alt: WORDS.alt,
    ready() { lab = makeLab(); yard = kit.makeSim(YARD); home(); },
    tick() {
      kit.glow = !!job; kit.speed = job ? 3 : 1;
      if (!job) { kit.F = 0; if (Math.abs(yard.s.th) > FELL) yard.tick(0); return; }
      job.step(); kit.F = job.u;
      if (job.fell) kit.float(WORDS.floatFell);
      if (job.done) job = null;
    },
    chips: () => [WORDS.chipLean(deg(yard.s.th)), watching ? WORDS.chipTrain : gap != null ? WORDS.chipGap(gap) : WORDS.chipYard],
    build({ view: v, btn }) {
      view = v;
      return {
        place: 7,
        OPEN: { ...WORDS.open, sync: home },
        STEPS: [
          { title: WORDS.oneTitle, task: WORDS.oneTask,
            controls: () => btn(WORDS.oneButton, 'go', { off: ran }),
            act: async () => { ran = true; },
            done: () => ran,
            tale: () => WORDS.oneTale(runs.yard),
            extra: () => `${chart(kit, labCurves(0, 0), runs.yard)}${sheetTable(WORDS.oneHead, WORDS.oneRow(gapTo(0, 0)), 0)}`,
            means: WORDS.oneMeans,
            next: WORDS.oneNext,
            sync: home },
          { title: WORDS.twoTitle, task: WORDS.twoTask,
            live: dials, input,
            controls: () => btn(WORDS.compare, 'go'),
            act: compare,
            done: () => compared.slice(fromCmp).some(c => c.gap <= LIMIT),
            tale: () => { const c = compared.slice(fromCmp).findLast(c => c.gap <= LIMIT); return WORDS.twoTale(c.dl, c.ld, c.gap); },
            extra: () => chart(kit, labCurves(dl, ld), runs.yard),
            means: WORDS.twoMeans,
            next: WORDS.twoNext,
            sync() { gap = null; open(); } },
          { title: WORDS.threeTitle, task: WORDS.threeTask,
            controls: () => btn(WORDS.threeButton, 'go', { off: fresh('around') }),
            act: trainAll,
            done: () => fresh('around'),
            tale: () => WORDS.threeTale(recorded()),
            extra: () => sheetTable(WORDS.threeHead, WORDS.threeRows(recorded()), 1),
            means: WORDS.threeMeans,
            next: WORDS.threeNext,
            sync() { open(); } },
          { title: WORDS.fourTitle, done: () => true,
            tale: () => WORDS.fourTale(recorded()),
            extra: () => `${sheetTable(WORDS.fourHead, WORDS.fourRows(recorded(), match().gap), 1)}${mine == null ? '' : `<p>${WORDS.yourBest(mine)}</p>`}`,
            means: WORDS.fourMeans,
            sync: home },
        ],
        reset() { tried = []; compared = []; from = fromCmp = 0; ran = false; dl = ld = 0; gap = null; job = null; },
        auto: {
          1: async () => { ran = true; },
          2: async () => { [dl, ld] = best; await compare(); },
          3: trainAll,
        },
      };
    },
  };
});
