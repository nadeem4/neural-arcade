// Lesson 21: the explorer that keeps a number on every tile as well as its odds, the surprise that corrects both, the seeded walks and the lines the scenes print. No DOM; importing it loads the temple world through lesson 20's sim, which reads matchMedia.
import { mulberry32 } from '../../engine/rng.js';
import { sample } from '../../engine/reinforce.js';
import { stepEnv } from '../../games/maze/sim.js';
import { GAMMA, NAMES, f1, f2 } from '../../games/maze/lesson-room.js';
import { CHAMBER, START, SMALL, BIG } from '../state/sim.js';
import { RATE, CAP, GOLD, makeOdds, oddsAt, walk, pct } from '../policy-gradient/sim.js';

export const SEEDS = { one: 5, scatter: 4, numbersOnly: 9 };
export const WALKS = 300;
const UP = 0;

export const makeNums = () => CHAMBER.cells.map(() => 0);
export const makeExplorer = seed => ({ theta: makeOdds(), V: makeNums(), rand: mulberry32(seed), walks: 0, bad: null });
export const signed = n => (n > 0.05 ? '+' : '') + f1(n);
export const labels = V => V.map((v, s) => (CHAMBER.cells[s] === '.' ? f1(v) : null));

const goldOf = outcome => (outcome ? GOLD[outcome] : 0);

// One step from tile s, learned at once: the surprise corrects the tile's number and the arrow just used.
export function stepAC(x, s) {
  const p = oddsAt(x.theta, s), a = sample(p, x.rand);
  const { s2, outcome } = stepEnv(CHAMBER, s, a);
  const gold = goldOf(outcome), next = outcome ? 0 : x.V[s2], was = x.V[s], surprise = gold + GAMMA * next - was;
  x.V[s] += RATE * surprise;
  p.forEach((pk, k) => { x.theta[s][k] += RATE * surprise * ((k === a) - pk); });
  const u = { s, a, s2, outcome, gold, next, was, now: x.V[s], surprise, odd: p[a], odd2: oddsAt(x.theta, s)[a] };
  if (!x.bad && isBad(u)) x.bad = u;
  return u;
}

const dist = (s, t) => Math.abs(Math.floor(s / CHAMBER.nCols) - Math.floor(t / CHAMBER.nCols)) + Math.abs(s % CHAMBER.nCols - t % CHAMBER.nCols);
const nearest = s => Math.min(dist(s, SMALL), dist(s, BIG));
// A step that cost gold: the explorer fell into the pit, or walked farther from the nearest chest, and did worse than its tile expected.
export const isBad = u => u.surprise < -0.5 && u.s2 !== START && (u.outcome === 'pit' || nearest(u.s2) > nearest(u.s));

export function walkAC(x) {
  let s = START;
  const steps = [];
  for (let t = 0; t < CAP; t++) {
    const u = stepAC(x, s);
    steps.push(u);
    s = u.s2;
    if (u.outcome) break;
  }
  x.walks++;
  return { steps, end: s, outcome: steps.at(-1).outcome };
}

// Tile numbers of an explorer that walked 50 times with equal arrows and learned only its numbers.
export function numbersOnly() {
  const V = makeNums(), flat = makeOdds(), rand = mulberry32(SEEDS.numbersOnly);
  for (let i = 0; i < 50; i++) walk(flat, rand).steps.forEach(c => { V[c.s] += RATE * (goldOf(c.outcome) + GAMMA * (c.outcome ? 0 : V[c.s2]) - V[c.s]); });
  return V;
}

// 300 walks with equal arrows. For each, the change each rule asks of the Up arrow on the start tile.
export function spread(V = numbersOnly()) {
  const flat = makeOdds(), rand = mulberry32(SEEDS.scatter), old = [], now = [];
  for (let i = 0; i < WALKS; i++) {
    const w = walk(flat, rand), c = w.steps[0], k = (c.a === UP) - 0.25;
    old.push(RATE * w.gold * GAMMA ** (w.steps.length - 1) * k);
    now.push(RATE * (goldOf(c.outcome) + GAMMA * (c.outcome ? 0 : V[c.s2]) - V[START]) * k);
  }
  return { old, now };
}
export const mean = xs => xs.reduce((a, b) => a + b) / xs.length;
export const range = xs => Math.max(...xs) - Math.min(...xs);

const times = n => (n === 1 ? 'once' : `${n} times`);
const where = u => (u.outcome === 'pit' ? 'the pit' : u.outcome ? `the ${u.outcome} chest` : `tile ${u.s2 + 1}`);

export const sumLine = u => `<p class="st-line">Surprise = gold + 0.9 x next tile - this tile</p><p class="st-line">${signed(u.surprise)} = ${f1(u.gold)} + 0.9 x ${f1(u.next)} - ${f1(u.was)}</p>`;
const changed = u => [['The number on the lit tile', f1(u.was), f1(u.now)], [`The arrow ${NAMES[u.a]} on the lit tile`, pct(u.odd), pct(u.odd2)]];

// Scene 1
export const stepLine = u => {
  if (!u) return 'Every number is 0. The explorer expects nothing from any tile.';
  return Math.abs(u.surprise) < 0.05 ? `The explorer stepped ${NAMES[u.a]}. It expected nothing and found nothing, so there was no surprise and nothing changed.` : `The explorer stepped ${NAMES[u.a]} into ${where(u)}.`;
};
export const oneTale = steps => {
  const u = steps.at(-1);
  return `The explorer took ${steps.length} steps. The first ${steps.length - 1} were no surprise at all. The last one found ${u.gold} gold on a tile that expected ${f1(u.was)}, so the surprise was ${signed(u.surprise)}.`;
};
export const oneRows = u => changed(u);

// Scene 2
export const manyTale = V => `The start tile now expects ${f1(V[START])} gold, although no chest is next to it. A step onto a tile with a number is a good surprise by itself, so its arrow grows at once. The explorer no longer waits for the end of a walk to learn.`;
export const manyRows = V => [['Next to the small chest', f1(V[SMALL + CHAMBER.nCols])], ['The start', f1(V[START])], ['The lowest number on any tile', f1(Math.min(...V.filter((_, s) => CHAMBER.cells[s] === '.')))]];

// Scene 3
export const badTale = u => `The explorer stood on the lit tile, which expected ${f1(u.was)} gold at that moment. It stepped ${NAMES[u.a]}${u.outcome === 'pit' ? ' into the pit and found 0 gold' : `, away from the chest, onto a tile that expected ${f1(u.next)} and found no gold there`}. That was worse than expected, so the surprise was ${signed(u.surprise)}.`;
export const badRows = u => changed(u);

// Scene 4
export const spreadTale = ({ old, now }) => `Lesson 20 gave answers from ${f2(Math.min(...old))} to ${f2(Math.max(...old))}, because each answer depends on everything that happened later in the walk. This lesson gave answers from ${f2(Math.min(...now))} to ${f2(Math.max(...now))}, because each answer depends only on the first step and two tile numbers.`;
export const spreadRows = ({ old, now }) => [['Lesson 20', old], ['This lesson', now]].map(([n, xs]) => [n, f2(Math.min(...xs)), f2(Math.max(...xs)), f2(mean(xs))]);

export const AXIS = [-0.6, 1.4];
const PX = v => 20 + (v - AXIS[0]) / (AXIS[1] - AXIS[0]) * 360;
export function stripSvg(xs, cap) {
  const lo = Math.min(...xs), hi = Math.max(...xs);
  return `<figure><svg class="st-curve" viewBox="0 0 400 76" role="img" aria-label="${cap}: ${xs.length} answers from ${f2(lo)} to ${f2(hi)}.">${xs.map((v, i) => `<circle class="st-gold" cx="${PX(v).toFixed(1)}" cy="${8 + i % 12 * 4}" r="2.5" opacity=".6"/>`).join('')}<line class="st-axis" x1="${PX(0)}" y1="2" x2="${PX(0)}" y2="60" stroke-dasharray="3 3"/><g>${[-0.4, 0, 0.4, 0.8, 1.2].map(v => `<text x="${PX(v)}" y="73" text-anchor="middle">${v ? f2(v) : '0'}</text>`).join('')}</g></svg><figcaption>${cap}: from <b>${f2(lo)}</b> to <b>${f2(hi)}</b>.</figcaption></figure>`;
}
export const stripsHtml = ({ old, now }) => `<div class="st-crowd">${stripSvg(old, 'Lesson 20, judged by the whole walk')}${stripSvg(now, 'This lesson, judged by the first step')}</div>`;
