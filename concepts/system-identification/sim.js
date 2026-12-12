import { makeLab, clamp, count } from '../../worlds/outpost/index.js';
import { N, fit } from '../reality-gap/sim.js';

export const PUSHES = [10, 20, 30, 40, 50, 60];
export const DIALS = 6, LIMIT = .15, PASS = N - 2;
// A controller and how many ticks after the push its lean is measured. The late looks see the weight; the early looks see a late motor.
export const PROBES = [[[150, 9, 2, 3], 25], [[60, 14, 6, 9], 40], [[150, 9, 2, 3], 8], [[60, 14, 6, 9], 8]];

// The push test: the biggest lean, in degrees, in the `win` ticks after a push. The command reaches the motor `delay` ticks late.
export const peak = (sim, delay, [p, win], push) => {
  sim.reset(0);
  const x = sim.s, held = [];
  let u = 0, top = 0;
  for (let k = 0; k < 100 + win; k++) {
    if (k === 100) sim.push(1, push);
    if (k % 2 === 0) u = clamp(p[0] * x.th + p[1] * x.w + p[2] * x.x + p[3] * x.v);
    held.push(u); sim.tick(k >= delay ? held[k - delay] : 0);
    if (k > 100) top = Math.max(top, Math.abs(x.th));
  }
  return top * 57.3;
};

export const curves = (sim, delay) => PROBES.map(probe => PUSHES.map(f => peak(sim, delay, probe, f)));
export const labCurves = (delay, load) => curves(makeLab({ load }), delay);

// Mean absolute difference, in degrees, between two sets of curves.
export const gapOf = (a, b) => { const x = a.flat(), y = b.flat(); return x.reduce((t, v, i) => t + Math.abs(v - y[i]), 0) / x.length; };

export const key = (delay, load) => `${delay},${load}`;
export const labs = () => Array.from({ length: (DIALS + 1) ** 2 }, (_, i) => [Math.floor(i / (DIALS + 1)), i % (DIALS + 1)]);

// Training in one lab, `spread` ticks and kilograms either way. Spread 0 is that lab exactly.
export const train = (delay, load, spread) => fit(g => {
  const d = Math.max(0, delay + Math.round((g() * 2 - 1) * spread)), l = Math.max(0, load + (g() * 2 - 1) * spread);
  return { sim: makeLab({ load: l }), delay: d };
});

// The two lines of the chart: the lab as the learner has it, and the yard in gold, both for controller B.
export const chartLines = (lab, yard) => [
  { pts: PUSHES.map((f, i) => [f, lab[1][i]]), label: 'Lab' },
  { pts: PUSHES.map((f, i) => [f, yard[1][i]]), label: 'Yard', gold: true, below: true },
];
export const chart = (kit, lab, yard) => kit.plot({ lines: chartLines(lab, yard), x: [10, 60], y: [0, 20], xl: 'Push in newtons', yl: 'Controller B lean in degrees' });

const of20 = n => `${n} of ${N}`;
const deg1 = v => `${v.toFixed(1)} degrees`;

const labName = (delay, load) => `a delay of ${delay * 10} ms and ${load} kg of extra weight`;

export const WORDS = {
  alt: 'The robot balancing on a marked strip at the proving ground',
  open: {
    story: 'Station 8: the proving ground',
    title: 'Measure the yard',
    start: 'Start',
    body: 'Last time the lab was wrong about the yard. You can fix that by measuring. Push the robot in the yard, push the lab robot the same way, and turn the lab dials until the two behave alike.',
    rules: [
      ['play', 'A push test shows how far the robot leans after pushes of different sizes.'],
      ['loop', 'Two dials change the lab: how late the motor answers, and how heavy the robot is.'],
      ['flag', 'The gap is how many degrees apart the two curves are, on average.'],
    ],
  },
  chipLean: v => `Lean ${count(v, 'degree')}`,
  chipYard: 'The yard',
  chipGap: g => `Gap ${deg1(g)}`,
  chipTrain: 'Training in the lab',
  floatFell: 'The robot fell.',
  oneTitle: 'Push the robot in the yard',
  oneTask: 'Run the push test in the yard. The robot gets pushes from 10 to 60 newtons and we record how far it leans.',
  oneButton: 'Run the push test',
  oneTale: yard => `In the yard a 10 newton push made the robot lean ${deg1(yard[1][0])} and a 60 newton push ${deg1(yard[1].at(-1))}, when it ran controller B, one of the two simple controllers used for the push tests.`,
  oneHead: ['Lab as it is now', 'Gap to the yard'],
  oneRow: gap => [['No delay, no extra weight', deg1(gap)]],
  oneMeans: 'The gold line is the yard. The other line is the lab as it was built. They do not match, and now there is a number for how much.',
  oneNext: 'Press <b>Next</b>, turn the <b>Lab motor delay</b> and <b>Lab extra weight</b> dials, then press <b>Compare</b>. Can you make the lab behave like the yard?',
  twoTitle: 'Match the lab to the yard',
  twoTask: `Turn the Lab motor delay and Lab extra weight dials, then press Compare. Get the gap to ${LIMIT} degrees or less.`,
  delayDial: d => `Lab motor delay: ${d * 10} ms`,
  loadDial: l => `Lab extra weight: ${l} kg`,
  compare: 'Compare',
  twoTale: (delay, load, gap) => `With ${labName(delay, load)} the gap fell to ${deg1(gap)}, under the limit of ${LIMIT}.`,
  twoMeans: 'The lab now behaves like the yard in this test. You did it by measuring the yard, not by guessing what it was like.',
  twoNext: 'Press <b>Next</b>, then <b>Train all three</b>. Does a robot trained in the matched lab do better in the yard?',
  threeTitle: 'Does the match pay off?',
  threeTask: 'Train one robot in the lab as it was, one in your matched lab, and one in your lab with a little variety around your numbers. Then test all three in the yard.',
  threeButton: 'Train all three',
  threeTale: d => `In the yard the robot from the old lab passed ${of20(d.default.n)} pushes, the one from your matched lab ${of20(d.matched.n)}, and the one with a little variety ${of20(d.around.n)}.`,
  threeMeans: 'The robot from your matched lab works in the yard. The one with a little variety works there too.',
  threeHead: ['Trained in', 'Yard'],
  threeRows: d => [['The lab as it was', of20(d.default.n)], ['Your matched lab', of20(d.matched.n)], ['Matched, plus a little variety', of20(d.around.n)]],
  threeNext: 'Press <b>Next</b> to see the steps in one table. What did measuring, matching and adding variety each do?',
  fourTitle: 'Measure, then match',
  fourTale: d => `The old lab passed ${of20(d.default.n)} yard pushes. A lab matched to measurements passed ${of20(d.matched.n)}.`,
  fourHead: ['Step', 'What it did'],
  fourRows: (d, gap) => [['Measure', `Pushed the yard and read ${PUSHES.length * PROBES.length} lean numbers`], ['Match', `Gap went to ${deg1(gap)}`], ['Then add variety', `Around your numbers: ${of20(d.around.n)}`]],
  fourMeans: 'Measure the real machine, match the simulator to what you measured, then add a little variety around it. A match shows the lab behaves like the yard in these tests, which is not proof that it is the yard.',
  yourBest: n => `Your best: ${of20(n)} in the yard.`,
};
