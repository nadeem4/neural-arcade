import { makeLab, makeSim, FELL, DT, sec, count } from '../../worlds/outpost/index.js';
import { mulberry32, randn } from '../../engine/rng.js';
import { act } from '../continuous-actions/sim.js';

const SECONDS = 5, STAND = 4.5, CALM = 12;
export const YARD_LEAN = .05, PUSH_AT = 200;
const ROUNDS = 25, TRIES = 16, KEPT = 4, SEED = 2, TICKS = SECONDS / DT, HZ = 1 / DT;
// The mockup's policy tripled its weighted sum and started each weight 10 apart; lesson 18's act does not triple, so the same start is 30.
const SPREAD = 30;
const ENERGY = .5, JERK = .5, MAX_TORQUE = 8, MAX_JERK = 16, PUSH = 40, MOVING = .02;

export const index = rw => rw.up * 4 + rw.e * 2 + rw.s;
export const SETTINGS = Array.from({ length: 8 }, (_, i) => ({ up: i >> 2, e: (i >> 1) & 1, s: i & 1 }));

// One lab try, paid per control step: `up` for standing, less the energy and jerk charges that are on. A lean, a push and the first fall end it.
const score = (W, seed, rw) => {
  const r = mulberry32(seed), lab = makeLab(), q = lab.s;
  lab.reset((r() - .5) * .2);
  const at = 100 + Math.floor(r() * 100), newtons = (r() < .5 ? -1 : 1) * (30 + 20 * r());
  let u = 0, before = 0, total = 0;
  for (let n = 0; n < TICKS; n++) {
    if (n === at) lab.push(1, newtons);
    if (n % 2 === 0) {
      before = u; u = act(W, q);
      total += rw.up - rw.e * ENERGY * Math.abs(u) / MAX_TORQUE - rw.s * JERK * Math.abs(u - before) / MAX_JERK;
    }
    lab.tick(u);
    if (Math.abs(q.th) > FELL || Math.abs(q.x) > 3) break;
  }
  return total;
};

// ROUNDS rounds of TRIES guesses around the mean, scored on two tries each; keep the best KEPT and move the mean 0.6 of the way to theirs.
export const train = rw => {
  const r = mulberry32(SEED);
  let m = [0, 0, 0, 0], g = SPREAD;
  for (let round = 0; round < ROUNDS; round++) {
    const P = Array.from({ length: TRIES }, () => { const w = m.map(v => v + g * randn(r)); return { w, R: score(w, 1000 + round, rw) + score(w, 5000 + round, rw) }; });
    const best = P.sort((a, b) => b.R - a.R).slice(0, KEPT).map(p => p.w), em = m.map((_, j) => best.reduce((a, w) => a + w[j], 0) / KEPT);
    m = m.map((v, j) => v + .6 * (em[j] - v));
    g = Math.max(.1, Math.sqrt(best.flatMap(w => w.map((v, j) => (v - em[j]) ** 2)).reduce((a, b) => a + b) / (4 * KEPT)));
  }
  return m;
};

// The yard's try, one tick a step: lean 0.05, a 40 newton push at 2 seconds, the policy choosing every second tick. step() returns the result when the try ends.
export const yardTrial = (sim, W) => {
  const { s } = sim;
  let u = 0, k = 0, torque = 0, rev = 0, side = 0;
  return {
    get u() { return u; },
    get k() { return k; },
    step() {
      if (k % 2 === 0) u = act(W, s);
      if (k === PUSH_AT) sim.push(1, PUSH);
      sim.tick(u); k++; torque += Math.abs(u);
      const dir = Math.abs(s.v) > MOVING ? Math.sign(s.v) : 0;
      if (dir && dir !== side) { if (side) rev++; side = dir; }
      if (Math.abs(s.th) > FELL || k >= TICKS) return { sec: k / HZ, avg: torque / k, rev };
    },
  };
};

export const yardRun = (mj, W) => {
  const sim = makeSim(mj);
  sim.reset(YARD_LEAN);
  const t = yardTrial(sim, W);
  let r;
  while (!(r = t.step()));
  return r;
};

const name = r => `${r.up ? 'Upright' : 'No upright payment'}${r.e ? ', energy' : ''}${r.s ? ', smooth motion' : ''}`;
const charged = r => [r.e && 'energy', r.s && 'jerks'].filter(Boolean).join(' and ');
const lines = r => `${sec(r.sec)} seconds upright of ${SECONDS}, an average torque of ${r.avg.toFixed(2)} newton metres and ${count(r.rev, 'change')} of wheel direction`;
export const isCalm = r => r.up && (r.e || r.s) && r.sec >= STAND && r.rev <= CALM;
export const best = runs => runs.filter(r => r.up && r.sec >= STAND).sort((a, b) => a.rev - b.rev || a.avg - b.avg)[0];

export const WORDS = {
  alt: 'The robot on a marked strip on the training floor, running a policy it trained',
  open: {
    story: 'Station 7: the training floor',
    title: 'What you pay for is what you get',
    start: 'Start',
    body: 'The robot arrives with a policy that can balance. In the grid world the reward was a chest. A body needs a reward made of small terms, and each term sets a price on something. You switch terms on, and Train shows the policy that 25 rounds of training in the lab learn for each setting. Then you watch what that policy really does in the yard.',
    rules: [
      ['play', 'Train shows the policy that the lab learns from the reward you chose.'],
      ['flag', `The yard then runs it for ${SECONDS} seconds with a push at ${PUSH_AT * DT} seconds.`],
      ['percent', 'The stage counts seconds upright, torque used and wheel direction changes.'],
    ],
  },
  chipTrain: `Training: ${ROUNDS} rounds of ${TRIES} tries`,
  chipTest: k => `Test: ${sec(k * DT)} of ${SECONDS} seconds`,
  chipRuns: n => `${count(n, 'run')} so far`,
  chipPays: rw => `Pays ${rw.up ? 'upright' : 'nothing'}, charges ${charged(rw) || 'nothing'}`,
  floatPush: 'The robot was pushed.', floatFell: 'The robot fell.', floatUp: 'The robot stayed up.',
  train: 'Train',
  swEnergy: ['Energy used', 'Free', 'Charged'], swSmooth: ['Smooth motion', 'Ignored', 'Rewarded'], swUp: ['Upright', 'Not paid', 'Paid'],
  head: ['Reward', 'Seconds upright', 'Average torque', 'Direction changes'],
  row: r => [name(r), sec(r.sec), r.avg.toFixed(2), r.rev],
  oneTitle: 'Pay for standing up',
  oneTask: 'The only term on is upright: the policy earns a point for every moment the robot is up. Press Train and watch what it learns.',
  oneTale: r => `The policy stays up, but with ${lines(r)}.`,
  oneMeans: 'The robot was paid for being upright and nothing else, so any way of staying up scores the same. Nothing told it that wasting force or shaking is bad.',
  oneNext: 'Press <b>Next</b>, set <b>Energy used</b> to <b>Charged</b> or <b>Smooth motion</b> to <b>Rewarded</b>, then press <b>Train</b>. Can a price on force and on jerks stop the shaking?',
  twoTitle: 'Put a price on force and on jerks',
  twoTask: `Set Energy used to Charged to put a price on the force the motor uses, set Smooth motion to Rewarded to put a price on jerky changes in force, or do both. Then press Train. Find a setting that stays up for ${sec(STAND)} seconds or more with ${CALM} or fewer wheel direction changes.`,
  twoTale: (c, o) => `With ${charged(c)} charged the policy had ${lines(c)}. With upright alone it had ${lines(o)}.`,
  twoMeans: 'Each extra term is a price. The policy still earns the upright payment, but it now looks for a way to stay up that costs less, and it settles on gentle forces.',
  twoNext: 'Press <b>Next</b>, set <b>Upright</b> to <b>Not paid</b>, then press <b>Train</b>. What does a policy do when it is never paid for standing?',
  threeTitle: 'Take away the upright payment',
  threeTask: 'Set Upright to Not paid and press Train. The two charges stay as you set them. A policy that is only charged may find a cheaper way than standing.',
  threeTale: r => `With no payment for standing, the policy had ${lines(r)}.`,
  threeMeans: r => (r.e || r.s)
    ? 'Falling ends the try, so a robot that has fallen stops paying the charges. Lying down was the cheapest way to score. A body finds the loophole in a reward the way an agent in a grid world does.'
    : 'With nothing paid and nothing charged, every policy scores the same, so what the robot does is chance. Switch a charge on to see what it does to a policy that is never paid for standing.',
  threeNext: 'Press <b>Next</b> to see every setting you tried in one table. What did each reward make the policy do?',
  fourTitle: 'Every setting you tried',
  fourMeans: 'Each reward term puts a price on something you care about. Pay only for the goal and the policy may reach it in a way you did not mean. Price the other things you care about, and keep the goal paid.',
};
