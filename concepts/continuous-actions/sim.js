import { makeLab, clamp, FELL, DT, sec, count, deg } from '../../worlds/outpost/index.js';
import { mulberry32, randn } from '../../engine/rng.js';

export const START = { mu: 4, sd: 2 };
export const LEAN = .15, SHARP = .2, DEMO_LEAN = .05;
const NEAR = .4, SECONDS = 5, PUSH = 40;
const ROUNDS = 5, TRIES = 10, KEPT = 3, FORCES = 20, TOP = 5, TESTS = 8;
const SEED = 16, TICKS = SECONDS / DT, DEMO_PUSH_AT = 150;

const f = (v, d = 2) => v.toFixed(d);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const std = (xs, m) => Math.sqrt(mean(xs.map(x => (x - m) ** 2)));

const feat = s => [10 * s.th, 2 * s.w, s.x, 1.5 * s.v];
export const act = (W, s, extra = []) => {
  const F = [...feat(s), ...extra];
  return clamp(W.reduce((a, w, i) => a + w * F[i], 0));
};

// One try for a single force: lean at LEAN, push for 0.3 s, then score how upright and still the robot is.
const hold = u => {
  const lab = makeLab(), q = lab.s;
  lab.reset(LEAN);
  for (let i = 0; i < 30; i++) lab.tick(u);
  return -(Math.abs(q.th) + .3 * Math.abs(q.w));
};

// One try for a whole policy: a small random lean, a push from either side, then up to 5 seconds of the policy. Returns the ticks it stayed upright.
export const roll = (W, seed) => {
  const r = mulberry32(seed), lab = makeLab(), q = lab.s;
  lab.reset((r() - .5) * .2);
  const at = 100 + Math.floor(r() * 100), newtons = (r() < .5 ? -1 : 1) * (30 + 20 * r());
  let u = 0, n = 0;
  for (; n < TICKS; n++) {
    if (n === at) lab.push(1, newtons);
    if (n % 2 === 0) u = act(W, q);
    lab.tick(u);
    if (Math.abs(q.th) > FELL || Math.abs(q.x) > 3) break;
  }
  return n;
};
const tests = W => Array.from({ length: TESTS }, (_, i) => roll(W, 9000 + i + 1));
const held = ticks => ticks.reduce((a, b) => a + b) / (TESTS * TICKS / SECONDS);

// One step of the picture's try: the policy chooses every second tick and takes a PUSH newton shove at 1.5 seconds. k counts ticks from 0.
export const demoTick = (lab, W, k, u) => {
  if (k % 2 === 0) u = act(W, lab.s);
  if (k === DEMO_PUSH_AT) lab.push(1, PUSH);
  lab.tick(u);
  return u;
};

// Scene 1: a round of FORCES tries around the preferred force; the best TOP move it and set the spread.
export const round1 = (prev, n) => {
  const r = mulberry32(100 + n), pts = [];
  for (let i = 0; i < FORCES; i++) { const x = prev.mu + prev.sd * randn(r); pts.push([x, hold(x)]); }
  const top = [...pts].sort((a, b) => b[1] - a[1]).slice(0, TOP).map(p => p[0]), mu = mean(top);
  return { pts: pts.sort((a, b) => a[0] - b[0]), mu, sd: Math.max(.05, std(top, mu)) };
};
const near = round => round.pts.filter(p => p[1] > -NEAR).length;

// Scene 2: four weights, ROUNDS rounds of TRIES guesses around the mean; keep the best KEPT and move the mean 0.6 of the way to theirs.
export const trainSpread = sigma => {
  const r = mulberry32(SEED), curve = [[0, held(tests([0, 0, 0, 0]))]];
  let m = [0, 0, 0, 0], g = sigma;
  for (let it = 0; it < ROUNDS; it++) {
    const P = Array.from({ length: TRIES }, () => { const w = m.map(v => v + g * randn(r)); return { w, R: roll(w, 1000 + it) + roll(w, 5000 + it) }; });
    const best = P.sort((a, b) => b.R - a.R).slice(0, KEPT), em = m.map((_, j) => mean(best.map(p => p.w[j])));
    m = m.map((v, j) => v + .6 * (em[j] - v));
    g = Math.max(.1, std(best.flatMap(p => p.w.map((v, j) => v - em[j])), 0));
    curve.push([(it + 1) * TRIES, held(tests(m))]);
  }
  const t = tests(m);
  return { sigma, w: m, curve, held: held(t), ok: t.every(v => v === TICKS) };
};

const failed = r => `spread ${r.sigma} held ${sec(r.held)} seconds`;

export const WORDS = {
  alt: 'The robot leaning on a marked strip on the training floor',
  open: {
    story: 'Station 7: the training floor',
    title: 'A force, not a button',
    start: 'Start',
    body: 'In the grid world the explorer chose one of four buttons. A motor takes any force between two limits. The robot has to choose a number, and it learns by trying many numbers and keeping the ones that worked.',
    rules: [
      ['play', 'The policy says a preferred force and a spread around it.'],
      ['loop', 'Each try picks a force near the preferred one, and the best tries pull the preferred force toward them.'],
      ['flag', 'Then the whole policy learns this for every lean and speed.'],
    ],
  },
  chipForce: mu => `Preferred force ${f(mu)}`,
  chipSpread: sd => `Spread ${f(sd)}`,
  chipRuns: n => count(n, 'run'),
  chipStart: s => `Starting spread ${s}`,
  oneTitle: 'One number',
  oneTask: `The robot leans ${deg(LEAN)} degrees and may push its wheels with one steady force for 0.3 seconds. Press Try ${FORCES} forces to push with ${FORCES} forces near the preferred one. The best ${TOP} move the preferred force and shrink the spread. Repeat until the spread is under ${f(SHARP, 1)}.`,
  oneButton: `Try ${FORCES} forces`,
  oneTale: rounds => `After ${count(rounds.length, 'round')} the preferred force is ${f(rounds.at(-1).mu)} newton metres and the spread has narrowed from ${f(START.sd)} to ${f(rounds.at(-1).sd)}. The first round had ${near(rounds[0])} of ${FORCES} forces within ${NEAR} of perfect. The last had ${near(rounds.at(-1))}.`,
  oneMeans: 'A policy that gives one number is a bell of possible forces. It picks near the middle and sometimes further out. The tries that scored well pull the middle toward them, and the bell gets narrower as the policy becomes sure.',
  plotForce: 'force', plotScore: 'score', plotRound: n => `Round ${n}`,
  oneNext: 'Press <b>Next</b>, set the <b>Starting spread</b> dial, then press <b>Train</b>. Can the robot learn a force for every lean and speed, and not just one lean?',
  allTitle: 'Every lean and speed',
  allTask: `Now the policy is four weights that turn the lean, the lean speed, the position and the speed into a force. Choose the starting spread of the guesses for each weight, then press Train. It gets ${ROUNDS} rounds of ${TRIES} tries. Find a spread that learns to balance ${SECONDS} seconds and take a push.`,
  allLabel: s => `Starting spread: ${s} newton metres on each weight`,
  allButton: 'Train',
  allTale: runs => {
    const r = runs.findLast(x => x.ok), bad = runs.filter(x => !x.ok);
    return `With a starting spread of ${r.sigma} the policy balanced for ${sec(r.held)} seconds of the ${SECONDS} on average over ${TESTS} tests, and every test took a push and stayed up.${bad.length ? ` The other ${count(bad.length, 'run')} did not: ${bad.map(failed).join(', ')}.` : ''}`;
  },
  allMeans: `Too small a spread and the guesses barely differ, so ${ROUNDS * TRIES} tries are not enough to find weights that balance. A wider spread finds them. A very wide spread wastes tries on wild policies that fall at once.`,
  allNext: 'Press <b>Next</b> to see both steps in one table. How did the preferred force and the spread change?',
  plotTries: 'tries', plotSeconds: 'seconds upright', plotRun: s => `Spread ${s}`,
  fell: 'The robot fell.',
  endTitle: 'What it learned',
  endHead: ['Step', 'Start', 'Result'],
  endRows: (rounds, runs) => [
    ...(rounds.length ? [['One number', `preferred force ${f(START.mu)}, spread ${f(START.sd)}`, `preferred force ${f(rounds.at(-1).mu)}, spread ${f(rounds.at(-1).sd)} after ${count(rounds.length, 'round')}`]] : []),
    ...runs.map(r => ['Whole policy', `spread ${r.sigma}`, `${sec(r.held)} seconds upright of ${SECONDS}, ${r.ok ? 'passed' : 'failed'} the push test`]),
  ],
  endMeans: 'Try, score, and shift toward what scored well. The policy keeps a preferred force and a spread, and both change as it learns. This is how a robot learns a number instead of a button.',
};
