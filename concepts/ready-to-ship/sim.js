import { makeLab, count } from '../../worlds/outpost/index.js';
import { mulberry32 } from '../../engine/rng.js';
import { episode, trial, pushOf, PUSH_AT } from '../reality-gap/sim.js';

const TESTS = 100, EASY = 10;
// The dial for the lean, in degrees; OFF is a lean no run reaches, so a guard at OFF never steps in.
export const GUARD = { min: 1, max: 15, step: .5, start: 10 }, OFF = 90;
// The settings the page tries when the learner asks to Watch instead: one for the guard scene, one for the unseen floors.
export const WATCH = [3, 2];
// The hand-built controller of the first lessons: the settings of lean, lean speed, position and speed.
export const PID = [60, 14, 6, 9];
const SEED = 1, RAD = Math.PI / 180, SHARE = .8, PASS = 91;

// The learned setting `p` drives until the lean passes `limit` degrees; while it is past it the hand-built controller drives.
// `share` is the part of the control decisions after the push that the learned setting made.
export const guard = (sim, p, limit) => {
  let own = 0, all = 0;
  return {
    pick: k => {
      const hand = Math.abs(sim.s.th) > limit * RAD;
      if (k > PUSH_AT) { all++; own += !hand; }
      return hand ? PID : p;
    },
    share: () => own / all,
  };
};

// Each test draws its own floor. In the mixed tests a quarter of the motors answer 20 or 30 ms late, the rest at once or 10 ms late.
const FLOORS = {
  mix: a => ({ delay: a() < .25 ? 2 + Math.floor(a() * 2) : Math.floor(a() * 2), load: a() * 4, slope: (a() - .5) * 6, drag: .01, push: 20 + 50 * a(), th0: (a() - .5) * .1 }),
  hard: a => ({ delay: 2 + Math.floor(a() * 4), load: 3 + 5 * a(), slope: (a() < .5 ? -1 : 1) * (3 + 3 * a()), drag: .01 + .1 * a(), push: (a() < .5 ? -1 : 1) * (20 + 50 * a()), th0: (a() - .5) * .1 }),
};

export const easy = p => {
  const lab = makeLab();
  let n = 0;
  for (let i = 0; i < EASY; i++) n += trial(lab, p, { push: pushOf(i) }).ok;
  return n;
};

// `share` is averaged over the tests that were still running when the push came. 100 tests, each on its own lab. `progress(done, stayedUp)` is awaited after every 10 so a page can show it. `late` counts the tests it did not stay up in that had a delay of 2 ticks or more.
export const batch = async (kind, p, limit, progress) => {
  const draw = FLOORS[kind], a = mulberry32(SEED);
  let ok = 0, share = 0, late = 0, timed = 0;
  for (let i = 0; i < TESTS; i++) {
    const f = draw(a), sim = makeLab({ load: f.load, slope: f.slope, drag: f.drag }), g = guard(sim, p, limit);
    sim.reset(f.th0);
    const e = episode(sim, g.pick, { delay: f.delay, push: f.push });
    while (!e.done) e.step();
    ok += e.ok; late += !e.ok && f.delay >= 2;
    if (!Number.isNaN(g.share())) { share += g.share(); timed++; }
    if (i % 10 === 9) await progress?.(i + 1, ok);
  }
  return { ok, share: share / timed, late, at: limit };
};

export const goodGuard = r => r.ok === TESTS && r.share >= SHARE;
export const hardGate = r => r.ok >= PASS;

const pct = v => `${Math.round(v * 100)} percent`;
const deg = v => count(v, 'degree');
const NAMES = { mix: 'Mixed floors', hard: 'Unseen floors' };

export const WORDS = {
  alt: 'The robot balancing on a marked strip at the proving ground',
  open: {
    story: 'Station 8: the proving ground',
    title: 'Is it ready?',
    start: 'Start',
    body: 'The robot from lesson 22 passes every practice test in the lab. Before it ships, you will test it much harder, find where it breaks, and decide what keeps it safe.',
    rules: [
      ['percent', 'A test of 100 runs tells you more than 10 runs.'],
      ['alert', 'A safety guard hands control to the old controller when the lean gets dangerous.'],
      ['flag', 'You choose how soon the guard steps in.'],
    ],
  },
  chipLean: v => `Lean ${count(v, 'degree')}`,
  chipLab: 'The lab', chipYard: 'The yard', chipEasy: 'Ten easy tests in the lab',
  chipBatch: (kind, done, ok) => `${NAMES[kind]}: test ${done} of ${TESTS}, ${ok} stayed up`,
  floatFell: 'The robot fell.',
  oneTitle: 'Ten easy tests',
  oneTask: `Run ${EASY} easy pushes on a plain lab floor with the robot you trained in lesson 22.`,
  oneButton: 'Run ten tests',
  oneTale: n => `The robot stayed up in ${n} of ${EASY} easy tests.`,
  oneMeans: 'It looks ready. But ten easy tests only show it can do what it practised.',
  oneNext: `Press <b>Next</b>, then <b>Run ${TESTS} tests</b>. Does the robot stay up when every test has its own delay, weight, slope and push?`,
  twoTitle: 'A hundred harder tests',
  twoTask: `Now run ${TESTS} tests. Each one has its own motor delay, weight, slope and push.`,
  testButton: `Run ${TESTS} tests`,
  twoTale: (n, m) => `The same robot stayed up in ${m.ok} of ${TESTS} tests, after ${n} of ${EASY} easy ones. It did not stay up in ${TESTS - m.ok} tests, and ${m.late} of them had a motor that answered 20 ms or more late.`,
  twoMeans: 'The easy tests hid the problem. The robot had only practised on a floor where the motor answers at once.',
  twoNext: `Press <b>Next</b>, move the <b>Hand over at</b> dial, then press <b>Run ${TESTS} tests</b>. Can a safety guard save the tests the robot failed?`,
  threeTitle: 'Add a safety guard',
  threeTask: `Set the Hand over at dial to a lean angle. The learned controller drives until the lean passes it, then the old hand-built controller takes over. Then press Run ${TESTS} tests. Find a setting that stays up in all ${TESTS} tests while the learned controller still drives at least ${pct(SHARE)} of the time after the push.`,
  guardDial: v => `Hand over at ${deg(v)} of lean`,
  threeTale: g => `With the guard at ${deg(g.at)} the robot stayed up in ${g.ok} of ${TESTS} tests, and on average the learned controller drove ${pct(g.share)} of the time after the push.`,
  threeHint: g => g.ok === TESTS ? 'The guard stepped in so often that the old controller did most of the driving.' : g.at > 3 ? 'The guard stepped in too late to save every test.' : 'It still did not stay up in every test. Try another setting.',
  threeHead: ['Test', 'Stayed up'],
  threeRows: (m, g) => [['No guard', `${m.ok} of ${TESTS}`], [`Guard at ${deg(g.at)}`, `${g.ok} of ${TESTS}`]],
  threeMeans: 'A guard that steps in too late leaves some tests it cannot save. One that steps in too early means the old controller does the work and the learning was for nothing.',
  threeNext: `Press <b>Next</b>, then <b>Run ${TESTS} tests</b> on floors the robot never saw. Does the guard still keep it up?`,
  fourTitle: 'Floors it never saw',
  fourTask: `These floors are worse than anything in the ${TESTS} tests: more delay, more weight, steeper slopes. Run ${TESTS} tests and bring the result to at least ${PASS} stayed up. You may move the Hand over at dial.`,
  fourTale: h => `On the unseen floors, with the guard at ${deg(h.at)}, the robot stayed up in ${h.ok} of ${TESTS} tests, and on average the learned controller drove ${pct(h.share)} of the time.`,
  fourHint: 'On some floors the robot still did not stay up. Move the guard lower.',
  fourMeans: h => `To stay up on floors it never saw, the guard had to step in early, so the old controller did ${pct(1 - h.share)} of the work.`,
  fourNext: 'Press <b>Next</b>, then <b>Ship it</b>. Does the robot with its guard stay up in the yard?',
  fiveTitle: 'Ship it',
  fiveTask: 'Ship the robot with its guard to the yard for one last run.',
  fiveButton: 'Ship it',
  fiveTale: ok => `In the yard the robot ${ok ? 'stayed up' : 'did not stay up'}.`,
  fiveHead: ['Test', 'Result'],
  fiveRows: r => [
    [`${EASY} easy tests`, `${r.easy} of ${EASY}`],
    [`${TESTS} mixed tests, no guard`, `${r.mix.ok} of ${TESTS}`],
    [`${TESTS} mixed tests, guard at ${deg(r.guard.at)}`, `${r.guard.ok} of ${TESTS}`],
    [`${TESTS} unseen floors, guard at ${deg(r.hard.at)}`, `${r.hard.ok} of ${TESTS}`],
    ['One yard run', r.yard ? 'Stayed up' : 'Did not stay up'],
  ],
  fiveMeans: 'Ready does not mean it passed some tests. It means it passed hard tests, it has a guard for the cases it cannot handle, and you know how much of the work the learned controller really does.',
  yourBest: n => `Your best: ${n} of ${TESTS} on floors it never saw.`,
};
