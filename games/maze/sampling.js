// What the explorer learns from walking the slippery room without the rulebook: first-visit returns, temporal difference updates, tries of one move. Pure, no DOM.
import { stepEnv } from './sim.js';
import { run, GAMMA, SIDE, SLIP } from './lesson-room.js';

const ALPHA = 0.1;

export const zeros = n => Array(n).fill(0);
// A number as a card prints it: two places, no trailing zeros.
export const num = v => String(Number(v.toFixed(2)));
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
export const mcV = M => M.sum.map((t, s) => (M.cnt[s] ? t / M.cnt[s] : 0));

// One slippery walk along `pol`. After the walk, each step moves V[from] a tenth of the way to reward + 0.9 x next value; step.up records the update.
export function tdWalk(map, pol, V, rng) {
  const w = slipRun(map, pol, rng);
  for (const c of w.steps) {
    const old = V[c.from], next = c.outcome ? 0 : V[c.s2], target = c.r + GAMMA * next;
    V[c.from] = old + ALPHA * (target - old);
    c.up = { s: c.from, old, r: c.r, next, target, now: V[c.from] };
  }
  return w;
}

// Makes move `a` on tile `s` of the slippery floor, then follows `pol` to the end.
export function tryMove(map, pol, s, a, rng) {
  const steps = [];
  let ret = 0, k = 1;
  for (let i = 0; i < 60; i++) {
    const m = rng() < SLIP ? SIDE[a][rng() < 0.5 ? 0 : 1] : a, e = stepEnv(map, s, m);
    steps.push({ from: s, a: m, s2: e.s2, r: e.r, outcome: e.outcome });
    ret += k * e.r; k *= GAMMA;
    if (e.outcome) break;
    s = e.s2; a = pol(s);
  }
  return { steps, ret };
}
