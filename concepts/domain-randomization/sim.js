import { makeLab, count } from '../../worlds/outpost/index.js';
import { mulberry32 } from '../../engine/rng.js';
import { N, trial, pushOf, fit } from '../reality-gap/sim.js';

export const WIDTHS = [0, .1, .2, .3, .4, .5, .6, 1];
const PASS = N - 2, EXAM = .3, EXAM_SEED = 999;

// One practice lab: how heavy, how much friction and how late the motor answers. `width` (0 to 1) is how far each may stray.
export const draw = (width, r) => ({ load: r() * width * 8, drag: .01 + r() * width * .3, delay: Math.floor(r() * (width * 30 + 1)) });

const worldOf = (width, g) => { const { delay, ...lab } = draw(width, g); return { sim: makeLab(lab), delay }; };

export const train = width => fit(g => worldOf(width, g));

// One lab exam for every width: the same 20 pushes, each in a lab of its own drawn at 30 percent variety, wide enough to hold the yard.
export const labPasses = p => {
  const g = mulberry32(EXAM_SEED);
  let n = 0;
  for (let i = 0; i < N; i++) { const { sim, delay } = worldOf(EXAM, g); if (trial(sim, p, { delay, push: pushOf(i) }).ok) n++; }
  return n;
};

// Of the widths tried, the one that passes the yard in at least 18 of 20 and passes the most labs; the narrowest wins a tie.
export const best = (runs, tried = WIDTHS) =>
  runs.filter(r => tried.includes(r.width) && r.yard >= PASS).reduce((b, r) => (!b || r.lab > b.lab ? r : b), null)?.width;

export const narrow = ws => ws.filter(w => w < .5);

const pct = w => Math.round(w * 100);
const of20 = n => `${n} of ${N}`;
const row = (runs, w) => runs.find(r => r.width === w);

export const WORDS = {
  alt: 'The robot balancing on a marked strip at the proving ground',
  open: {
    story: 'Station 8: the proving ground',
    title: 'Practise on many labs',
    start: 'Start',
    body: 'In the last lesson the robot learned one lab and fell in the yard. It knows now that the yard fails it. Here you will train it in labs that differ from each other, then test it in the yard, which it has never seen, and in 20 labs that differ from each other.',
    rules: [
      ['loop', 'Each practice run in the lab gets its own weight, friction and motor delay.'],
      ['percent', 'The variety dial says how far those three may differ.'],
      ['alert', 'Too little fails in the yard. Too much passes fewer of the labs.'],
    ],
  },
  chipLean: v => `Lean ${count(v, 'degree')}`,
  chipYard: shown => `The yard${shown ? `: ${of20(shown.yard)}` : ''}`,
  chipTrain: w => `Training in labs ${pct(w)} percent different`,
  floatFell: 'The robot fell.',
  dial: w => `Variety: ${pct(w)} percent`,
  train: 'Train at this variety',
  oneTitle: 'One lab only',
  oneTask: 'Train the robot with no variety, so every practice run is the same lab. Then test it in the yard.',
  oneButton: 'Train with no variety',
  oneTale: runs => { const r = row(runs, 0); return `With no variety the robot passed ${of20(r.lab)} lab tests and ${of20(r.yard)} yard tests.`; },
  oneMeans: 'The robot learned one lab and little else. It fails most labs that differ from it, and the yard is one of them.',
  oneNext: 'Press <b>Next</b>, move the <b>Variety</b> dial to a small amount, then press <b>Train at this variety</b>. Can practising in different labs help the robot in the yard?',
  twoTitle: 'Add some variety',
  twoTask: `Move the Variety dial to a small amount, press Train at this variety, and see how the robot does in the yard. Find an amount that passes the yard in at least ${PASS} of ${N} tests.`,
  twoTale: (runs, tried) => { const w = best(runs, tried), r = row(runs, w); return `With ${pct(w)} percent variety the robot passed ${of20(r.yard)} yard tests, and ${of20(r.lab)} lab tests that were each different.`; },
  twoMeans: 'Practising in labs that differ taught the robot to cope with labs it never saw, and the yard is one of them.',
  twoNext: 'Press <b>Next</b>, move the <b>Variety</b> dial to 50 percent or more, then press <b>Train at this variety</b>. Is more variety always better?',
  threeTitle: 'Too much variety',
  threeTask: 'Now move the Variety dial to 50 percent or more and press Train at this variety. See what happens to the score.',
  threeTale: (runs, tried, w) => { const r = row(runs, w), b = row(runs, best(runs, tried)); return `With ${pct(w)} percent variety the robot passed ${of20(r.lab)} lab tests and ${of20(r.yard)} yard tests. With ${pct(b.width)} percent it had passed ${of20(b.lab)} lab tests.`; },
  threeMeans: 'More variety did not pass more of the same 20 labs, and it did not help the yard any more. When the practice labs are very different from each other, one setting cannot suit all of them.',
  threeNext: 'Press <b>Next</b> to see every width you tried. Which width worked best?',
  fourTitle: 'How wide to go',
  fourTale: (runs, tried) => { const b = row(runs, best(runs, tried)); return `You tried ${count(tried.length, 'width')}. The best was ${pct(b.width)} percent: the yard passed ${of20(b.yard)} and the lab ${of20(b.lab)}.`; },
  fourMeans: 'Domain randomization means practising in many different simulators. Too narrow fails in the real world, wider than a middle width passes no more labs and does no more for the yard, and a middle width works best.',
  tableHead: ['Variety', 'Lab tests', 'Yard'],
  tableRow: r => [`${pct(r.width)} percent`, of20(r.lab), of20(r.yard)],
  yourBest: n => `Your best: ${of20(n)} in the yard.`,
};
