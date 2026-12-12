import { makeLab, count } from '../../worlds/outpost/index.js';
import { mulberry32 } from '../../engine/rng.js';
import { N, YARD, trial, pushOf, fit } from '../reality-gap/sim.js';

// The hidden delay is one of four kinds: 0, 2, 4 or 6 ticks (0, 20, 40 or 60 ms).
export const KINDS = 4, TICK = 2, GATE = .85, WIGGLES = [0, .2, .4, .6, .8, 1];
const LAGS = 8, WINDOW = 20, AVG = 5, PRACTICE = 200, EXAM = 60, BEGIN = [100, 6, 0, 0];
// The student listens every 8 ticks from tick 30 and settles on a reading before the push at tick 150.
const HEAR = Array.from({ length: 15 }, (_, i) => 30 + 8 * i);

// What the student feels: how well each of the last 8 commands agrees with how the lean changed over the last 20 ticks.
export const feat = (tr, k) => {
  const f = [];
  for (let j = 0; j < LAGS; j++) {
    let c = 0, a = 0, b = 0;
    for (let i = 0; i < WINDOW; i++) {
      const t = k - WINDOW + i, dw = tr.th[t] - tr.th[t - 1], uv = tr.u[t - j] ?? 0;
      c += dw * uv; a += dw * dw; b += uv * uv;
    }
    f.push(c / Math.sqrt(a * b + 1e-9));
  }
  return f;
};

// Least squares with a small penalty on the weights; the last weight is the offset.
export const ridge = (X, Y, lam = 1e-2) => {
  const n = X[0].length + 1, A = Array.from({ length: n }, () => new Array(n).fill(0)), b = new Array(n).fill(0);
  X.forEach((x, i) => {
    const z = [...x, 1];
    for (let a = 0; a < n; a++) { b[a] += z[a] * Y[i]; for (let c = 0; c < n; c++) A[a][c] += z[a] * z[c]; }
  });
  for (let a = 0; a < n - 1; a++) A[a][a] += lam * X.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let q = i + 1; q < n; q++) if (Math.abs(A[q][i]) > Math.abs(A[p][i])) p = q;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let q = i + 1; q < n; q++) { const f = A[q][i] / A[i][i]; for (let c = i; c < n; c++) A[q][c] -= f * A[i][c]; b[q] -= f * b[i]; }
  }
  const w = new Array(n);
  for (let i = n - 1; i >= 0; i--) { let t = b[i]; for (let c = i + 1; c < n; c++) t -= A[i][c] * w[c]; w[i] = t / A[i][i]; }
  return w;
};

const guess = (w, f) => [...f, 1].reduce((a, v, i) => a + v * w[i], 0);
export const clampD = v => Math.max(0, Math.min(KINDS - 1, Math.round(v / TICK)));

// The lab already has the yard's weight and friction; only the delay differs from test to test.
const lab = makeLab(YARD);
// One set of settings for each delay, trained in the lab from a gentle start.
export const teach = d => fit(() => ({ sim: lab, delay: TICK * d }), BEGIN);

// A student's reading of the delay in ticks: each time it listens it guesses, and it goes by the average of its last 5 guesses.
const listener = w => {
  const g = [];
  return (tr, k) => { g.push(guess(w, feat(tr, k))); const last = g.slice(-AVG); return last.reduce((a, v) => a + v, 0) / last.length; };
};

// The student's setting for each tick: the teacher's for the delay it reads, kept once it has stopped listening. `heard` collects [tick, reading].
export const studentPick = (w, teachers, heard) => {
  const read = listener(w);
  let est = 0;
  return (k, tr) => {
    if (HEAR.includes(k)) { est = read(tr, k); heard?.push([k, est]); }
    return teachers[clampD(est)];
  };
};

const practice = (n, seed, teachers, wiggle) => {
  const r = mulberry32(seed), runs = [];
  for (let i = 0; i < n; i++) {
    const d = Math.floor(r() * KINDS), push = (r() < .5 ? -1 : 1) * (20 + 40 * r());
    runs.push({ d, tr: trial(lab, teachers[d], { delay: TICK * d, push, wiggle, seed: seed * 1000 + i }).tr });
  }
  return runs;
};

// Fit the guess on practice runs, then count the share of fresh practice runs in which the reading ends on the right delay.
export const learn = (teachers, wiggle) => {
  const X = [], Y = [];
  for (const { d, tr } of practice(PRACTICE, 1, teachers, wiggle)) for (const k of HEAR) { X.push(feat(tr, k)); Y.push(TICK * d); }
  const w = ridge(X, Y);
  const right = practice(EXAM, 7, teachers, wiggle).filter(({ d, tr }) => {
    const read = listener(w);
    return clampD(HEAR.map(k => read(tr, k)).at(-1)) === d;
  });
  return { w, acc: right.length / EXAM };
};

const r7 = mulberry32(7);
export const DELAYS = Array.from({ length: N }, () => Math.floor(r7() * KINDS));

// One robot in the yard's N tests, each with a hidden delay. `pick(d)` is the setting for a test whose delay is kind d. `lean` is the mean lean in degrees after
// the push over the tests it stayed up in; `test` is the first test it fell in, else 0.
export const yardTests = (yard, pick, wiggle = 0) => {
  let n = 0, lean = 0, test = null;
  DELAYS.forEach((d, i) => {
    const e = trial(yard, pick(d), { delay: TICK * d, push: pushOf(i), wiggle, seed: 50 + i });
    if (e.ok) { n++; lean += e.lean; } else test ??= i;
  });
  return { n, lean: n ? lean / n : 0, test: test ?? 0 };
};

// The test the student is watched in live: a 40 ms delay.
export const DEMO = { delay: 2 * TICK, push: 40, seed: 9 };

// How many of the 20 tests a student's final guesses (in ticks) name the right delay.
export const named = guesses => guesses.filter((g, i) => clampD(g) === DELAYS[i]).length;

const pct = v => `${Math.round(v * 100)} percent`;
const of20 = n => `${n} of ${N}`;
const lean = v => `${v.toFixed(2)} degrees`;
const times = (a, b) => `${Math.round(a / b)} times`;

// The chart: for the 20 yard tests in order of true delay, the true delay in gold and what two students finally guessed, in ms.
const byDelay = DELAYS.map((d, i) => i).sort((a, b) => DELAYS[a] - DELAYS[b] || a - b);
export const chartLines = (best, none) => [
  { pts: byDelay.map((t, i) => [i + 1, DELAYS[t] * TICK * 10]), gold: true },
  { pts: byDelay.map((t, i) => [i + 1, Math.max(0, best[t] * 10)]), label: 'Student' },
  { pts: byDelay.map((t, i) => [i + 1, Math.max(0, none[t] * 10)]), label: 'No wiggle', below: true },
];
export const chart = (kit, best, none) => kit.plot({ lines: chartLines(best, none), x: [1, N], y: [0, 70], xl: 'Test, by delay', yl: 'Delay in ms' });

export const WORDS = {
  alt: 'The robot balancing on a marked strip at the proving ground',
  open: {
    story: 'Station 8: the proving ground',
    title: 'A teacher and a student',
    start: 'Start',
    body: 'Last time you matched the lab to the yard by measuring, so the lab has the yard\'s weight and friction. One number is still hidden: the motor answers late, by an amount nobody tells the robot. A teacher robot is told. A student robot has to work it out from what it feels.',
    rules: [
      ['flag', 'The teacher knows the hidden delay and picks the right settings.'],
      ['loop', 'The student sees only its last 20 lean readings.'],
      ['play', 'You choose how much the student wiggles its motor to find out.'],
    ],
  },
  chipLean: v => `Lean ${count(v, 'degree')}`,
  chipYard: 'The yard',
  chipTeacher: i => `Training teacher ${i} of ${KINDS}`,
  chipStudent: `Student learning: ${PRACTICE} practice runs`,
  floatFell: 'The robot fell.',
  oneTitle: 'Train four teachers',
  oneTask: 'The motor delay in the yard can be 0, 20, 40 or 60 ms. Train one set of controller settings for each delay, in the lab.',
  oneButton: 'Train the teachers',
  oneTale: p => `Four sets of settings are ready. Their lean settings are ${p.map(q => Math.round(q[0])).join(', ')}. The later the motor, the gentler the settings.`,
  oneMeans: 'Each set was trained for one delay. A teacher that knows the delay can pick the right set.',
  oneNext: 'Press <b>Next</b>, then <b>Test in the yard</b>. What happens to a robot that is not told the motor delay?',
  twoTitle: 'A robot that is not told',
  twoTask: `Test two robots in the yard, in ${N} tests where the delay is hidden and different from test to test. One always uses the settings for no delay. The other is a teacher that is told the delay.`,
  twoButton: 'Test in the yard',
  twoTale: runs => `The robot that was not told the delay stayed up in ${of20(runs.blind.n)} tests and did not stay up in ${N - runs.blind.n}. The teacher stayed up in ${of20(runs.teacher.n)}.`,
  twoMeans: 'The settings for no delay are too forceful for a motor that answers late. A teacher that knows the delay picks settings that suit it. In the real world nobody hands the robot that number.',
  twoNext: 'Press <b>Next</b>, move the <b>Wiggle</b> dial, then press <b>Train the student</b>. Can a student learn to guess the delay from what it feels?',
  threeTitle: 'Teach the student to guess',
  threeTask: `The student guesses the delay from its last 20 lean readings. To learn that, it wiggles its motor a little and watches how the lean answers. Move the Wiggle dial to pick how much to wiggle, then press Train the student. The student must name the right delay in at least ${pct(GATE)} of its practice tests.`,
  wiggleDial: w => `Wiggle: ${w.toFixed(1)} newton metres`,
  train: 'Train the student',
  threeTale: s => `With a wiggle of ${s.wiggle.toFixed(1)}, the student named the right delay in ${pct(s.acc)} of its lab practice tests.`,
  threeMeans: 'The student found the delay by fitting a line to what it felt. The more it wiggles, the more it has to feel, and a student that does not wiggle names the delay right far less often. Try a wiggle of 0 and see.',
  threeNext: 'Press <b>Next</b>, then <b>Test the student</b>. Does a student that guesses the delay stay up in the yard?',
  fourTitle: 'The student in the yard',
  fourTask: `Now test the student in the same ${N} yard tests. It is not told the delay. The chart will show, for each test in order of true delay, what the student finally guessed, beside a student that never wiggled.`,
  fourButton: 'Test the student',
  fourTale: (s, none) => `The student stayed up in ${of20(s.yard)} yard tests with an average lean of ${lean(s.lean)} after the push, and named the delay right in ${named(s.guesses)} of the ${N} tests. The student that never wiggled named it right in ${named(none.guesses)}.`,
  fourMeans: 'The gold line is the true delay. The closer a line follows it, the better the guess. The student that never wiggled only ever guesses the two middle delays.',
  fourNext: 'Press <b>Next</b> to see every robot in one table. How does the student compare with the teacher?',
  fiveTitle: 'Teacher and student',
  fiveTale: (runs, s) => `The teacher stayed up in ${of20(runs.teacher.n)} with an average lean of ${lean(runs.teacher.lean)}. A robot that always used the gentlest setting stayed up in ${of20(runs.gentle.n)} but leaned ${times(runs.gentle.lean, runs.teacher.lean)} as much. The student leaned ${lean(s.lean)}. The student that never wiggled leaned ${times(runs.students[0].lean, s.lean)} as much. The robot that was not told did not stay up in ${N - runs.blind.n} tests.`,
  fiveHead: ['Robot', 'Stayed up', 'Average lean after the push'],
  fiveRows: (runs, s) => [['Not told the delay', runs.blind], ['Always the gentlest setting', runs.gentle], ['Student that never wiggled', { n: runs.students[0].yard, lean: runs.students[0].lean }], ['Student, guessing the delay', { n: s.yard, lean: s.lean }], ['Teacher, told the delay', runs.teacher]].map(([name, r]) => [name, of20(r.n), lean(r.lean)]),
  fiveMeans: 'A teacher with secret knowledge trains a student that sees only what a real robot would see. The student leaned about as little as the teacher without being told the delay, and a student that never wiggled leaned much more. Staying up does not show this: the gentlest setting also stayed up in every test, at twice the lean.',
  yourBest: n => `Your best: ${of20(n)} in the yard.`,
};
