import { makeLab, FELL, DT, count } from '../../worlds/outpost/index.js';
import { mulberry32, randn } from '../../engine/rng.js';
import { act } from '../continuous-actions/sim.js';

export const SIZES = [1, 100, 1000];
export const SECONDS = 5;
const TICKS = SECONDS / DT, NEAR = .1, TESTS = 8, SEED = 1;
export const SPEED_POLICY = [6, 7, 6, 6];
const CAP = { 1: 20000, 100: 400, 1000: 60 };

const lab = makeLab();

// One lab robot for up to 5 seconds: a lean, a push, then the policy. It is paid for staying near the mark, and 1,000 more for ending on it.
const roll = (W, seed) => {
  const r = mulberry32(seed), q = lab.s;
  lab.reset((r() - .5) * .2);
  const at = 100 + Math.floor(r() * 100), newtons = (r() < .5 ? -1 : 1) * (30 + 20 * r());
  let u = 0, n = 0, pay = 0;
  for (; n < TICKS; n++) {
    if (n === at) lab.push(1, newtons);
    if (n % 2 === 0) u = act(W, q);
    lab.tick(u);
    pay += 1 - Math.min(1, Math.abs(q.x) / NEAR);
    if (Math.abs(q.th) > FELL || Math.abs(q.x) > 3) { n++; break; }
  }
  return { n, R: n >= TICKS && Math.abs(q.x) < NEAR ? 1000 + pay : n + pay };
};
const tests = W => Array.from({ length: TESTS }, (_, i) => roll(W, 9000 + i + 1));
const held = W => tests(W).reduce((a, t) => a + t.n, 0) / (TESTS * TICKS / SECONDS);

// The curve rolls only measure progress; they are counted neither in the robot-seconds nor in the wait.
export const train = n => {
  const r = mulberry32(SEED), pts = [[0, held([0, 0, 0, 0])]];
  let m = [0, 0, 0, 0], g = 4, upd = 0, ticks = 0, ok = false, wall = 0;
  while (!ok && upd < CAP[n]) {
    const t0 = performance.now(), seed = 1000 + upd, base = roll(m, seed), P = [];
    ticks += base.n;
    for (let i = 0; i < n; i++) { const w = m.map(v => v + g * randn(r)); const t = roll(w, seed); ticks += t.n; P.push({ w, R: t.R }); }
    upd++;
    const kept = P.filter(p => p.R > base.R).sort((a, b) => b.R - a.R).slice(0, Math.ceil(n / 4));
    if (kept.length) {
      const em = m.map((_, j) => kept.reduce((a, p) => a + p.w[j], 0) / kept.length);
      m = m.map((v, j) => v + .6 * (em[j] - v));
      if (kept.length > 1) g = Math.max(.3, Math.sqrt(kept.flatMap(p => p.w.map((v, j) => (v - em[j]) ** 2)).reduce((a, b) => a + b) / (4 * kept.length)));
    }
    if (base.R > 1000) { const t = tests(m); ticks += t.reduce((a, x) => a + x.n, 0); ok = t.every(x => x.R > 1000); }
    wall += performance.now() - t0;
    pts.push([ticks * DT, held(m)]);
  }
  return { n, upd, ok, rs: ticks * DT, wall: +(wall / 1000).toFixed(3), pts };
};

// Times n robots rolling one fixed policy on the learner's own clock. `pause(done)` runs every 50 robots so the page can repaint.
export const measure = async (n, now, pause = () => {}) => {
  const t0 = now();
  let ticks = 0;
  for (let i = 0; i < n; i++) {
    ticks += roll(SPEED_POLICY, 100 + i).n;
    if (i % 50 === 49) await pause(i + 1);
  }
  const wall = (now() - t0) / 1000, rs = ticks * DT;
  return { n, rs, wall, rate: rs / wall };
};

const fmt = v => v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(v >= 10 ? 1 : 2);
const big = n => n.toLocaleString('en-US');
const hours = rs => rs / 3600;
const side = run => run.upd * SECONDS;
export const rateWords = m => `${fmt(m.rate)} robot-seconds per second`;
export const robots = n => `${big(n)} robot${n === 1 ? '' : 's'}`;

// x is seconds of waiting: the run's measured wait times the share of its robot-seconds used so far.
export const lines = list => list.map(run => ({ pts: run.pts.map(([rs, up]) => [run.wall * rs / run.rs, up]), gold: run.n === 1000, label: robots(run.n) }));

export const rows = list => list.map(x => [big(x.n), x.upd, fmt(x.rs), fmt(x.wall), side(x), fmt(hours(x.rs))]);

export const WORDS = {
  alt: 'The robot balancing on a marked strip on the training floor while the lab runs many copies of it',
  open: {
    story: 'Station 7: the training floor',
    title: 'A thousand robots at once',
    start: 'Start',
    body: 'A real robot lives one second per second, and it falls and wears out. A simulator can run many copies at once and faster than real time. You time the lab, then train the same policy with one, a hundred and a thousand robots in every update.',
    rules: [
      ['percent', 'The lab counts robot-seconds: one robot for one second.'],
      ['play', 'Every update tries that many policies, each on its own robot.'],
      ['flag', 'The clock counts the seconds you wait for a policy that balances and ends on its mark.'],
    ],
  },
  chipRunning: (done, n) => `Running ${done} of ${n}`,
  chipTraining: n => `Training: ${robots(n)} in every update`,
  chipRun: (k, of) => `Run ${k} of ${of}`,
  speedTitle: 'How fast is the lab',
  speedTask: `Set the Lab robots dial to how many robots the lab runs, then press Run robots. Each robot balances for ${SECONDS} seconds. The lab is timed with a real clock. Run 1,000 robots.`,
  speedLabel: n => `Lab robots: ${n}`,
  speedButton: 'Run robots',
  speedTale: m => `The lab ran ${big(m.n)} robots for ${SECONDS} seconds each, ${fmt(m.rs)} robot-seconds in ${fmt(m.wall)} seconds of waiting. That is ${rateWords(m)}. One real robot would need ${fmt(hours(m.rs))} hours to live through the same time, with no falls or repairs.`,
  speedMeans: 'The lab is only arithmetic, so it runs faster than real time. It is also cheap to copy: a robot in the lab costs nothing when it falls.',
  speedNext: 'Press <b>Next</b>, then press <b>1 robot</b>, <b>100 robots</b> and <b>1,000 robots</b> one after another. Do more robots in every update find a policy in fewer updates?',
  moreTitle: 'More robots for each update',
  moreTask: `Train the same policy three times, with 1 robot, 100 robots and 1,000 robots in every update. Each run stops when the policy balances ${SECONDS} seconds after a push and ends on its mark in all ${TESTS} tests.`,
  moreButton: n => robots(n),
  moreTale: runs => `With 1 robot the policy was found in ${runs[1].upd} updates, with 100 robots in ${runs[100].upd}, and with 1,000 robots in ${runs[1000].upd}. The lab runs the robots one after another, so when this lesson was recorded 1,000 robots took ${fmt(runs[1000].wall)} seconds of waiting and 1 robot took ${fmt(runs[1].wall)}. If every robot of an update ran at the same moment for ${SECONDS} seconds, the waits would be ${side(runs[1000])} seconds for 1,000 robots and ${side(runs[1])} for 1.`,
  moreMeans: 'Each extra robot gives the update a better view of what works, so it needs fewer updates. A graphics card can run all the robots of one update side by side, so the wait that counts there is the fifth column, not the fourth. A single real robot has no such choice: it needs the last column.',
  plotX: 'seconds of waiting', plotY: 'seconds upright',
  moreNext: 'Press <b>Next</b> to see the cost of the three runs in one table. How long would one real robot have needed?',
  head: ['Robots per update', 'Updates', 'Robot-seconds used', 'Waiting in this lab when this lesson was recorded, seconds', 'Waiting if side by side, seconds', 'One real robot alone, hours'],
  costTitle: 'What it cost',
  costMeans: run => `One real robot would have needed ${fmt(hours(run.rs))} hours to collect what the 1,000-robot run used, with every fall and repair on the way. Simulation turns that into seconds of waiting, which is why robots practise in a simulator first.`,
};
