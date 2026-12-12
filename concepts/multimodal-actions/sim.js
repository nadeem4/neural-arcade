import { mulberry32 } from '../../engine/rng.js';
import { makeNet, fit, act } from '../../engine/clone.js';
import { count } from '../../worlds/outpost/index.js';

export const SIDE = 4, YARD = [SIDE, SIDE];
export const POST = [.5, .5], START = [.1, .5], GOAL = .9, HIT = .07;
const RUNS = 20;
export const MAX_PASS = 8, NEED_PASS = 3, NEED_HITS = 5;
export const KEEP_MIN = 1, KEEP_MAX = 40, KEEP_NEED = 30, KEEP_DEFAULT = 10;
const SAFE_HITS = 2;
const VMAX = .012, STEPS = 160, DEMO_STEPS = 150, LEAN = .2, TURN = .62;
const HIDDEN = 12, LR = .03, ROUNDS = 100, NET_SEED = 7, SHUFFLE_SEED = 3, DEMO_SEED = 50, PICK_SEED = 9000;

const seen = p => [(p[0] - .5) * 3];
const unit = a => { const m = Math.hypot(...a); return m > 1 ? a.map(v => v / m) : a; };
const move = (p, a) => [p[0] + a[0] * VMAX, p[1] + a[1] * VMAX];
const chance = v => (v + 1) / 2;

// side is 1 for a pass on the left (up the board) and -1 for a pass on the right.
const teach = (p, side) => {
  const d = [(p[0] < .5 ? TURN : GOAL) - p[0], .5 + side * LEAN - p[1]], m = Math.hypot(...d);
  return [d[0] / m, d[1] / m];
};

export const demo = (side, k) => {
  const r = mulberry32(DEMO_SEED + k + (side > 0 ? 0 : 100));
  let p = [START[0], START[1] - side * (r() - .5) * .06];
  const pairs = [], path = [p];
  for (let i = 0; i < DEMO_STEPS && p[0] < GOAL; i++) {
    const t = teach(p, side), a = unit([t[0] + (r() - .5) * .12, t[1] - side * (r() - .5) * .12]);
    pairs.push({ input: seen(p), target: a });
    path.push(p = move(p, a));
  }
  return { pairs, path };
};

const pairsOf = ps => ps.flatMap(d => d.pairs);
const learn = (sizes, pairs) => { const net = makeNet(sizes, NET_SEED); fit(net, pairs, ROUNDS, { seed: SHUFFLE_SEED, lr: LR }); return net; };

const trainAverage = passes => learn([1, HIDDEN, 2], pairsOf([...passes.left, ...passes.right]));
export const trainTwo = passes => ({
  left: learn([1, HIDDEN, 2], pairsOf(passes.left)),
  right: learn([1, HIDDEN, 2], pairsOf(passes.right)),
  odds: learn([1, HIDDEN, 1], [...pairsOf(passes.left).map(p => ({ input: p.input, target: [-1] })), ...pairsOf(passes.right).map(p => ({ input: p.input, target: [1] }))]),
});

export const oddsOf = (two, p) => chance(act(two.odds, seen(p))[0]);
const averagePolicy = net => () => p => unit(act(net, seen(p)));
export const twoPolicy = (two, keep) => seed => {
  const r = mulberry32(seed + PICK_SEED);
  let head = null, i = 0;
  return p => {
    if (i++ % keep === 0) head = r() < oddsOf(two, p) ? two.right : two.left;
    return unit(act(head, seen(p)));
  };
};

const play = (policy, seed) => {
  const r = mulberry32(seed), f = policy(seed);
  let p = [START[0], START[1] + (r() - .5) * .004], hit = false;
  const path = [p];
  for (let i = 0; i < STEPS && !hit && p[0] < GOAL; i++) {
    path.push(p = move(p, f(p)));
    hit = Math.hypot(p[0] - POST[0], p[1] - POST[1]) < HIT;
  }
  return { path, hit, ok: !hit && p[0] >= GOAL };
};

export const trials = policy => {
  const rs = Array.from({ length: RUNS }, (_, i) => play(policy, i + 1));
  return { rs, hits: rs.filter(r => r.hit).length, ok: rs.filter(r => r.ok).length, len: Math.max(...rs.map(r => r.path.length)) };
};

const more = n => `${n} more ${n === 1 ? 'pass' : 'passes'}`;
export const averageTry = passes => trials(averagePolicy(trainAverage(passes)));
export const needs = passes => [
  passes.left.length < NEED_PASS && `${more(NEED_PASS - passes.left.length)} on the left`,
  passes.right.length < NEED_PASS && `${more(NEED_PASS - passes.right.length)} on the right`,
].filter(Boolean);
export const isGood = t => t.keep >= KEEP_NEED && t.hits <= SAFE_HITS;
export const keepRow = t => [`Keep each choice ${count(t.keep, 'step')}`, `${t.hits} of ${RUNS}`, `${t.ok} of ${RUNS}`];
const policyRow = (name, t) => [name, `${t.hits} of ${RUNS}`, `${t.ok} of ${RUNS}`];
const head = ['Policy', 'Hit the post', 'Reached the bench'];

export const WORDS = {
  alt: 'A workshop floor seen from above: a post in the middle between the start and a gold line at the far side, and the paths the robot hand takes round it or into it',
  chipPasses: (l, r) => `${l} left, ${r} right`,
  chipTraining: 'Training',
  chipHits: t => `${t.hits} of ${RUNS} hit the post`,
  post: 'post',
  open: {
    story: 'Station 5: the workshop',
    title: 'Two right answers',
    start: 'Start',
    body: 'A post stands between the hand and the long bench at the far wall. You can pass it on the left or on the right, and both are right. The robot knows how far along the workshop it is, but nothing sideways, so it cannot tell on its own which side it is on.',
    rules: [
      ['play', 'You show passes on the left and on the right.'],
      ['alert', 'A copy that averages the two answers aims at the post.'],
      ['flag', 'A copy that chooses one whole answer, and keeps to it, gets by.'],
    ],
  },
  avgTitle: 'Average of two answers',
  avgTask: (passes, tried) => {
    const need = needs(passes);
    return `Press Pass left and Pass right to show at least ${NEED_PASS} passes each way. Then press Train and run ${RUNS}, which trains the copy and sends it to the bench from ${RUNS} slightly different starts.${tried && need.length ? ` Still to show: ${need.join(' and ')}.` : ''}`;
  },
  left: 'Pass left',
  right: 'Pass right',
  runBtn: `Train and run ${RUNS}`,
  avgTale: t => `The copy that predicts the average action hit the post in ${t.hits} of ${RUNS} runs and reached the bench in ${t.ok}.`,
  avgMeans: 'Where the post stands, the left answer points up and the right answer points down. The average points straight ahead, and that is the one way that is wrong.',
  avgNext: `Press <b>Next</b>, then <b>Train and run ${RUNS}</b>. What happens when the copy picks one whole answer at every step?`,
  freshTitle: 'Choose one whole answer',
  freshTask: `Train different networks: two that each learn a whole action, one from the left passes and one from the right passes, and a third that learns how likely each is to be chosen from where the hand is. Each step the copy picks one of the two at random by that chance. Press Train and run ${RUNS}.`,
  freshTale: t => `Choosing again at every step, the copy hit the post in ${t.hits} of ${RUNS} runs. Each pick is a fresh draw by that chance, so the picks keep switching sides and cancel out, and the hand stays near the middle.`,
  freshMeans: 'Choosing one answer is not enough. If the choice is made fresh every step, the answers still cancel each other out.',
  freshNext: `Press <b>Next</b>, set the <b>Keep each choice</b> dial to ${KEEP_NEED} steps or more, then press <b>Run ${RUNS}</b>. Does keeping to a choice carry the hand past the post?`,
  keepTitle: 'Keep to the choice',
  keepLabel: n => `Keep each choice for ${count(n, 'step')}`,
  keepTask: last => `Now the copy keeps its choice for a number of steps before it picks again. Keep each choice for ${KEEP_NEED} steps or more and run ${RUNS}. Try a few smaller numbers too.${last && last.keep < KEEP_NEED ? ` Keeping for ${count(last.keep, 'step')} is not enough yet, so move the dial up to ${KEEP_NEED} or more.` : ''}`,
  keepBtn: `Run ${RUNS}`,
  keepTale: t => `Keeping each choice for ${count(t.keep, 'step')}, the copy hit the post in ${t.hits} of ${RUNS} runs and reached the bench in ${t.ok}.`,
  keepNext: 'Press <b>Next</b> to compare the three copies. Which of them avoided the post?',
  keepHead: head,
  keepMeans: 'A choice that is kept for a few steps only moves the hand a little, and the next pick can undo it. A choice kept until the hand is past the post carries it clear. The copy now commits to one side, as each of your passes did.',
  endTitle: 'Choose, then commit',
  endTale: 'The average of two good answers can be a bad one.',
  endRows: (avg, fresh, keep) => [policyRow('Average', avg), policyRow('Choose again every step', fresh), keepRow(keep)],
  endMeans: 'Modern policies do not average. They sample one whole answer, and they predict a short run of actions at a time, so that they keep to it.',
};
