import { mulberry32 } from '../../engine/rng.js';
import { makeNet, fit, act } from '../../engine/clone.js';
import { count } from '../../worlds/outpost/index.js';

export const SIDE = 4, YARD = [SIDE, SIDE];
export const HALF = .1, GOAL = .9, FIXES = 3;
const LINE = .5, N = 20, TAKE = .04, DEMOS = 5;
export const CLEAN_SEED = 100, FIX_SEEDS = [201, 202, 203], HIGH = 80;
const LOW = 18, FAIL = 10;
const AMP = .12, VMAX = .012, STEPS = 140, SHOWN = 90;
const HIDDEN = 12, LR = .03, NET_SEED = 5, SHUFFLE_SEED = 3, ROUNDS = 300, DEMO_SEED = 300;

const cm = d => Math.round(d * 100 * SIDE);
const clamp = v => Math.max(-1, Math.min(1, v));

// The corridor winds as a sine round the middle of the board; the demonstrated line runs down its middle.
export const centre = x => LINE + AMP * Math.sin(2 * Math.PI * (x - .08) / .82);
const slope = x => AMP * 2 * Math.PI / .82 * Math.cos(2 * Math.PI * (x - .08) / .82);
export const START = [.08, centre(.08)];
export const off = p => p[1] - centre(p[0]);
export const seen = p => [(p[0] - .5) * 3, off(p) * 3];

export const teacher = p => {
  const vx = Math.min(1, Math.max(.3, (GOAL + .02 - p[0]) / .1));
  return [vx, clamp(slope(p[0]) * vx - 8 * off(p))];
};
export const copy = net => p => act(net, seen(p)).map(clamp);

// One run from the corridor's start: `pol` drives, the teacher from step `from` on (its moves are recorded), and a steady sideways push of `push` times a seeded drift with a little noise.
export const play = (pol, seed, push, from = Infinity, jitter = .01) => {
  const r = mulberry32(seed), drift = (.002 + r() * .002) * (r() < .5 ? -1 : 1);
  let p = [START[0], START[1] + (r() - .5) * jitter], crash = -1, ok = false;
  const path = [p], rec = [];
  for (let i = 0; i < STEPS && crash < 0 && !ok; i++) {
    const a = i >= from ? teacher(p) : pol(p);
    if (i >= from) rec.push({ input: seen(p), target: a });
    p = [p[0] + a[0] * VMAX, p[1] + a[1] * VMAX + push * (drift + (r() - .5) * .0006)];
    path.push(p);
    if (Math.abs(off(p)) > HALF) crash = i; else if (p[0] >= GOAL) ok = true;
  }
  return { path, rec, crash, ok, worst: Math.max(...path.map(q => Math.abs(off(q)))) };
};

export const strayStep = run => run.path.findIndex(p => Math.abs(off(p)) > TAKE);

const demo = k => play(teacher, DEMO_SEED + k, 0, 0, .004).rec;
export const clean = () => Array.from({ length: DEMOS }, (_, k) => demo(k)).flat();

export const train = pairs => {
  const net = makeNet([2, HIDDEN, 2], NET_SEED);
  fit(net, pairs, ROUNDS, { seed: SHUFFLE_SEED, lr: LR });
  return net;
};

export const trials = (pol, push) => {
  const rs = Array.from({ length: N }, (_, i) => play(pol, i + 1, push));
  const mean = f => rs.reduce((s, r) => s + f(r), 0) / N;
  return { rs, ok: rs.filter(r => r.ok).length, worst: cm(mean(r => r.worst)), curve: Array.from({ length: SHOWN }, (_, i) => [i, cm(mean(r => Math.abs(off(r.path[Math.min(i, r.path.length - 1)]))))]) };
};

export const plotOf = t => ({ lines: [{ pts: t.curve, gold: true }], x: [0, t.curve.length], y: [0, cm(HALF)], xl: 'steps', yl: 'cm from the line' });
export const pushRow = t => [`${t.w} percent`, `${t.ok} of ${N}`, `${t.worst} cm`];
export const lowTry = t => t.w === 0 && t.ok >= LOW;
export const highTry = t => t.w >= HIGH && t.ok <= FAIL;
const policyRow = (name, t) => [name, `${t.ok} of ${N}`, `${t.worst} cm`];

export const WORDS = {
  alt: 'A workshop floor seen from above: a winding corridor with a dashed line down its middle, the robot hand, a gold line at the end, and the paths the hand takes',
  chipFar: v => `${cm(v)} cm from the line`,
  chipFixes: n => count(n, 'correction'),
  chipTrain: 'Training',
  chipTake: 'Press the board or Enter to take over',
  open: {
    story: 'Station 5: the workshop',
    title: 'Why the copy drifts',
    start: 'Start',
    body: 'A copy trained on a few clean demonstrations can look perfect, until a small push moves it a little off the line. This lesson shows what happens next, and how to fix it.',
    rules: [
      ['play', 'The hand must follow a line to the shelf, without touching the walls.'],
      ['alert', 'A small sideways push moves the hand off the line, as a slipping wheel would.'],
      ['loop', 'You take over when it goes wrong, and the copy learns from that.'],
    ],
  },
  cleanTitle: 'A copy of clean demonstrations',
  cleanTask: `Record ${count(DEMOS, 'demonstration')} by the teacher, which follow the line closely. Then press Train and run, which trains the copy and sends it down the corridor with a small sideways push.`,
  recordBtn: `Record ${DEMOS} demonstrations`,
  runBtn: 'Train and run',
  cleanTale: run => `Under the push, the copy ${run.crash >= 0 ? `drifted off and hit the wall after ${count(run.crash + 1, 'step')}` : `reached the shelf but strayed ${count(cm(run.worst), 'centimetre')} from the line`}. It was never shown what to do this far from the line, so it did nothing useful about it.`,
  cleanMeans: 'Every demonstration was clean, so the copy never saw a state off the line. It has no idea how to get back.',
  cleanNext: `Press <b>Next</b>, set the <b>Sideways push</b> dial, then press <b>Run ${N} trials</b>. What happens to the copy as the push grows?`,
  growTitle: 'The error grows',
  pushLabel: w => `Sideways push: ${w} percent`,
  trialsBtn: `Run ${N} trials`,
  growTask: tries => {
    const need = [!tries.some(lowTry) && 'a push of 0 percent', !tries.some(highTry) && `a push of ${HIGH} percent or more`].filter(Boolean);
    return `Set the sideways push to 0 percent and run ${N} trials, which are ${N} seeded runs. Then set it to ${HIGH} percent or more and run ${N} more.${tries.length && need.length ? ` Still to run: ${need.join(' and ')}.` : ''}`;
  },
  growTale: t => `With the push at ${t.w} percent, ${t.ok} of the ${N} copies reached the shelf, and the average largest distance from the line was ${count(t.worst, 'centimetre')}.`,
  growHead: ['Push', 'Reached the shelf', 'Largest distance'],
  growMeans: 'A small push puts the copy a little off the line. The copy has never been there, so its next move is a little wrong, and the push keeps adding to the distance.',
  growNext: 'Press <b>Next</b>, then <b>Start run</b>. How can you give the copy examples from the places it really drifts to?',
  takeTitle: 'Take over',
  startBtn: 'Start run',
  takeTask: missed => `Press the Start run button. When the copy begins to leave the line, press anywhere on the board, or press Enter. The teacher then drives it back, and the robot records the teacher's moves from those states. Do this ${FIXES} times.${missed ? ' You let the last run end without taking over, so it recorded nothing. Start another run and take over sooner.' : ''}`,
  missedFloat: 'You did not take over',
  takeTale: (fixes, examples) => `You made ${count(fixes, 'correction')}, which gave ${examples} new examples. They are all from places the copy really reached, which no clean demonstration covered.`,
  takeMeans: 'The new examples show the right move from the off-line states the copy gets into by itself.',
  takeNext: `Press <b>Next</b>, then <b>Retrain and run ${N} trials</b>. Do a few corrections help the copy stay on the line?`,
  fixTitle: 'Retrain and measure',
  fixTask: `Train a new copy on the ${count(DEMOS, 'clean demonstration')} and your ${count(FIXES, 'correction')}. Both copies are tested on the same ${N} runs with the full push.`,
  fixBtn: `Retrain and run ${N} trials`,
  fixTale: (before, after) => `Under the full push, the clean copy reached the shelf ${count(before.ok, 'time')} out of ${N}. After retraining with your corrections it reached the shelf ${count(after.ok, 'time')} out of ${N}.`,
  fixMeans: "Only a few corrections made the difference, because they came from the states the copy really visits. Collecting the teacher's answers in the learner's own states, again and again, is a method often called DAgger.",
  fixNext: 'Press <b>Next</b> to compare the three policies. What went wrong with the copy of clean demonstrations?',
  wrongTitle: 'What went wrong',
  wrongTale: 'One small mistake puts the copy where no demonstration ever was, and the next mistake is bigger.',
  wrongHead: ['Policy', 'Reached the shelf', 'Largest distance'],
  wrongRows: (before, after, teach) => [policyRow('Copy of clean demonstrations', before), policyRow('Copy with your corrections', after), policyRow('The teacher itself', teach)],
  wrongMeans: "The fix is demonstrations from the places the learner really reaches, not only from the places the teacher goes.",
};
