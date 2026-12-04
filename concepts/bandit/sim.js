// Lessons 3 and 4: three chests that pay a random amount of gold, and the two explorers that open them. No DOM.
// Lesson 4 reads its rooms and explorers from here.
import { mulberry32 } from '../../engine/rng.js';

export const KIND = { steady: { lo: 4, hi: 6 }, wild: { lo: 0, hi: 18 }, poor: { lo: 0, hi: 6 } };
export const MEAN = k => (KIND[k].lo + KIND[k].hi) / 2;
export const NAMES = ['Left', 'Middle', 'Right'];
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
const opens = n => `${n} ${n === 1 ? 'open' : 'opens'}`;

export const AXIS = '<div class="ch-axis"><span>0</span><span>6</span><span>12</span><span>18</span></div>';

// One dot per payout on a 0 to 18 line, a filled marker at the estimate and, once known, a hollow one at the true average.
export function strip(vals, mean, trueMean) {
  const x = v => +(4 + v / 18 * 92).toFixed(1), stack = {};
  const dots = vals.map(v => { const k = stack[v] = (stack[v] ?? -1) + 1; return `<circle cx="${x(v)}" cy="${29 - 5.5 * Math.min(k, 5)}" r="2.6"/>`; }).join('');
  const tri = (v, cls) => `<polygon class="${cls}" points="${x(v) - 3},39.5 ${x(v) + 3},39.5 ${x(v)},34.5"/>`;
  return `<svg class="ch-strip" viewBox="0 0 100 40" aria-hidden="true"><line x1="4" x2="96" y1="32" y2="32"/>${dots}${mean === null ? '' : tri(mean, 'ch-avg')}${trueMean === undefined ? '' : tri(trueMean, 'ch-true')}</svg>`;
}

// The line under a chest's Open button. `seen` is what each chest has paid; marked adds the true averages (scene 4).
export function info(seen, i, { strips, marked, kinds }) {
  const a = seen[i];
  if (!a.length) return 'Not opened yet';
  if (!strips) return `Paid ${a.join(' then ')}`;
  return `${strip(a, avg(a), marked ? MEAN(kinds[i]) : undefined)}${AXIS}${opens(a.length)}, estimate ${f1(avg(a))}`;
}

export function firstTale(seen) {
  const f = seen.map(a => a[0]), hi = f.indexOf(Math.max(...f)), lo = f.indexOf(Math.min(...f));
  return `Left paid ${f[0]}, Middle paid ${f[1]} and Right paid ${f[2]}. The ${NAMES[hi]} chest looks like the best chest, and the ${NAMES[lo]} chest looks like the worst chest in the room.`;
}

export const againTale = seen => `The Middle chest paid ${seen[1][0]} and then ${seen[1][1]}. It is the same chest, and the two payouts are far apart. Its estimate is the average of what it has paid so far.`;

export const againSum = seen => `<p class="ms-eqline">(${seen[1][0]} + ${seen[1][1]}) / 2 = ${f1(avg(seen[1].slice(0, 2)))}</p>`;

export const tenTale = earned => `You spent all ${KEYS} keys and collected ${earned} gold. On each strip, look at how far apart the dots are.`;

export function realTale(seen, kinds) {
  const off = seen.map((a, i) => Math.abs(avg(a) - MEAN(kinds[i]))), w = off.indexOf(Math.max(...off)), n = seen[w].length, mean = MEAN(kinds[w]);
  return `Your estimate for the ${NAMES[w]} chest is furthest off. You estimated ${f1(avg(seen[w]))}, but it really pays ${mean} on average, and you opened it ${n === 1 ? 'only once' : n + ' times'}.${mean === 9 && n > 1 ? ' Its payouts are spread the widest in the room, so it needs more opens than the other chests before its estimate settles.' : ''}`;
}

export const realTable = (seen, kinds) => `<table class="ms-table"><tbody>${NAMES.map((n, i) => `<tr><th scope="row">${n}</th><td>Pays ${MEAN(kinds[i])} on average. Your estimate is ${f1(avg(seen[i]))}, from ${opens(seen[i].length)}.</td></tr>`).join('')}</tbody></table>`;
