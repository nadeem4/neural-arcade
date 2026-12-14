import { mount } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import runs from './runs.js';
import { POLICIES, NAMES, yardDemo, table, WORDS } from './sim.js';

mount(document.querySelector('.st-root'), kit => {
  let yard, sc = 0, mode = 'four', tried = [], from = 0, job = null, demo = null, view;

  const home = () => { kit.reset(yard, 0); job = demo = null; };
  const fresh = where => new Set(tried.slice(from).filter(t => t.where === where).map(t => t.id));
  const next = where => POLICIES.find(id => !fresh(where).has(id));
  const add = (id, where) => tried.push({ id, where });
  const train = async () => {
    job = 'train'; await view.wait(1200);
    job = 'test'; await view.wait(500);
    job = null; add(mode, 'lab');
  };
  const run = async () => {
    kit.reset(yard, 0); kit.speed = 2; job = 'demo'; demo = yardDemo(yard, mode, runs[mode].w);
    while (demo) await view.wait(50);
    kit.speed = 1; add(mode, 'yard'); job = null;
    await view.wait(600);
  };
  const table_ = () => {
    const t = table(tried, runs);
    return `<div class="op-scroll">${sheetTable(t.head, t.rows, t.win)}</div>`;
  };
  const open = n => { sc = n; from = tried.length; mode = 'four'; home(); };

  return {
    alt: WORDS.alt,
    ready() { yard = kit.makeSim(); kit.show(yard); home(); },
    tick() {
      kit.glow = job === 'demo';
      if (!demo) { kit.F = 0; return; }
      const done = demo.step();
      kit.F = demo.u;
      if (done) demo = null;
    },
    chips: () => job === 'train' ? [WORDS.chipTrain, ''] : job === 'test' ? [WORDS.chipTest, ''] : job === 'demo' ? [WORDS.chipDemo(yard.s.x), ''] : ['', sc === 1 || sc === 2 ? WORDS.chipPolicy(mode) : ''],
    build({ view: v, btn }) {
      view = v;
      const choose = () => kit.seg(WORDS.seeLabel, POLICIES.map(id => btn(NAMES[id], id, { on: mode === id })).join(''));
      const press = go => async a => { if (a === 'go') await go(); else mode = a; };
      return {
        place: 6,
        OPEN: { ...WORDS.open, sync() { sc = 0; home(); } },
        STEPS: [
          { title: WORDS.oneTitle, task: WORDS.oneTask,
            controls: () => `<div class="op-wide">${choose()}</div>` + btn(WORDS.train, 'go'),
            act: press(train),
            done: () => fresh('lab').size === POLICIES.length,
            tale: () => WORDS.oneTale(runs),
            extra: table_,
            means: WORDS.oneMeans,
            next: WORDS.oneNext,
            sync() { open(1); } },
          { title: WORDS.twoTitle, task: WORDS.twoTask,
            controls: () => `<div class="op-wide">${choose()}</div>` + btn(WORDS.run, 'go'),
            act: press(run),
            done: () => fresh('yard').size === POLICIES.length,
            tale: () => WORDS.twoTale(runs),
            extra: table_,
            means: WORDS.twoMeans,
            next: WORDS.twoNext,
            sync() { open(2); } },
          { title: WORDS.threeTitle, done: () => true,
            extra: table_,
            means: WORDS.threeMeans,
            sync() { open(3); } },
        ],
        reset() { tried = []; mode = 'four'; },
        auto: {
          1: () => { mode = next('lab'); return train(); },
          2: () => { mode = next('yard'); return run(); },
        },
      };
    },
  };
});
