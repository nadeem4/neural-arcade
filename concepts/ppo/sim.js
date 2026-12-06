// Lesson 22: ten walks used again and again, with and without a band on how far an arrow may be pushed, the seeded explorer and the lines the scenes print. No DOM; importing it loads the temple world through lesson 20's sim, which reads matchMedia.
import { mulberry32 } from '../../engine/rng.js';
import { stepEnv } from '../../games/maze/sim.js';
import { GAMMA, NAMES, f1 } from '../../games/maze/lesson-room.js';
import { ALPHA, zeros } from '../../games/maze/sampling.js';
import { CHAMBER, START } from '../state/sim.js';
import { CAP, GOLD, makeOdds, oddsAt, walk, pct } from '../policy-gradient/sim.js';

export const SEEDS = { one: 2 };
export const STEP = 1, BAND = 0.2, USES = 4, WALKS = 10, ROUNDS = 40;
export const RATES = [0.1, 0.3, 1, 3];
export const SIZES = ['Tiny', 'Small', 'Big', 'Huge'];
export const STUCK = 0.5, EXPLORERS = 200;

// Ten walks with the arrows as they are now. Each step keeps how much better the rest of the walk went than its tile expected (better) and how often its move was chosen then (was).
export function tenWalks(theta, V, rand) {
  const steps = [];
  for (let i = 0; i < WALKS; i++) {
    const w = walk(theta, rand), n = w.steps.length;
    w.steps.forEach(({ s, a }, t) => {
      const got = w.gold * GAMMA ** (n - 1 - t);
      steps.push({ s, a, got, better: got - V[s], was: oddsAt(theta, s)[a] });
    });
  }
  for (const x of steps) V[x.s] += ALPHA * (x.got - V[x.s]);
  return steps;
}

// Whether the band stops this step: its move is already more than the band away from where it was, in the direction the step pushes.
export const blocked = (x, ratio, band) => band > 0 && ((x.better > 0 && ratio > 1 + band) || (x.better < 0 && ratio < 1 - band));

export function learnOnce(theta, steps, rate, band = 0) {
  const push = makeOdds();
  for (const x of steps) {
    const p = oddsAt(theta, x.s), ratio = p[x.a] / x.was;
    if (blocked(x, ratio, band)) continue;
    p.forEach((pk, k) => { push[x.s][k] += x.better * ratio * ((k === x.a) - pk); });
  }
  theta.forEach((row, s) => row.forEach((_, k) => { row[k] += rate * push[s][k] / WALKS; }));
}

// The gold one walk from the start is worth on average with these arrows, worked out exactly.
export function startWorth(theta) {
  let v = zeros(CHAMBER.nStates);
  for (let t = 0; t < CAP; t++) {
    v = v.map((_, s) => (CHAMBER.cells[s] !== '.' ? 0 : oddsAt(theta, s).reduce((sum, p, a) => {
      const { s2, outcome } = stepEnv(CHAMBER, s, a);
      return sum + p * (outcome ? GOLD[outcome] : GAMMA * v[s2]);
    }, 0)));
  }
  return v[START];
}

// One explorer: ROUNDS rounds of ten walks, each used `passes` times. Returns its average gold per walk at the end.
export function explorer(seed, rate, passes, band) {
  const theta = makeOdds(), V = zeros(CHAMBER.nStates), rand = mulberry32(seed);
  for (let round = 0; round < ROUNDS; round++) {
    const steps = tenWalks(theta, V, rand);
    for (let i = 0; i < passes; i++) learnOnce(theta, steps, rate, band);
  }
  return startWorth(theta);
}

const UP = 0, EVEN = 1 / NAMES.length;
const EDGE = [EVEN * (1 - BAND), EVEN * (1 + BAND)].map(pct);

// The explorer of scenes 1 to 3: ten walks made with equal arrows, kept to be used again. `log` holds the start tile's odds before the first use and after each.
export function makeLearner() {
  const theta = makeOdds(), V = zeros(CHAMBER.nStates), steps = tenWalks(theta, V, mulberry32(SEEDS.one));
  return { theta, V, steps, uses: 0, log: [oddsAt(theta, START)] };
}
export function use(L, band) {
  learnOnce(L.theta, L.steps, STEP, band);
  L.uses++;
  L.log.push(oddsAt(L.theta, START));
}

const times = n => (n === 1 ? 'use' : 'uses');
export const up = (L, i = L.uses) => pct(L.log[i][UP]);
export const logRows = (L, n = L.uses) => L.log.slice(0, n + 1).map((p, i) => [i ? `After use ${i}` : 'When the walks were made', ...p.map(pct)]);
export const LOG_HEAD = ['Start tile', ...NAMES];
export const countLine = L => `Up on the start tile is ${up(L)} after ${L.uses} ${times(L.uses)}.`;

// Scene 1
export const oneLive = `Every arrow is ${pct(EVEN)}.`;
export const oneTale = L => `On the start tile the Up arrow grew from ${up(L, 0)} to ${up(L, 1)}. In lessons 20 and 21 the explorer would now forget these ten walks and walk again.`;

// Scene 2
export const againTale = L => `Up on the start tile is now ${up(L)}. The explorer will try any other move there only ${pct(1 - L.log[L.uses][UP])} of the time. All of this came from ten walks made with equal arrows. Those walks showed that Up was better than a move picked at ${pct(EVEN)}. They cannot show that Up deserves ${up(L)}.`;

// Scene 3
// The moves other than Up that the ten walks took on the start tile and that did better than expected: their steps keep pushing under the band.
export const risers = L => NAMES.filter((_, a) => a !== UP && L.steps.some(x => x.s === START && x.a === a && x.better > 0));
export const heldLive = L => `${countLine(L)} The band around ${pct(EVEN)} runs from ${EDGE[0]} to ${EDGE[1]}.`;
export const heldTale = (held, free) => `After the first use Up was at ${up(held, 1)}, already above the band of ${EDGE[0]} to ${EDGE[1]}. So the steps that chose Up and did better than expected stopped pushing, while the start tile steps that chose ${risers(held).join(' and ')} also did better than expected and went on pushing their own arrows up, so Up fell back to ${up(held)}. Without the band it ended at ${up(free)}. In this one try the bolder explorer is ahead: its walks are now worth ${f1(startWorth(free.theta))} gold on average, and this one's are worth ${f1(startWorth(held.theta))}. One try proves little, so the next scene counts many.`;

// Scene 4
const cell = r => `${f1(r.gold)}${r.stuck ? `, ${r.stuck} stuck` : ''}`;
export const runsRows = runs => runs.map(([a, b], i) => [SIZES[i], cell(a), cell(b)]);
const atStep = RATES.indexOf(STEP);
const golds = (runs, k) => runs.map(r => r[k].gold);
export const runsTale = runs => `With the tiny and small steps the band cost gold: ${f1(runs[0][0].gold)} fell to ${f1(runs[0][1].gold)} and ${f1(runs[1][0].gold)} fell to ${f1(runs[1][1].gold)}. With the big step ${runs[2][0].stuck} of ${EXPLORERS} explorers got stuck without the band and ${runs[2][1].stuck} with it, and with the huge step ${runs[3][0].stuck} got stuck without it and ${runs[3][1].stuck} with it. With the band the four averages lie between ${f1(Math.min(...golds(runs, 1)))} and ${f1(Math.max(...golds(runs, 1)))}. Without it they run from ${f1(Math.min(...golds(runs, 0)))} to ${f1(Math.max(...golds(runs, 0)))}. With the ${SIZES[atStep].toLowerCase()} step, the one scenes 1 to 3 used, the band also raised the average from ${f1(runs[atStep][0].gold)} to ${f1(runs[atStep][1].gold)} gold.`;
export function barsHtml(runs) {
  const y = v => 110 - v * 20;
  const bars = runs.map(([a, b], i) => `<rect class="st-bar" x="${30 + i * 92}" y="${y(a.gold)}" width="30" height="${a.gold * 20}" rx="3"/><rect class="st-gold" x="${64 + i * 92}" y="${y(b.gold)}" width="30" height="${b.gold * 20}" rx="3"/><text x="${62 + i * 92}" y="130" text-anchor="middle">${SIZES[i]}</text>`).join('');
  return `<div class="st-crowd"><figure><svg class="st-curve" viewBox="0 0 400 140" role="img" aria-label="Average gold per walk for four step sizes. Without the band: ${golds(runs, 0).map(f1).join(', ')}. With the band: ${golds(runs, 1).map(f1).join(', ')}.">${bars}<line class="st-axis" x1="20" y1="110" x2="390" y2="110"/></svg><figcaption>Average gold per walk after ${ROUNDS * WALKS} walks. Grey is without the band and gold is with it.</figcaption></figure></div>`;
}
