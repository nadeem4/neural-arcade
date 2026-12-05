// What the explorer learns from walking the room without the rulebook: first-visit returns, temporal difference updates, tries of one move, Q-learning and SARSA. Pure, no DOM.
import { run, GAMMA, f2 } from './lesson-room.js';
import { stepEnv } from './sim.js';
import { mulberry32 } from '../../engine/rng.js';

export const ALPHA = 0.1;
const EPS = 0.2;
export const WALKS = 2000;

export const zeros = n => Array(n).fill(0);
// A number as a card prints it: two places, no trailing zeros.
export const num = v => String(Number(v.toFixed(2)));
// Value labels for the room: two places, nothing on a tile not yet seen.
export const labelsOf = v => v.map(x => (x == null ? null : f2(x)));
const slipRun = (map, pol, rng) => run(map, pol, { slip: true, rng, cap: 60 });

// One slippery walk along `pol`; `first[s]` is the discounted return from the first visit to tile s to the end.
export function mcWalk(map, pol, rng) {
  const w = slipRun(map, pol, rng);
  let g = 0;
  w.first = {};
  for (let i = w.steps.length - 1; i >= 0; i--) { g = w.steps[i].r + GAMMA * g; w.first[w.steps[i].from] = g; }
  return w;
}

export const mcAdd = (M, w) => { for (const k in w.first) { M.sum[k] += w.first[k]; M.cnt[k]++; } };
export const mcV = M => M.sum.map((t, s) => (M.cnt[s] ? t / M.cnt[s] : null));

// One slippery walk along `pol`. After the walk, each step moves V[s] a tenth of the way to reward + 0.9 x next value (a tile not yet seen counts 0); step.up records the update.
export function tdWalk(map, pol, V, rng) {
  const w = slipRun(map, pol, rng);
  for (const c of w.steps) {
    const old = V[c.s] ?? 0, next = c.outcome ? 0 : V[c.s2] ?? 0, target = c.r + GAMMA * next;
    V[c.s] = old + ALPHA * (target - old);
    c.up = { s: c.s, s2: c.s2, old, r: c.r, next, target, now: V[c.s] };
  }
  return w;
}

// Makes move `a` on tile `s` of the slippery floor, then follows `pol` to the end.
export function tryMove(map, pol, s, a, rng) {
  let first = true;
  return slipRun({ ...map, start: s }, x => (first ? ((first = false), a) : pol(x)), rng);
}

export const copyQ = Q => Q.map(m => m.slice());
export const argmax = xs => xs.indexOf(Math.max(...xs));

// One dry walk from the start. 2 moves in 10 are random. Q-learning aims at the best next move, SARSA at the move really made next; step.up records the update.
export function qWalk(map, Q, rng, sarsa) {
  const pick = s => {
    if (rng() < EPS) return { a: Math.floor(rng() * 4), rand: true };
    const m = Math.max(...Q[s]), ties = [0, 1, 2, 3].filter(a => Q[s][a] === m);
    return { a: ties[Math.floor(rng() * ties.length)], rand: false };
  };
  const steps = [];
  let s = map.start, p = pick(s);
  for (let i = 0; i < 100; i++) {
    const e = stepEnv(map, s, p.a), p2 = e.outcome ? null : pick(e.s2);
    const old = Q[s][p.a], best = e.outcome ? 0 : Math.max(...Q[e.s2]), taken = e.outcome ? 0 : Q[e.s2][p2.a];
    Q[s][p.a] = old + ALPHA * (e.r + GAMMA * (sarsa ? taken : best) - old);
    steps.push({ from: s, a: p.a, s2: e.s2, r: e.r, outcome: e.outcome, up: { s, a: p.a, s2: e.s2, old, r: e.r, best, taken, a2: p2 && p2.a, rand2: !!p2 && p2.rand, now: Q[s][p.a] } });
    if (e.outcome) break;
    s = e.s2; p = p2;
  }
  return { steps, outcome: steps.at(-1).outcome };
}

// The walk along the biggest move of every tile, from the start.
export function greedySteps(map, Q) {
  const steps = [];
  let s = map.start;
  for (let i = 0; i < 20; i++) {
    const a = argmax(Q[s]), e = stepEnv(map, s, a);
    steps.push({ from: s, a, s2: e.s2, r: e.r, outcome: e.outcome });
    if (e.outcome) break;
    s = e.s2;
  }
  return steps;
}

const r2 = v => Number(v.toFixed(2));
// A step whose printed sums come out the same when a learner redoes them from the rounded numbers on the card.
const tidy = u => [u.best, u.taken].every(x => num(u.r + GAMMA * r2(x)) === num(u.r + GAMMA * x)) && num(r2(u.old) + ALPHA * (r2(u.r + GAMMA * u.best) - r2(u.old))) === num(u.now);

// 2,000 walks from seed. Counts the falls and the reward of the last 1,000, keeps the tables after walk 1 and walk 200, and for Q-learning keeps the first tidy random-move step after walk 200.
export function learner(map, seed, sarsa) {
  const rng = mulberry32(seed), Q = Array.from({ length: map.nStates }, () => [0, 0, 0, 0]), L = { falls: 0, reward: 0 };
  for (let n = 1; n <= WALKS; n++) {
    const w = qWalk(map, Q, rng, sarsa);
    if (n === 1) { L.w1 = w; L.q1 = copyQ(Q); }
    if (n === 200) L.q200 = copyQ(Q);
    if (!sarsa && n > 200 && !L.odd) L.odd = w.steps.map(c => c.up).find(u => u.rand2 && u.best > 2 && u.best - u.taken > 3 && u.old > 1 && tidy(u));
    if (n > WALKS - 1000) { L.falls += w.outcome === 'pit'; L.reward += w.steps.reduce((t, c) => t + c.r, 0) / 1000; }
  }
  L.q = Q; L.path = greedySteps(map, Q);
  return L;
}
