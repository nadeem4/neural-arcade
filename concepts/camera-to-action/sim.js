import { mulberry32 } from '../../engine/rng.js';
import { count } from '../../worlds/outpost/index.js';

export const G = 8, LEVELS = [5, 20, 80, 320], TESTS = 30, SIDE = 4, YARD = [6, SIDE];
export const START = [.15, .85];
const STEP = .1, TOL = .08, EPOCHS = 150, RATE = .03, HIDDEN = 16, SEED = 5, DEMOS_FROM = 1000, TESTS_FROM = 9000, MOST = 25;

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// A workshop is a hand and a shelf in a square from 0 to 1.
export const scene = seed => { const r = mulberry32(seed * 7919 + 13); return { hand: [.1 + r() * .8, .1 + r() * .8], shelf: [.1 + r() * .8, .1 + r() * .8] }; };

// The camera: two 8 by 8 channels of brightness, one bright blob for the hand and one for the shelf.
export const pic = w => {
  const o = new Float32Array(G * G * 2);
  [w.hand, w.shelf].forEach((p, c) => {
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
      const v = Math.exp(-(((i + .5) / G - p[0]) ** 2 + ((j + .5) / G - p[1]) ** 2) / (2 * .09 ** 2));
      if (v > .05) o[c * G * G + i * G + j] = v;
    }
  });
  return o;
};
const nums = w => Float32Array.from([...w.hand, ...w.shelf]);
const LOOK = [pic, nums];

export const expert = w => { const d = dist(w.hand, w.shelf) || 1; return [(w.shelf[0] - w.hand[0]) / d, (w.shelf[1] - w.hand[1]) / d]; };

const mlp = (ni, nh, r) => ({ ni, nh, a: Float32Array.from({ length: ni * nh }, () => (r() - .5) * 2 / Math.sqrt(ni)), b: new Float32Array(nh), c: Float32Array.from({ length: nh * 2 }, () => (r() - .5) * 2 / Math.sqrt(nh)), d: new Float32Array(2), h: new Float32Array(nh), y: new Float32Array(2) });
const fwd = (m, x) => {
  for (let j = 0; j < m.nh; j++) { let s = m.b[j]; for (let i = 0; i < m.ni; i++) if (x[i]) s += x[i] * m.a[i * m.nh + j]; m.h[j] = Math.tanh(s); }
  for (let k = 0; k < 2; k++) { let s = m.d[k]; for (let j = 0; j < m.nh; j++) s += m.h[j] * m.c[j * 2 + k]; m.y[k] = s; }
  return m.y;
};
const learn = (m, x, t, lr) => {
  const y = fwd(m, x), e = [y[0] - t[0], y[1] - t[1]];
  for (let j = 0; j < m.nh; j++) {
    const g = (e[0] * m.c[j * 2] + e[1] * m.c[j * 2 + 1]) * (1 - m.h[j] ** 2);
    m.c[j * 2] -= lr * e[0] * m.h[j]; m.c[j * 2 + 1] -= lr * e[1] * m.h[j]; m.b[j] -= lr * g;
    for (let i = 0; i < m.ni; i++) if (x[i]) m.a[i * m.nh + j] -= lr * g * x[i];
  }
  m.d[0] -= lr * e[0]; m.d[1] -= lr * e[1];
};

// One try: the hand moves 0.1 a step along what `act` says until it is within 0.08 of the shelf, at most 25 steps.
export const go = (w, act) => {
  const path = [w.hand];
  let h = w.hand;
  for (let t = 0; t < MOST && dist(h, w.shelf) >= TOL; t++) {
    const a = act({ hand: h, shelf: w.shelf }), n = Math.hypot(a[0], a[1]), k = n > 1 ? 1 / n : 1;
    h = [h[0] + STEP * a[0] * k, h[1] + STEP * a[1] * k];
    path.push(h);
  }
  return { path, ok: dist(h, w.shelf) < TOL };
};

// `kind` 0 learns from the picture and 1 from the four coordinates. The network learns from `n` demonstrations of the expert, then is tested on 30 new workshops; the first test's path is kept for the page to replay.
export const train = (kind, n) => {
  const r = mulberry32(SEED), X = [], Y = [];
  for (let s = 0; s < n; s++) go(scene(DEMOS_FROM + s), x => { X.push(LOOK[kind](x)); Y.push(expert(x)); return Y.at(-1); });
  const m = mlp(kind ? 4 : G * G * 2, HIDDEN, r), idx = X.map((_, j) => j);
  for (let e = 0; e < EPOCHS; e++) {
    for (let j = idx.length - 1; j > 0; j--) { const q = Math.floor(r() * (j + 1)); [idx[j], idx[q]] = [idx[q], idx[j]]; }
    for (const j of idx) learn(m, X[j], Y[j], RATE);
  }
  let ok = 0, first;
  for (let s = 0; s < TESTS; s++) {
    const w = scene(TESTS_FROM + s), g = go(w, x => fwd(m, LOOK[kind](x)).slice());
    ok += g.ok; first ??= { w, g };
  }
  return { n, pct: Math.round(ok / TESTS * 100), shelf: first.w.shelf, path: first.g.path, ok: first.g.ok };
};

const clamp = v => Math.min(.9, Math.max(.1, v));
// Workshop numbers (x right, y down, 0 to 1) as yard metres (y up), and a tap in yard metres as a shelf.
export const metres = ([u, v]) => [u * SIDE, (1 - v) * SIDE];
export const shelfAt = ({ x, y }) => [clamp(x / SIDE), clamp(1 - y / SIDE)];

// The expert drives the hand from the start to a shelf.
export const runExpert = shelf => go({ hand: START, shelf }, expert);

const KINDS = ['Pictures', 'Coordinates'];
const pc = (runs, kind, n) => `${runs[kind][LEVELS.indexOf(n)].pct}%`;
const line = (runs, kind, n) => `${KINDS[kind]}, ${count(n, 'demonstration')}: ${pc(runs, kind, n)} of ${TESTS} new workshops.`;
const tried = (runs, kind, set) => LEVELS.filter(n => set.has(n)).map(n => line(runs, kind, n)).join(' ');
export const chart = (runs, kinds, set) => ({
  lines: kinds.map(kind => ({ gold: !!kind, label: KINDS[kind], pts: LEVELS.filter(n => set[kind].has(n)).map(n => [n, runs[kind][LEVELS.indexOf(n)].pct]) })).filter(l => l.pts.length),
  x: [0, LEVELS.at(-1)], y: [0, 100], xl: 'demonstrations', yl: 'success %',
});

export const WORDS = {
  alt: 'A workshop seen from above, with a robot carrying a crate toward a shelf, and beside it the small camera picture the robot sees',
  open: {
    story: 'Station 9: the lookout',
    title: 'From camera to action',
    start: 'Start',
    body: 'The robot can drive to a flag and hold a path, but it was always told where things are, as numbers. A real robot has a camera. Here the robot must carry a crate to a shelf, and the only thing it gets is a small picture of the workshop from above.',
    rules: [
      ['play', 'A teacher shows the job many times and the robot learns from the pictures.'],
      ['percent', 'You choose how many demonstrations it gets, and the stage tests it on 30 new workshops.'],
      ['alert', 'The shelf is somewhere new every time.'],
    ],
  },
  chipCamera: `Camera: ${G} by ${G} brightness values`,
  camera: 'Camera',
  reached: 'Reached the shelf', missed: 'Missed the shelf',
  oneTitle: 'What the robot sees',
  oneTask: 'Tap the workshop to put the shelf somewhere new. Watch the camera picture change. Then press Run the expert.',
  oneButton: 'Run the expert',
  oneLive: 'The shelf is still where it started. Tap the workshop to put it somewhere new, then run the expert again.',
  oneTale: steps => `The expert is a short program that knows exactly where the shelf is. It carried the crate in ${count(steps, 'step')}. The robot does not get that knowledge. It gets only the camera picture, which is ${G} by ${G} brightness values.`,
  oneMeans: 'The picture holds the same facts as the coordinates, but hidden inside a grid of numbers. The robot must learn to read the shelf out of it.',
  oneNext: `Press <b>Next</b>, then ${LEVELS.map(n => `<b>${n} demonstrations</b>`).join(', ')} in turn. Can the robot learn the job from the picture alone?`,
  twoTitle: 'Learn from demonstrations',
  twoTask: 'Train the robot from the picture with 5, 20, 80 and 320 demonstrations. Each time the stage tests it on 30 new workshops.',
  button: n => `${n} demonstrations`,
  twoLive: (runs, set) => tried(runs, 0, set),
  twoTale: runs => `Success from the picture on ${TESTS} new workshops: ${LEVELS.map(n => `${pc(runs, 0, n)} with ${n}`).join(', ')}.`,
  twoMeans: 'A policy can go from pixels straight to actions. With few demonstrations it fails, and success climbs as the robot sees more of them.',
  twoNext: 'Press <b>Next</b>, then <b>Train from coordinates</b>. Does the robot need fewer demonstrations when it gets numbers instead of a picture?',
  threeTitle: 'Numbers need fewer',
  threeTask: 'Train the robot again with the exact coordinates of the hand and shelf, four numbers instead of a picture, at the same four amounts of data.',
  threeButton: 'Train from coordinates',
  threeLive: (runs, set) => tried(runs, 1, set),
  threeTale: runs => `With 20 demonstrations the coordinates give ${pc(runs, 1, 20)} and the picture gives ${pc(runs, 0, 20)}. With 80, ${pc(runs, 1, 80)} against ${pc(runs, 0, 80)}.`,
  threeMeans: 'Coordinates are the gold line. The picture has to be turned into coordinates first, and the network must learn that from the same demonstrations. That is why it needs more of them.',
  threeNext: 'Press <b>Next</b> to see both side by side. What does it cost the robot to learn from a picture?',
  head: ['Demonstrations', 'From the picture', 'From coordinates'],
  rows: runs => LEVELS.map(n => [n, pc(runs, 0, n), pc(runs, 1, n)]),
  fourTitle: 'The price is data',
  fourTale: runs => `From the picture the robot reached ${pc(runs, 0, 320)} after 320 demonstrations, and ${pc(runs, 0, 5)} after 5.`,
  fourMeans: 'Pixels to actions works, and the price is data. Every demonstration is a person guiding a real robot, which is why collecting robot data is the slow part of this field.',
};
