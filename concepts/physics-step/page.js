// Lesson 15 on the outpost stage, in the lab: one step of the lab's rule worked out by hand, the lab and the yard falling side by side, and the largest time step that still balances.
import { mount, makeLab } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { LEAN_FALL, LEAN_RUN, SECONDS, MS_MIN, MS_MAX, MS_STEP, MS_DEFAULT, BOUND, newBench, handRow, simulate, trial, stepRows, closingRows, WORDS } from './sim.js';

const table = (head, body, win) => `<div class="op-scroll">${sheetTable(head, body, win)}</div>`;

mount(document.querySelector('.st-root'), kit => {
  let bench, lab, yard, run = null, replay = null, rows = [], out = {}, sc = 0, ms = MS_DEFAULT, view;

  const next = () => {
    const r = rows.at(-1);
    if (!r || r.shown === 4) rows.push({ ...handRow(bench), shown: 0 });
    rows.at(-1).shown++;
  };
  const ran = n => out.runs?.findLast(r => r.ms === n);
  const fall = async (sim, key) => {
    kit.show(sim); kit.reset(sim, LEAN_FALL); run = { sim, key, tr: trial(sim) };
    while (run) await view.wait(50);
    await view.wait(600);
  };
  const tryStep = async () => {
    const plan = simulate(ms);
    lab.reset(LEAN_RUN, 0); replay = { plan, k: 0 };
    while (replay) await view.wait(50);
    await view.wait(600);
  };
  const stop = () => { run = replay = null; };

  return {
    alt: WORDS.alt,
    ready() { bench = newBench(); lab = makeLab(); yard = kit.makeSim(); kit.show(bench); },
    tick() {
      kit.speed = sc === 3 ? 3 : 1; kit.glow = !!replay;
      if (run) {
        const t = run.tr.step();
        if (t != null) { out[run.key] = t; run = null; }
      }
      if (replay) {
        const { plan } = replay, t = ++replay.k / 100, i = Math.min(plan.pts.length - 1, plan.pts.findLastIndex(p => p.t <= t));
        Object.assign(lab.s, plan.pts[i].s);
        if (i === plan.pts.length - 1 && t >= (plan.fell ?? SECONDS)) {
          (out.runs ??= []).push(plan); replay = null;
          if (plan.fell) kit.float(WORDS.floatFell);
        }
      }
    },
    chips: () => [WORDS.chipLean(kit.sim.s.th), sc === 1 ? WORDS.chipRow(rows.length) : sc === 3 ? WORDS.chipStep(ms) : ''],
    build({ view: v, btn }) {
      view = v;
      const handTable = () => table(WORDS.handHead, stepRows(rows));
      return {
        place: 5,
        OPEN: { ...WORDS.open, sync() { sc = 0; stop(); bench = newBench(); kit.show(bench); } },
        STEPS: [
          { title: WORDS.handTitle, task: WORDS.handTask,
            live: handTable, controls: () => btn(WORDS.nextStage, 'next') + btn(WORDS.wholeStep, 'whole'),
            act(a) { next(); while (a === 'whole' && rows.at(-1).shown < 4) next(); },
            done: () => rows.filter(r => r.shown === 4).length >= 3,
            tale: WORDS.handTale, extra: handTable, means: WORDS.handMeans, next: WORDS.handNext,
            sync() { sc = 1; stop(); bench = newBench(); rows = []; kit.show(bench); } },
          { title: WORDS.runTitle, task: WORDS.runTask,
            controls: () => btn(WORDS.runLab, 'lab', { off: out.lab != null }) + btn(WORDS.runYard, 'yard', { off: out.yard != null }),
            act: a => fall(a === 'lab' ? lab : yard, a), done: () => out.lab != null && out.yard != null,
            tale: () => WORDS.runTale(out.lab, out.yard), means: WORDS.runMeans, next: WORDS.runNext,
            sync() { sc = 2; stop(); kit.show(lab); kit.reset(lab, LEAN_FALL); } },
          { title: WORDS.sizeTitle, task: () => WORDS.sizeTask(out.runs?.at(-1)),
            live: () => kit.dial('ms', WORDS.sizeLabel(ms), MS_MIN, MS_MAX, MS_STEP, ms),
            input(el) { ms = +el.value; el.previousElementSibling.textContent = WORDS.sizeLabel(ms); },
            controls: () => btn(WORDS.sizeBtn, 'go'), act: tryStep,
            done: () => !!ran(BOUND) && !!ran(BOUND + MS_STEP),
            tale: () => WORDS.sizeTale(ran(BOUND), ran(BOUND + MS_STEP)),
            extra: () => kit.plot({ lines: [ran(BOUND + MS_STEP), ran(BOUND)].map((r, i) => ({ gold: i, label: `${r.ms} ms`, pts: r.pts.map(p => [p.t, p.s.th]) })), x: [0, SECONDS], y: [-1, 1], xl: WORDS.plotX, yl: WORDS.plotY }),
            means: WORDS.sizeMeans,
            next: WORDS.sizeNext,
            sync() { sc = 3; stop(); kit.show(lab); kit.reset(lab, LEAN_RUN); } },
          { title: WORDS.endTitle, done: () => true,
            tale: WORDS.endTale, extra: () => table(WORDS.endHead, closingRows(), 4), means: WORDS.endMeans,
            sync() { sc = 4; stop(); kit.show(bench); } },
        ],
        reset() { out = {}; rows = []; ms = MS_DEFAULT; },
        auto: {
          1: () => { for (let i = 0; i < 4; i++) next(); },
          2: () => (out.lab != null ? fall(yard, 'yard') : fall(lab, 'lab')),
          3: () => { ms = ran(BOUND) ? BOUND + MS_STEP : BOUND; return tryStep(); },
        },
      };
    },
  };
});
