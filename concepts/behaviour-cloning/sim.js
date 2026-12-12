import { mulberry32 } from '../../engine/rng.js';
import { makeNet, fit, act } from '../../engine/clone.js';
import { count } from '../../worlds/outpost/index.js';

export const SIDE = 4, YARD = [SIDE, SIDE];
export const SHELF = [.86, .22], VMAX = .012, REACH = .05, WALK = 150;
const DONE = .03;
export const MIN_ROUNDS = 2, MAX_ROUNDS = 120, ROUND_STEP = 2, DEFAULT_ROUNDS = 20, NEED = 5;
const HIDDEN = 12, LR = .03, NET_SEED = 5, SHUFFLE_SEED = 3, START_SEED = 11, TEST_SEED = 77;

const cm = d => Math.round(d * 100 * SIDE);
const REACH_CM = cm(REACH);
const dist = p => Math.hypot(SHELF[0] - p[0], SHELF[1] - p[1]);

const clamp = v => Math.max(-1, Math.min(1, v));
const spread = (seed, k) => { const r = mulberry32(seed); return Array.from({ length: k }, () => [.08 + r() * .24, .32 + r() * .6]); };
export const STARTS = spread(START_SEED, 5), TEST = spread(TEST_SEED, 6);

export const seen = p => [(SHELF[0] - p[0]) * 3, (SHELF[1] - p[1]) * 3];
const move = (p, a) => [p[0] + a[0] * VMAX, p[1] + a[1] * VMAX];

// What a demonstrator does: head for the target as fast as the hand goes, each part held to -1 and 1.
export const follow = (hand, target) => [clamp((target[0] - hand[0]) / VMAX), clamp((target[1] - hand[1]) / VMAX)];
export const keyTarget = (hand, [dx, dy]) => [hand[0] + dx * VMAX, hand[1] + dy * VMAX];

// The scripted teacher of Watch instead: a curved walk that slows near the shelf, with a little noise.
export const script = k => ({ bend: (k % 2 ? -1 : 1) * (.25 + .08 * k), rng: mulberry32(40 + k), reach: dist(STARTS[k]), start: STARTS[k] });
export const teach = (p, s) => {
  const d = [SHELF[0] - p[0], SHELF[1] - p[1]], m = Math.hypot(...d), k = Math.min(1, m / .1);
  const c = s.bend * Math.sin(Math.PI * (1 - Math.min(1, m / s.reach))), noise = () => (s.rng() - .5) * .12;
  return [clamp((d[0] * Math.cos(c) - d[1] * Math.sin(c)) / m * k + noise()), clamp((d[0] * Math.sin(c) + d[1] * Math.cos(c)) / m * k + noise())];
};

// One tick of a demonstration: the pair (what the hand saw, what was done) is recorded and the hand moves.
export const tick = (d, a) => {
  const hand = move(d.hand, a).map(v => Math.max(0, Math.min(1, v)));
  return { hand, rec: [...d.rec, { input: seen(d.hand), target: a }], done: dist(hand) < DONE };
};

const rollout = (net, p0) => {
  let p = p0;
  const path = [p];
  for (let i = 0; i < WALK; i++) path.push(p = move(p, act(net, seen(p))));
  return path;
};

export const train = (demos, rounds) => {
  const net = makeNet([2, HIDDEN, 2], NET_SEED), loss = fit(net, demos.flat(), rounds, { seed: SHUFFLE_SEED, lr: LR });
  const paths = TEST.map(p => rollout(net, p)), ends = paths.map(p => dist(p.at(-1))), hit = ends.map(d => cm(d) <= REACH_CM);
  return { demos: demos.length, rounds, loss, paths, hit, ok: hit.filter(Boolean).length, miss: cm(ends.reduce((a, b) => a + b, 0) / ends.length) };
};

const places = count(TEST.length, 'new place');
const reached = r => `within ${count(REACH_CM, 'centimetre')} of the shelf ${count(r.ok, 'time')} out of ${TEST.length}`;
const err = v => v.toFixed(3);

export const plotOf = r => {
  const top = Math.max(.01, Math.ceil(r.loss[0] * 100) / 100);
  return { lines: [{ pts: r.loss.map((v, i) => [i, v]), gold: true }], x: [0, r.rounds], y: [0, top], xl: 'rounds', yl: 'error' };
};
export const tryRow = r => [`${r.rounds} rounds`, `${r.ok} of ${TEST.length}`, `${r.miss} cm`, err(r.loss.at(-1))];

export const WORDS = {
  alt: 'A workshop floor seen from above: the robot hand, a crate on a gold shelf, and the paths the hand takes',
  chipDemos: n => count(n, 'demonstration'),
  chipHint: 'Drag on the board',
  chipTraining: 'Training',
  shelf: 'shelf',
  open: {
    story: 'Station 5: the workshop',
    title: 'Copy the teacher',
    start: 'Start',
    body: 'The workshop robot has a hand that must carry a crate to the shelf. Nobody writes it a rule. You show it the job by dragging the hand, and a small network learns to copy what you did.',
    rules: [
      ['play', 'Each demonstration records what the robot saw and what you did.'],
      ['loop', 'A network trains on those pairs and then tries the job alone.'],
      ['percent', 'We measure how far from the shelf it stops.'],
    ],
  },
  oneTitle: 'One demonstration',
  oneTask: n => (n ? 'You have shown the job once. Press Train and test.' : 'Press and drag on the board to move the hand from where it starts to the gold shelf, or hold the arrow keys. Then press Train and test.'),
  trainBtn: 'Train and test',
  oneTale: r => `The copy learned from one demonstration. Started from ${places}, it finished ${reached(r)}, and it finished ${count(r.miss, 'centimetre')} from the shelf on average.`,
  oneMeans: 'The network only ever saw the places along your one path. From places off that path it has to guess, and a guess is often wrong.',
  oneNext: 'Press <b>Next</b>, then drag the hand to the shelf from each new starting place and press <b>Train and test</b>. Do more demonstrations make the copy better?',
  fiveTitle: 'Five demonstrations',
  fiveTask: n => `You have shown the job ${n} of ${STARTS.length} times. ${n < STARTS.length ? `Give ${count(STARTS.length - n, 'more demonstration')} from new starting places, then press Train and test.` : 'Press Train and test.'}`,
  fiveTale: (five, one) => `With ${count(five.demos, 'demonstration')} the copy finished ${reached(five)}, and ${count(five.miss, 'centimetre')} away on average. With ${count(one.demos, 'demonstration')} it was ${count(one.miss, 'centimetre')} away.`,
  fiveMeans: 'More demonstrations cover more of the places the robot can be, so fewer places are a guess.',
  fiveNext: 'Press <b>Next</b>, turn the <b>Practice</b> dial, then press <b>Train and test</b>. How many rounds of practice does the copy need?',
  practiceTitle: 'How long to practise',
  practiceLabel: n => `Practice: ${n} rounds`,
  practiceTask: last => `The network gets better by practice: each round it moves its numbers to match your actions a little more closely. Choose how many rounds, train from scratch on all five demonstrations, and find a setting where the copy reaches the shelf at least ${NEED} times out of ${TEST.length}.${last && last.ok < NEED ? ` After ${count(last.rounds, 'round')} it reached the shelf ${count(last.ok, 'time')}, because its error was still ${err(last.loss.at(-1))}. ${last.rounds < MAX_ROUNDS ? 'It has not practised enough yet, so try more rounds.' : 'More rounds will not help here: your demonstrations did not cover enough places, so go back to scene 2 and show it more.'}` : ''}`,
  practiceTale: r => `After ${count(r.rounds, 'round')} the copy reached the shelf ${count(r.ok, 'time')} out of ${TEST.length}. The error between its actions and yours fell from ${err(r.loss[0])} to ${err(r.loss.at(-1))}.`,
  practiceNext: 'Press <b>Next</b> to compare the copy made from one demonstration with the copy made from five. How often did each reach the shelf?',
  practiceHead: ['Practice', 'Reached', 'Average miss', 'Final error'],
  practiceMeans: 'The error is how far the copy is from your actions, on average. While it falls, the copy is getting closer to you, and a copy that has practised too little is still rough.',
  learnedTitle: 'What it learned',
  learnedTale: 'The robot recorded what it saw and what you did, then trained a network to give your action for what it sees.',
  learnedHead: ['Copy made from', 'Reached the shelf', 'Average miss'],
  learnedRows: (one, five) => [[count(one.demos, 'demonstration'), `${one.ok} of ${TEST.length}`, `${one.miss} cm`], [count(five.demos, 'demonstration'), `${five.ok} of ${TEST.length}`, `${five.miss} cm`]],
  learnedMeans: 'This is called behaviour cloning. It needs no rule and no reward, only a teacher who can do the job.',
};
