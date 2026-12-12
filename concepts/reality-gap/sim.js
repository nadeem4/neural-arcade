import { makeLab, clamp, FELL, DT, count, deg } from '../../worlds/outpost/index.js';
import { mulberry32, randn } from '../../engine/rng.js';

export const N = 20, YARD = { drag: .03, load: 2 }, LAG = 3;
export const TESTS = { friction: { drag: YARD.drag }, weight: { load: YARD.load }, delay: { delay: LAG } };
export const NAMES = Object.keys(TESTS);
const STEPS = 60, CANDS = 8, SEED = 1;
export const PUSH_AT = 150;
const TICKS = 600, LOW = N - 3, START = [500, 12, 0, 0], SPREAD = [30, 3, 1, 1], STAND = .03;

// The lab and the delay of one test. The lab never gets a delay of its own: the episode holds every command back, as the yard's does.
export const setting = name => {
  const { delay = 0, ...lab } = TESTS[name] ?? {};
  return { make: () => makeLab(lab), delay };
};

// One push test, a tick at a time. The controller reads the robot every second tick; its command reaches the motor `delay` ticks late.
// `p` is the setting, or a function of the tick and the record so far (`tr`, the lean and command of every tick) that gives it; `wiggle` newton metres
// of seeded noise ride on every command until the push. `lean` is the mean lean in degrees over the 3 seconds after the push.
export const episode = (sim, p, { delay = 0, push = 40, wiggle = 0, seed = 1 }) => {
  const x = sim.s, held = [], tr = { th: [], u: [] }, r = mulberry32(seed);
  let k = 0, u = 0, err = 0;
  const e = {
    fell: false, ok: false, done: false, u: 0, err: 0, lean: 0, tr,
    step() {
      if (k === PUSH_AT) sim.push(1, push);
      if (k % 2 === 0) { const q = typeof p === 'function' ? p(k, tr) : p; u = clamp(q[0] * x.th + q[1] * x.w + q[2] * x.x + q[3] * x.v) + (k < PUSH_AT ? wiggle * randn(r) : 0); }
      tr.th.push(x.th); tr.u.push(u);
      held.push(u); e.u = k >= delay ? held[k - delay] : 0; sim.tick(e.u);
      if (k > PUSH_AT && k <= PUSH_AT + 300) e.lean += deg(Math.abs(x.th)) / 300;
      if (k > PUSH_AT) err += Math.abs(x.th) * (k > 500 ? 4 : 1);
      if (Math.abs(x.th) > FELL) { e.fell = e.done = true; err += TICKS - k; } else if (++k === TICKS) { e.done = true; e.ok = Math.abs(x.th) < .1; }
      e.err = err;
    },
  };
  return e;
};

export const trial = (sim, p, o) => {
  sim.reset(STAND);
  const e = episode(sim, p, o);
  while (!e.done) e.step();
  return e;
};

export const pushOf = i => (i % 2 ? -1 : 1) * (20 + 2 * i);

// The reward of one run: less lean after the push is better, a fall is worst.
export const score = e => -(e.err + (e.fell ? 300 : e.ok ? 0 : 30));

// N pushes on one robot. `push` is the one a picture replays: the first that knocked the robot over, else the first that left it shaking, else 40.
export const passes = (sim, p, o = {}) => {
  let n = 0, shake = null, fall = null;
  for (let i = 0; i < N; i++) {
    const e = trial(sim, p, { ...o, push: pushOf(i) });
    if (e.ok) n++; else if (e.fell) fall ??= pushOf(i); else shake ??= pushOf(i);
  }
  return { n, push: fall ?? shake ?? 40 };
};

// Try noisy copies of the setting, keep the best, step halfway to it; every step is scored on 6 pushes of its own.
// `world(g)` gives the `{ sim, delay }` of each practice push, drawn from that step's generator; without it every push is in one lab with no delay.
export const fit = (world, start = START) => {
  const r = mulberry32(SEED), one = makeLab();
  world ??= () => ({ sim: one, delay: 0 });
  const rate = (q, i) => {
    const g = mulberry32(1000 + i);
    let t = 0;
    for (let j = 0; j < 6; j++) { const { sim, delay } = world(g); t += score(trial(sim, q, { delay, push: (j % 2 ? -1 : 1) * (20 + 40 * g()) })); }
    return t;
  };
  let p = start;
  for (let i = 0; i < STEPS; i++) {
    let best = p, top = rate(p, i);
    for (let c = 0; c < CANDS; c++) {
      const q = p.map((v, j) => Math.max(0, v + SPREAD[j] * .3 * randn(r))), t = rate(q, i);
      if (t > top) { top = t; best = q; }
    }
    p = p.map((v, j) => (v + best[j]) / 2);
  }
  return p;
};

const caps = n => n[0].toUpperCase() + n.slice(1);
const bad = runs => NAMES.filter(n => runs[n].n < LOW);
const of20 = n => `${n} of ${N}`;

export const WORDS = {
  alt: 'The robot balancing on a marked strip at the proving ground',
  open: {
    story: 'Station 8: the proving ground',
    title: 'It never fell in the lab',
    start: 'Start',
    body: 'The robot learned to balance in the lab, a cheap simulator. Now it has to work in the yard, which stands in for the real world. You will train it, ship it, and find out what the lab got wrong.',
    rules: [
      ['loop', 'The robot trains by trying small changes and keeping what works.'],
      ['play', `Each test is ${N} pushes of different sizes and directions.`],
      ['alert', 'The yard is not the lab, and nobody says how.'],
    ],
  },
  chipLean: v => `Lean ${count(v, 'degree')}`,
  chipLab: 'The lab', chipYard: 'The yard',
  chipTrain: `Training: ${STEPS} rounds of ${CANDS + 1} settings`,
  floatFell: 'The robot fell.',
  oneTitle: 'Train in the lab',
  oneTask: `Press Train. The robot tries many small changes to how hard it reacts to a lean, keeps the best, and is then pushed ${N} times.`,
  train: 'Train',
  oneTale: r => `In the lab the robot stayed up in ${of20(r.lab.n)} pushes. It learned to answer a lean with a very strong push: its lean setting ended at ${Math.round(r.p[0])}, where the hand-built controller used 60.`,
  oneMeans: 'Training worked. In the lab the robot is as good as it can be.',
  oneNext: 'Press <b>Next</b>, then <b>Ship it</b>. Does the robot that never fell in the lab stay up in the yard?',
  twoTitle: 'Ship it to the yard',
  twoTask: `Send the trained robot to the yard. It gets the same ${N} pushes.`,
  ship: 'Ship it',
  twoTale: r => `In the yard the robot stayed up in ${of20(r.yard.n)} pushes. Same robot, same pushes, same controller.`,
  twoMeans: 'Something is different in the yard. The robot never saw it, so it never learned to cope with it.',
  twoNext: `Press <b>Next</b>, then press ${NAMES.map(n => `<b>${caps(n)} like the yard</b>`).join(', ')} in turn. Which difference makes the robot fall?`,
  threeTitle: 'Which thing is different?',
  threeTask: "The yard may differ in friction, weight or how late the motor answers. Change one of them at a time in the lab, to the yard's value, and see which one makes the robot fall.",
  testButton: n => `${caps(n)} like the yard`,
  threeTale: r => `With the yard's friction the lab robot stayed up in ${of20(r.friction.n)} pushes, with the yard's weight in ${of20(r.weight.n)}, and with the yard's delay in ${of20(r.delay.n)}. Only ${bad(r).join(' and ')} made it fall.`,
  threeHead: ['Lab changed to', 'Stayed up'],
  threeRows: r => [['Nothing', of20(r.lab.n)], ['Friction', of20(r.friction.n)], ['Weight', of20(r.weight.n)], [`Delay of ${LAG * DT * 1000} ms`, of20(r.delay.n)]],
  threeRow: r => NAMES.indexOf(bad(r)[0]) + 1,
  threeMeans: 'The lab can differ from the yard in many ways, and the robot only cares about some of them. Finding the one that matters is the hard part.',
  threeNext: 'Press <b>Next</b> to compare the lab and the yard. How large is the gap between them?',
  fourTitle: 'The reality gap',
  fourTale: r => `The robot passed ${of20(r.lab.n)} in the lab and ${of20(r.yard.n)} in the yard. The test that made the lab fail was ${bad(r).join(' and ')}.`,
  fourHead: ['Where', 'Stayed up'],
  fourRows: r => [['Lab, as trained', of20(r.lab.n)], ['Yard', of20(r.yard.n)]],
  fourMeans: 'The robot learned the simulator, including what the simulator leaves out. The difference between a simulator and the real world is called the reality gap.',
};
