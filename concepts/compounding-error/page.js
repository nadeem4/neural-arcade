// Lesson 13 on the outpost stage, seen from above: a copy drifts off the line under a push, the learner takes over, and the copy learns from the teacher's moves.
import { mount } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { SIDE, YARD, HALF, GOAL, FIXES, HIGH, START, FIX_SEEDS, CLEAN_SEED, centre, off, copy, teacher, play, strayStep, clean, train, trials, plotOf, pushRow, highTry, lowTry, WORDS } from './sim.js';

const metres = ([x, y]) => [x * SIDE, y * SIDE];
const PACE = { one: .4, take: .15 };
const XS = Array.from({ length: 24 }, (_, i) => .04 + i * (GOAL - .02) / 23);
const edge = d => XS.map(x => metres([x, centre(x) + d]));
const CORRIDOR = [
  { pts: edge(-HALF), kind: 'wall' }, { pts: edge(HALF), kind: 'wall' }, { pts: edge(0), kind: 'mid' },
  { pts: [metres([GOAL, centre(GOAL) - HALF]), metres([GOAL, centre(GOAL) + HALF])], kind: 'goal' },
];

mount(document.querySelector('.st-root'), kit => {
  let demos = [], fixes = [], net0 = null, out = {}, tries = [], wind = HIGH, cur = null, fr = 0, th = 0, sc = 0;
  let running = false, took = false, auto = false, missed = false, training = false, seed = 0, view, btn;
  const catching = () => running && !took;
  const moving = () => fr < cur.path.length - 1;

  const place = () => {
    const p = cur ? cur.path[fr] : START, q = cur?.path[Math.max(0, fr - 1)];
    if (q && (p[0] !== q[0] || p[1] !== q[1])) th = Math.atan2(p[1] - q[1], p[0] - q[0]);
    kit.top(...metres(p), th);
  };
  const clear = n => { sc = n; out = {}; cur = null; fr = 0; th = 0; took = running = missed = false; place(); };
  const takeOver = () => {
    if (!catching() || !moving()) return;
    took = true; cur = play(copy(net0), seed, 1, fr);
  };
  const runOne = async (pol, s, push, speed) => {
    cur = play(pol, s, push); fr = 0; kit.speed = speed;
    while (moving()) await view.wait(30);
    await view.wait(500);
    kit.speed = 1;
  };
  const learn = async data => { training = true; await view.wait(30); const n = train(data); training = false; return n; };
  const trial = async () => {
    await view.wait(200);
    const t = trials(copy(net0), wind / 100);
    out.trial = t; tries.push({ w: wind, ...t });
    await view.wait(600);
  };

  const wire = cv => {
    cv.addEventListener('pointerdown', takeOver);
    const doc = cv.ownerDocument, root = cv.closest('.st-root');
    doc.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.repeat || !catching() || e.target.closest?.('input, textarea, select') || (!root.contains(e.target) && e.target !== doc.body)) return;
      e.preventDefault(); takeOver();
    });
  };

  return {
    yard: YARD,
    alt: WORDS.alt,
    ready() { place(); kit.blocks([metres([GOAL + .06, centre(GOAL)])]); wire(kit.cv); },
    tick() {
      kit.cv.style.touchAction = catching() ? 'none' : '';
      if (!cur || !moving()) return;
      fr++; place();
      if (auto && catching()) { const k = strayStep(cur); if (k >= 0 && fr >= k) takeOver(); }
    },
    chips: () => [cur && !catching() ? WORDS.chipFar(Math.abs(off(cur.path[fr]))) : '', training ? WORDS.chipTrain : catching() ? WORDS.chipTake : sc >= 3 ? WORDS.chipFixes(fixes.length) : ''],
    trails() {
      const bad = cur && cur.crash >= 0 && !moving();
      return {
        lines: [
          ...CORRIDOR,
          ...(out.trial ? out.trial.rs.map(r => ({ pts: r.path.map(metres), kind: r.ok ? 'ok' : 'bad' })) : []),
          ...(cur && !out.trial ? [{ pts: cur.path.slice(0, fr + 1).map(metres), kind: bad ? 'bad' : 'now' }] : []),
        ],
        dots: [],
      };
    },
    build({ view: v, btn: b }) {
      view = v; btn = b;
      return {
        place: 4,
        OPEN: { ...WORDS.open, sync() { clear(0); } },
        STEPS: [
          { flat: true, title: WORDS.cleanTitle, task: WORDS.cleanTask,
            controls: () => btn(WORDS.recordBtn, 'rec', { off: demos.length > 0 }) + btn(WORDS.runBtn, 'go', { off: !demos.length }),
            async act(a) {
              if (a === 'rec') { demos = clean(); return; }
              net0 = await learn(demos);
              await runOne(copy(net0), CLEAN_SEED, 1, PACE.one);
              out.run = cur;
            },
            done: () => !!out.run,
            tale: () => WORDS.cleanTale(out.run),
            means: WORDS.cleanMeans,
            next: WORDS.cleanNext,
            sync: () => clear(1) },
          { flat: true, title: WORDS.growTitle, task: () => WORDS.growTask(tries),
            live: () => kit.dial('push', WORDS.pushLabel(wind), 0, 100, 20, wind),
            input(el) { wind = +el.value; el.previousElementSibling.textContent = WORDS.pushLabel(wind); },
            controls: () => btn(WORDS.trialsBtn, 'go'),
            act: trial,
            done: () => tries.some(lowTry) && tries.some(highTry),
            tale: () => WORDS.growTale(tries.at(-1)),
            extra: () => kit.plot(plotOf(tries.at(-1))) + sheetTable(WORDS.growHead, tries.map(pushRow), tries.findIndex(highTry)),
            means: WORDS.growMeans,
            next: WORDS.growNext,
            sync() { clear(2); tries = []; wind = HIGH; } },
          { flat: true, title: WORDS.takeTitle, task: () => WORDS.takeTask(missed),
            controls: () => btn(WORDS.startBtn, 'go', { off: fixes.length >= FIXES }),
            async act() {
              took = missed = false; running = true; seed = FIX_SEEDS[fixes.length];
              await runOne(copy(net0), seed, 1, PACE.take);
              running = false;
              if (took) fixes.push(cur.rec); else { missed = true; kit.float(WORDS.missedFloat); }
            },
            done: () => fixes.length >= FIXES,
            tale: () => WORDS.takeTale(fixes.length, fixes.flat().length),
            means: WORDS.takeMeans,
            next: WORDS.takeNext,
            sync() { clear(3); fixes = []; } },
          { flat: true, title: WORDS.fixTitle, task: WORDS.fixTask,
            controls: () => btn(WORDS.fixBtn, 'go'),
            async act() {
              const net = await learn([...demos, ...fixes.flat()]);
              out.before = trials(copy(net0), 1); out.after = trials(copy(net), 1); out.teacher = trials(teacher, 1);
              out.trial = out.after;
              await view.wait(600);
            },
            done: () => !!out.after,
            tale: () => WORDS.fixTale(out.before, out.after),
            means: WORDS.fixMeans,
            next: WORDS.fixNext,
            sync: () => clear(4) },
          { flat: true, title: WORDS.wrongTitle, done: () => true,
            tale: WORDS.wrongTale,
            extra: () => sheetTable(WORDS.wrongHead, WORDS.wrongRows(out.before, out.after, out.teacher), 1),
            means: WORDS.wrongMeans,
            sync() { const keep = { before: out.before, after: out.after, teacher: out.teacher }; clear(5); out = keep; } },
        ],
        reset() { demos = []; fixes = []; tries = []; wind = HIGH; net0 = null; clear(0); },
        auto: {
          2: async () => { wind = tries.length ? HIGH : 0; await trial(); },
          3: async () => {
            auto = true; took = missed = false; running = true; seed = FIX_SEEDS[fixes.length];
            await runOne(copy(net0), seed, 1, PACE.take);
            auto = running = false;
            if (took) fixes.push(cur.rec);
          },
        },
      };
    },
  };
}, { physics: false });
