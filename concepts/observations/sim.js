import { makeLab, makeSim, FELL, DT } from '../../worlds/outpost/index.js';
import { mulberry32, randn } from '../../engine/rng.js';
import { act } from '../continuous-actions/sim.js';

const SECONDS = 5, TICKS = SECONDS / DT, NEAR = .1, MAX_PULL = 5, PUSH = 30;
const ROUNDS = 40, TRIES = 32, KEPT = TRIES / 4, EPISODES = 4, SEED = 5;
const PULLS = [-5, -2.5, 0, 2.5, 5], PER_PULL = 6;
const PASS_TRIES = PULLS.length * PER_PULL;

export const POLICIES = ['four', 'pull', 'memory'];
export const NAMES = { four: 'Four readings', pull: 'Four readings and the true pull', memory: 'Four readings and a short memory' };

// shortcut: the memory is one leaky running total of the position error, forgetting 1 percent a step, so it spans about 2 seconds; a slower pull would need a longer one.
const brain = (id, W, guess) => {
  let total = 0;
  return s => {
    total = total * .99 + s.x * .02;
    return act(W, s, id === 'four' ? [] : id === 'pull' ? [guess] : [5 * total]);
  };
};

// One 5 second try on a floor that pulls with a steady force: a small lean, a 30 newton push of 0.1 seconds from either side after 1 to 2 seconds, then the policy.
// `guess` is the pull the true-pull policy is told, as a share of 5 newtons; it defaults to the real pull.
export const run = (id, W, sim, pull, seed, guess = pull / MAX_PULL) => {
  const r = mulberry32(seed), q = sim.s, think = brain(id, W, guess);
  sim.reset((r() - .5) * .1);
  const at = 100 + Math.floor(r() * 100), kick = (r() < .5 ? -1 : 1) * PUSH;
  let u = 0, n = 0, pay = 0;
  for (; n < TICKS; n++) {
    sim.push(1, pull + (n >= at && n < at + 10 ? kick : 0));
    if (n % 2 === 0) { u = think(q); pay += 1 - Math.min(1, Math.abs(q.x) / NEAR); }
    sim.tick(u);
    if (Math.abs(q.th) > FELL || Math.abs(q.x) > 3) break;
  }
  const up = n >= TICKS;
  return { pay, up, ok: up && Math.abs(q.x) < NEAR };
};

export const pass = (id, W, sim, guess) => {
  let ok = 0;
  for (const pull of PULLS) for (let i = 0; i < PER_PULL; i++) ok += run(id, W, sim, pull, 50000 + i, guess).ok;
  return Math.round(100 * ok / PASS_TRIES);
};

export const train = id => {
  const r = mulberry32(SEED), lab = makeLab();
  let m = [6, 10, 6, 6, ...(id === 'four' ? [] : [0])], g = 6;
  for (let round = 0; round < ROUNDS; round++) {
    const P = Array.from({ length: TRIES }, () => {
      const w = m.map(v => v + g * randn(r));
      let R = 0;
      for (let e = 0; e < EPISODES; e++) R += run(id, w, lab, MAX_PULL * (2 * mulberry32(3000 + round * EPISODES + e)() - 1), 1000 + round * EPISODES + e).pay;
      return { w, R };
    });
    const best = P.sort((a, b) => b.R - a.R).slice(0, KEPT).map(p => p.w), em = m.map((_, j) => best.reduce((a, w) => a + w[j], 0) / KEPT);
    m = m.map((v, j) => v + .6 * (em[j] - v));
    g = Math.max(.3, Math.sqrt(best.flatMap(w => w.map((v, j) => (v - em[j]) ** 2)).reduce((a, b) => a + b) / (m.length * KEPT)));
  }
  return m;
};

// shortcut: the yard has no sensor for the pull, so the true-pull policy is told 0; upgrade if a pull sensor is added.
export const yardPass = (mj, id, W) => pass(id, W, makeSim(mj), 0);

// The yard demo, one tick a step: the policy on a floor that pulls with MAX_PULL newtons and told there is no pull. step() returns true when the try ends.
export const yardDemo = (sim, id, W) => {
  const think = brain(id, W, 0);
  let u = 0, k = 0;
  return {
    get u() { return u; },
    step() {
      if (k % 2 === 0) u = think(sim.s);
      sim.push(1, MAX_PULL); sim.tick(u); k++;
      return Math.abs(sim.s.th) > FELL || k >= TICKS;
    },
  };
};

const pct = n => `${n} percent`;
const HEAD = ['What the policy sees', 'Where', 'Tries that ended on the mark'];
const rows = (tried, runs) => POLICIES.flatMap(id => ['lab', 'yard'].filter(where => tried.some(t => t.id === id && t.where === where)).map(where => [NAMES[id], where, pct(runs[id][where])]));
export const table = (tried, runs) => {
  const r = rows(tried, runs);
  return { head: HEAD, rows: r, win: r.findIndex(x => x[0] === NAMES.memory && x[1] === 'yard') };
};

export const WORDS = {
  alt: 'The robot on a marked strip on the training floor, on a floor that may pull it to one side',
  open: {
    story: 'Station 7: the training floor',
    title: 'What the robot may know',
    start: 'Start',
    body: 'The robot arrives with a reward that pays for staying on its mark. The lab can tell a policy anything, including a number no sensor on the real robot can read: how hard the floor pulls the robot to one side, as a tilted floor or a tugging cable would. You choose what the policy is allowed to see, train it in the lab, then run it in the yard.',
    rules: [
      ['play', `A policy is trained on floors that pull up to ${MAX_PULL} newtons either way.`],
      ['flag', `It must stand for ${SECONDS} seconds after a push and end within ${NEAR * 100} centimetres of its mark.`],
      ['alert', 'The yard has no sensor for the pull.'],
    ],
  },
  chipTrain: `Training: ${ROUNDS} rounds of ${TRIES} tries`,
  chipTest: `Testing: ${PASS_TRIES} tries on different pulls`,
  chipDemo: x => `Yard demo with a ${MAX_PULL} newton pull: ${Math.round(Math.abs(x) * 100)} cm from the mark`,
  chipPolicy: id => `Policy: ${NAMES[id]}`,
  train: 'Train', run: 'Run in the yard',
  seeLabel: 'What the policy sees',
  oneTitle: 'Train three policies in the lab',
  oneTask: `Choose what the policy sees and press Train. The lab then tries the policy ${PASS_TRIES} times on floors that pull different amounts. Do this for all three choices.`,
  oneTale: runs => `In the lab, the policy with four readings kept the robot on its mark on ${pct(runs.four.lab)} of tries. With the true pull added it did so on ${pct(runs.pull.lab)}. With a short memory added it did so on ${pct(runs.memory.lab)}.`,
  oneMeans: 'With only four readings the policy cannot tell a steady pull from a push, so it drifts off its mark. Knowing the pull, or having a memory of how far it has drifted, lets it lean against the pull.',
  oneNext: 'Press <b>Next</b>, choose a policy, then press <b>Run in the yard</b>. Do the three policies stay on their mark in the real world as well as in the lab?',
  twoTitle: 'Run them in the yard',
  twoTask: `The yard is the real world, and no sensor reads the pull. Choose a policy and press Run in the yard. The policy that was given the true pull is told there is no pull instead. Run all three.`,
  twoTale: runs => `In the yard, four readings kept the robot on its mark on ${pct(runs.four.yard)} of tries. The policy that was given the true pull, told there was none, managed ${pct(runs.pull.yard)}, against ${pct(runs.pull.lab)} in the lab. The short memory managed ${pct(runs.memory.yard)}.`,
  twoMeans: 'The true pull was the best thing to give the policy in the lab and the one thing the real robot cannot have. The memory is built from the robot\'s own readings, so the yard cannot take it away, and it works in both places.',
  twoNext: 'Press <b>Next</b> to see what each policy saw. Which one saw something the real robot cannot read?',
  threeTitle: 'What each policy saw',
  threeMeans: 'Give the policy only what real sensors give. A short history of readings stands in for what it cannot see: here the robot keeps a running total of how far it has been from its mark, and a steady pull makes that total grow until the policy leans against it.',
};
