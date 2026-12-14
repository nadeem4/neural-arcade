import { mount, FELL } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import runs from './runs.js';
import { index, YARD_LEAN, PUSH_AT, yardTrial, isCalm, best, WORDS } from './sim.js';

mount(document.querySelector('.st-root'), kit => {
  let yard, sc = 0, rw = { up: 1, e: 0, s: 0 }, tried = [], from = 0, job = null, tr = null, view;

  const home = () => { kit.reset(yard, YARD_LEAN); job = tr = null; };
  const train = async () => {
    const rec = runs[index(rw)], setting = { ...rw };
    kit.reset(yard, YARD_LEAN); job = 'train';
    await view.wait(1200);
    kit.reset(yard, YARD_LEAN); kit.speed = 2; job = 'test'; tr = yardTrial(yard, rec.w);
    while (tr) await view.wait(50);
    kit.speed = 1; tried.push({ ...setting, ...rec });
    await view.wait(600);
  };
  const flip = a => { rw = { ...rw, [a.slice(0, -1)]: +a.slice(-1) }; };
  const fresh = () => tried.slice(from);
  const table = () => `<div class="op-scroll">${sheetTable(WORDS.head, tried.map(WORDS.row), tried.indexOf(best(tried)))}</div>`;

  return {
    alt: WORDS.alt,
    ready() { yard = kit.makeSim(); kit.show(yard); home(); },
    tick() {
      kit.glow = job === 'test';
      if (!tr) { kit.F = 0; if (Math.abs(yard.s.th) > FELL) yard.tick(0); return; }
      if (tr.k === PUSH_AT) kit.float(WORDS.floatPush);
      const r = tr.step();
      kit.F = tr.u;
      if (!r) return;
      kit.float(Math.abs(yard.s.th) > FELL ? WORDS.floatFell : WORDS.floatUp);
      job = tr = null;
    },
    chips: () => job === 'train' ? [WORDS.chipTrain, ''] : job === 'test' ? [WORDS.chipTest(tr.k), ''] : [WORDS.chipRuns(tried.length), WORDS.chipPays(rw)],
    build({ view: v, btn }) {
      view = v;
      const sw = ([name, off, on], key, value) => kit.seg(name, btn(off, `${key}0`, { on: !value }) + btn(on, `${key}1`, { on: !!value }));
      const press = async a => { if (a === 'go') await train(); else flip(a); };
      const open = n => { sc = n; from = tried.length; home(); };
      return {
        place: 6,
        OPEN: { ...WORDS.open, sync() { sc = 0; home(); } },
        STEPS: [
          { title: WORDS.oneTitle, task: WORDS.oneTask,
            controls: () => btn(WORDS.train, 'go'),
            act: train,
            done: () => fresh().length > 0,
            tale: () => WORDS.oneTale(fresh().at(-1)),
            extra: table,
            means: WORDS.oneMeans,
            next: WORDS.oneNext,
            sync() { open(1); rw = { up: 1, e: 0, s: 0 }; } },
          { title: WORDS.twoTitle, task: WORDS.twoTask,
            controls: () => sw(WORDS.swEnergy, 'e', rw.e) + sw(WORDS.swSmooth, 's', rw.s) + btn(WORDS.train, 'go'),
            act: press,
            done: () => fresh().some(isCalm),
            tale: () => WORDS.twoTale(fresh().findLast(isCalm), tried.findLast(r => r.up && !r.e && !r.s)),
            extra: table,
            means: WORDS.twoMeans,
            next: WORDS.twoNext,
            sync() { open(2); rw = { up: 1, e: 0, s: 0 }; } },
          { title: WORDS.threeTitle, task: WORDS.threeTask,
            controls: () => sw(WORDS.swUp, 'up', rw.up) + sw(WORDS.swEnergy, 'e', rw.e) + sw(WORDS.swSmooth, 's', rw.s) + btn(WORDS.train, 'go'),
            act: press,
            done: () => fresh().some(r => !r.up),
            tale: () => WORDS.threeTale(fresh().findLast(r => !r.up)),
            extra: table,
            means: () => WORDS.threeMeans(fresh().findLast(r => !r.up)),
            next: WORDS.threeNext,
            sync() { open(3); rw = { ...rw, up: 0 }; } },
          { title: WORDS.fourTitle, done: () => true,
            extra: table,
            means: WORDS.fourMeans,
            sync() { open(4); } },
        ],
        reset() { tried = []; rw = { up: 1, e: 0, s: 0 }; },
        auto: {
          1: train,
          2: () => { rw = { up: 1, e: 1, s: 1 }; return train(); },
          3: () => { rw = { up: 0, e: 1, s: 1 }; return train(); },
        },
      };
    },
  };
});
