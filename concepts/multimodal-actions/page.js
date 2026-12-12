// Lesson 14 on the outpost stage, seen from above: two right ways round a post, a copy that averages them, and a copy that chooses one and keeps to it.
import { mount } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { SIDE, YARD, POST, START, GOAL, HIT, NEED_PASS, NEED_HITS, MAX_PASS, KEEP_NEED, KEEP_MIN, KEEP_MAX, KEEP_DEFAULT, demo, trainTwo, averageTry, twoPolicy, trials, isGood, keepRow, WORDS } from './sim.js';

const metres = ([x, y]) => [x * SIDE, y * SIDE];
const GOAL_LINE = [metres([GOAL, .08]), metres([GOAL, .92])];

mount(document.querySelector('.st-root'), kit => {
  let passes = { left: [], right: [] }, two = null, avg = null, fresh = null, keeps = [], hold = KEEP_DEFAULT;
  let shown = null, fr = 0, th = 0, training = false, view, btn;

  const place = () => {
    const path = shown?.rs[0].path, p = path ? path[Math.min(fr, path.length - 1)] : START, q = path?.[Math.max(0, Math.min(fr, path.length - 1) - 1)];
    if (q && (p[0] !== q[0] || p[1] !== q[1])) th = Math.atan2(p[1] - q[1], p[0] - q[0]);
    kit.top(...metres(p), th);
  };
  const clear = () => { shown = null; fr = 0; th = 0; place(); };
  const learn = async make => { training = true; await view.wait(30); const r = make(); training = false; return r; };
  const show = async t => {
    shown = t; fr = 0; kit.speed = 3;
    while (fr < t.len) await view.wait(30);
    await view.wait(500);
    kit.speed = 1;
  };
  const both = () => passes.left.length >= NEED_PASS && passes.right.length >= NEED_PASS;
  const runKeep = async () => {
    const t = { keep: hold, ...trials(twoPolicy(two, hold)) };
    keeps.push(t);
    await show(t);
  };

  return {
    yard: YARD,
    alt: WORDS.alt,
    ready() { place(); kit.blocks([metres(POST)]); },
    tick() {
      if (!shown || fr >= shown.len) return;
      fr++; place();
    },
    chips: () => [WORDS.chipPasses(passes.left.length, passes.right.length), training ? WORDS.chipTraining : shown && fr >= shown.len ? WORDS.chipHits(shown) : ''],
    trails() {
      return {
        lines: [
          { pts: GOAL_LINE, kind: 'goal' },
          ...[...passes.left, ...passes.right].map(d => ({ pts: d.path.map(metres), kind: 'demo' })),
          ...(shown ? shown.rs.map(r => ({ pts: r.path.slice(0, fr + 1).map(metres), kind: r.hit ? 'bad' : 'ok' })) : []),
        ],
        dots: [],
        shelf: metres(POST), reach: HIT * SIDE, label: WORDS.post,
      };
    },
    build({ view: v, btn: b }) {
      view = v; btn = b;
      const best = () => keeps.find(isGood);
      return {
        place: 4,
        OPEN: { ...WORDS.open, sync() { passes = { left: [], right: [] }; two = avg = fresh = null; keeps = []; hold = KEEP_DEFAULT; clear(); } },
        STEPS: [
          { flat: true, title: WORDS.avgTitle, task: () => WORDS.avgTask(passes, !!avg),
            controls: () => btn(WORDS.left, 'L', { off: passes.left.length >= MAX_PASS }) + btn(WORDS.right, 'R', { off: passes.right.length >= MAX_PASS }) + btn(WORDS.runBtn, 'go', { off: !passes.left.length && !passes.right.length }),
            async act(a) {
              if (a === 'L') passes.left.push(demo(1, passes.left.length));
              else if (a === 'R') passes.right.push(demo(-1, passes.right.length));
              else { avg = await learn(() => averageTry(passes)); await show(avg); return; }
              clear();
            },
            done: () => !!avg && both() && avg.hits >= NEED_HITS,
            tale: () => WORDS.avgTale(avg),
            means: WORDS.avgMeans,
            next: WORDS.avgNext,
            sync() { avg = fresh = null; two = null; keeps = []; clear(); } },
          { flat: true, title: WORDS.freshTitle, task: WORDS.freshTask,
            controls: () => btn(WORDS.runBtn, 'go', { off: !both() }),
            async act() { two = await learn(() => trainTwo(passes)); fresh = trials(twoPolicy(two, 1)); await show(fresh); },
            done: () => !!fresh,
            tale: () => WORDS.freshTale(fresh),
            means: WORDS.freshMeans,
            next: WORDS.freshNext,
            sync() { fresh = null; keeps = []; clear(); } },
          { flat: true, title: WORDS.keepTitle, task: () => WORDS.keepTask(best() ? null : keeps.at(-1)),
            live: () => kit.dial('keep', WORDS.keepLabel(hold), KEEP_MIN, KEEP_MAX, 1, hold),
            input(el) { hold = +el.value; el.previousElementSibling.textContent = WORDS.keepLabel(hold); },
            controls: () => btn(WORDS.keepBtn, 'go'),
            act: runKeep,
            done: () => !!best(),
            tale: () => WORDS.keepTale(best()),
            extra: () => { const by = keeps.toSorted((a, b) => a.keep - b.keep); return sheetTable(WORDS.keepHead, by.map(keepRow), by.indexOf(best())); },
            means: WORDS.keepMeans,
            next: WORDS.keepNext,
            sync() { keeps = []; hold = KEEP_DEFAULT; clear(); } },
          { flat: true, title: WORDS.endTitle, done: () => true,
            tale: WORDS.endTale,
            extra: () => sheetTable(WORDS.keepHead, WORDS.endRows(avg, fresh, best()), 2),
            means: WORDS.endMeans,
            sync() { clear(); } },
        ],
        reset() { passes = { left: [], right: [] }; two = avg = fresh = null; keeps = []; hold = KEEP_DEFAULT; clear(); },
        auto: {
          1: async () => {
            while (passes.left.length < NEED_PASS + 1) passes.left.push(demo(1, passes.left.length));
            while (passes.right.length < NEED_PASS + 1) passes.right.push(demo(-1, passes.right.length));
            clear(); avg = await learn(() => averageTry(passes)); await show(avg);
          },
          2: async () => { two = await learn(() => trainTwo(passes)); fresh = trials(twoPolicy(two, 1)); await show(fresh); },
          3: async () => { hold = KEEP_NEED; await runKeep(); },
        },
      };
    },
  };
}, { physics: false });
