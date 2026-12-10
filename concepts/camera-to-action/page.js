// Lesson 27 on the outpost stage, seen from above: the workshop on the left and the camera's picture of it on the right. Training is recorded; the page replays the recorded test.
import { mount } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import runs from './runs.js';
import { G, LEVELS, SIDE, YARD, START, scene, pic, runExpert, metres, shelfAt, chart, WORDS } from './sim.js';

const AHEAD = .35, FRAMES = 5;
const map = p => metres(p);
const sameAs = (a, b) => a[0] === b[0] && a[1] === b[1];

mount(document.querySelector('.st-root'), kit => {
  let shelf = scene(3).shelf, moved = false, exp = null, tried = [new Set(), new Set()], view, btn;
  let walk = null, hand = START, ok;

  const place = () => {
    const at = map(hand), ahead = walk && walk.path.length > 1 ? walk.path[Math.min(walk.path.length - 1, walk.i + 1)] : null;
    const to = ahead && !sameAs(ahead, hand) ? map(ahead) : null, h = to ? Math.atan2(to[1] - at[1], to[0] - at[0]) : (walk?.h ?? 0);
    if (walk) walk.h = h;
    kit.top(...at, h);
    kit.blocks([[at[0] + AHEAD * Math.cos(h), at[1] + AHEAD * Math.sin(h)]]);
  };
  const show = async (path, shelfNow, good) => {
    shelf = shelfNow; ok = undefined; hand = path[0]; walk = { path, i: 0, k: 0, h: 0 };
    await view.wait(40);
    while (walk.i < path.length - 1) await view.wait(40);
    walk.done = true; ok = good;
  };
  const back = () => { walk = null; hand = START; ok = undefined; place(); };
  const showRun = async (kind, n) => {
    const r = runs[kind][LEVELS.indexOf(n)];
    await show(r.path, r.shelf, r.ok);
    tried[kind].add(n);
  };
  const expertRun = async () => {
    const g = runExpert(shelf);
    await show(g.path, shelf, g.ok);
    exp = { steps: g.path.length - 1, moved };
  };

  return {
    yard: YARD,
    alt: WORDS.alt,
    ready() { place(); },
    tick() {
      if (!walk) return;
      if (++walk.k % FRAMES) return;
      walk.i = Math.min(walk.path.length - 1, walk.i + 1); hand = walk.path[walk.i]; place();
    },
    chips: () => [WORDS.chipCamera, ok === undefined ? '' : ok ? WORDS.reached : WORDS.missed],
    camera() {
      const w = { hand, shelf };
      return { side: SIDE, shelf: map(shelf), path: walk ? walk.path.slice(0, walk.i + 1).map(map) : [], ok, pic: pic(w), cells: G, label: WORDS.camera };
    },
    build({ view: v, btn: b }) {
      view = v; btn = b;
      const levels = kind => LEVELS.map(n => btn(WORDS.button(n), n, { on: tried[kind].has(n) })).join('');
      const picked = kind => tried[kind].size === LEVELS.length;
      return {
        place: 8,
        OPEN: { ...WORDS.open, sync() { tried = [new Set(), new Set()]; exp = null; back(); } },
        STEPS: [
          { flat: true, title: WORDS.oneTitle, task: WORDS.oneTask, controls: () => btn(WORDS.oneButton, 'run'),
            tap(pt) { const m = kit.metres(pt); if (m.x > SIDE || (walk && !walk.done)) return; back(); shelf = shelfAt(m); moved = true; },
            act: expertRun,
            done: () => !!exp?.moved,
            live: () => (exp ? WORDS.oneLive : ''),
            tale: () => WORDS.oneTale(exp.steps),
            means: WORDS.oneMeans,
            sync() { back(); shelf = scene(3).shelf; moved = false; exp = null; } },
          { flat: true, title: WORDS.twoTitle, task: WORDS.twoTask, controls: () => levels(0),
            act: n => showRun(0, +n),
            done: () => picked(0),
            live: () => WORDS.twoLive(runs, tried[0]),
            tale: () => WORDS.twoTale(runs),
            extra: () => kit.plot(chart(runs, [0], tried)),
            means: WORDS.twoMeans,
            sync() { back(); tried = [new Set(), new Set()]; } },
          { flat: true, title: WORDS.threeTitle, task: WORDS.threeTask, controls: () => btn(WORDS.threeButton, 'go'),
            act: async () => { for (const n of LEVELS) await showRun(1, n); },
            done: () => picked(1),
            live: () => WORDS.threeLive(runs, tried[1]),
            tale: () => WORDS.threeTale(runs),
            extra: () => kit.plot(chart(runs, [0, 1], tried)),
            means: WORDS.threeMeans,
            sync() { back(); tried[1] = new Set(); } },
          { flat: true, title: WORDS.fourTitle, done: () => true,
            tale: () => WORDS.fourTale(runs),
            extra: () => sheetTable(WORDS.head, WORDS.rows(runs), 3),
            means: WORDS.fourMeans,
            sync: back },
        ],
        reset() { tried = [new Set(), new Set()]; exp = null; moved = false; shelf = scene(3).shelf; back(); },
        auto: {
          1: async () => { shelf = scene(3).shelf; moved = true; await expertRun(); },
          2: async () => { for (const n of LEVELS) await showRun(0, n); },
          3: async () => { for (const n of LEVELS) await showRun(1, n); },
        },
      };
    },
  };
}, { physics: false });
