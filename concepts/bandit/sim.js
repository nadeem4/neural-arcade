// Lessons 3 and 4: three chests that pay a random amount of gold, and the two explorers that open them. No DOM.
// Lesson 4 reads its rooms and explorers from here.
import { mulberry32 } from '../../engine/rng.js';
import { ROOMS } from '../../worlds/temple/rooms.js';

export const KIND = { steady: { lo: 4, hi: 6 }, wild: { lo: 0, hi: 18 }, poor: { lo: 0, hi: 6 } };
export const MEAN = k => (KIND[k].lo + KIND[k].hi) / 2;
export const NAMES = ROOMS['chest-room'].names;
export const SEED = 40;
export const KEYS = 10;

// One stream per chest, so the n-th payout of a chest never depends on the order of opens.
export function makeRoom(seed, kinds) {
  const rngs = kinds.map((_, i) => mulberry32(seed * 3 + i)), seen = kinds.map(() => []);
  return {
    kinds,
    open(i, n) {
      while (seen[i].length <= n) { const { lo, hi } = KIND[kinds[i]]; seen[i].push(lo + Math.floor(rngs[i]() * (hi - lo + 1))); }
      return seen[i][n];
    },
  };
}

export const room3 = seed => makeRoom(seed, ['steady', 'wild', 'poor']);

export function room4(seed) {
  const rng = mulberry32(seed + 7777), kinds = ['steady', 'wild', 'poor'];
  for (let i = 2; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  return makeRoom(seed, kinds);
}

export const avg = a => a.reduce((t, x) => t + x, 0) / a.length;

// How a key was chosen: 'try' (each chest once), 'best' (highest estimate so far), 'random'.
export function explore(room, keys, eps, seed) {
  const rng = mulberry32(seed + 4242), pays = [[], [], []], picks = [], best = [];
  let gold = 0;
  for (let k = 0; k < keys; k++) {
    const est = pays.map(p => (p.length ? avg(p) : 0)), top = est.indexOf(Math.max(...est));
    let i, how;
    if (k < 3) { i = k; how = 'try'; } else if (rng() < eps) { i = Math.floor(rng() * 3); how = 'random'; } else { i = top; how = 'best'; }
    const p = room.open(i, pays[i].length);
    pays[i].push(p); gold += p; picks.push({ i, p, how });
    const e2 = pays.map(x => (x.length ? avg(x) : 0)); best.push(e2.indexOf(Math.max(...e2)));
  }
  return { picks, pays, gold, best, counts: pays.map(p => p.length), final: best.at(-1) };
}

// The key after which the final best chest was the best chest for good.
export const settledAt = run => { let k = run.best.length; while (k > 0 && run.best[k - 1] === run.final) k--; return k + 1; };

export const f1 = v => v.toFixed(1);
export const opens = n => `${n} ${n === 1 ? 'open' : 'opens'}`;
export const total = s => s.flat().reduce((t, x) => t + x, 0);
export const MORE = 100;
// The chests Watch instead opens, scene by scene.
export const AUTO = [[0, 1, 2], [1], [1, 1, 1, 0, 1, 2, 1, 0, 1, 1]];

// One dot per payout on a 0 to 18 line, a filled marker at the estimate and, once known, a hollow one at the true average.
export function strip(vals, mean, trueMean) {
  const x = v => +(4 + v / 18 * 92).toFixed(1), stack = {};
  const dots = vals.map(v => { const k = stack[v] = (stack[v] ?? -1) + 1; return `<circle cx="${x(v)}" cy="${29 - 5.5 * Math.min(k, 5)}" r="2.6"/>`; }).join('');
  const tri = (v, cls) => `<polygon class="${cls}" points="${x(v) - 3},39.5 ${x(v) + 3},39.5 ${x(v)},34.5"/>`;
  return `<svg class="ch-strip" viewBox="0 0 100 40" aria-hidden="true"><line x1="4" x2="96" y1="32" y2="32"/>${dots}${tri(mean, 'ch-avg')}${trueMean === undefined ? '' : tri(trueMean, 'ch-true')}</svg>`;
}

export function firstTale(s) {
  const f = s.map(a => a[0]), hi = f.indexOf(Math.max(...f)), lo = f.indexOf(Math.min(...f));
  return `Left paid ${f[0]}, Middle paid ${f[1]} and Right paid ${f[2]}. The ${NAMES[hi]} chest looks like the best one, and the ${NAMES[lo]} chest looks like the worst.`;
}

export const againTale = s => `The same chest paid ${s[1][0]} and then ${s[1][1]}. Your estimate of what it is worth is the average of what it has paid so far.`;
export const againEq = s => `(${s[1][0]} + ${s[1][1]}) / 2 = ${f1(avg(s[1].slice(0, 2)))}`;
export const tenTale = gold => `You spent all ${KEYS} keys and collected ${gold} gold. On each card, look at how far apart the dots are.`;

export function realPre(s, kinds) {
  const m = kinds.map(MEAN), off = s.map((a, i) => Math.abs(avg(a) - m[i])), w = off.indexOf(Math.max(...off));
  return `The white lines show what each chest really pays on average: ${m[0]}, ${m[1]} and ${m[2]}. Your estimate for the ${NAMES[w]} chest is furthest off. You estimated ${f1(avg(s[w]))} from ${opens(s[w].length)}, but it really pays ${m[w]}.`
    + `${kinds[w] === 'wild' && s[w].length > 1 ? ' Its payouts are spread the widest in the room, so its estimate needs more opens before it settles.' : ''}`;
}

// The largest distance of an estimate from its white line, rounded up to a tenth, so every estimate lies within it.
export const gap = (s, kinds) => Math.max(0.1, Math.ceil(Math.max(...s.map((a, i) => Math.abs(avg(a) - MEAN(kinds[i])))) * 10 - 1e-9) / 10);

export const realTale = (s, kinds) => `After ${MORE} more opens of each chest, every estimate is within ${f1(gap(s, kinds))} of its white line. The Middle chest paid nothing on its first open, and it is the best chest in the room.`;
