// Lesson 8: value spread back from the chests on the tiled chamber, the walk that follows the biggest numbers, and the lines the scenes print. Pure, no DOM.
import { stepEnv, REWARD } from '../../games/maze/sim.js';
import { run, f1, f2, tile, NAMES, GAMMA } from '../../games/maze/lesson-room.js';
import { CHAMBER, START, BIG, SMALL } from '../state/sim.js';
import { tilesWord } from '../policy/sim.js';

const MOVES = [0, 1, 2, 3];
const cap = t => t[0].toUpperCase() + t.slice(1);

// A tile has a number once one of its moves reaches a chest or a tile that has one; its number is its best move's reward plus the discount times the next number.
// Tiles with no number yet are null. Pit moves count only once a tile has a number.
function sweep(V) {
  return V.map((_, s) => {
    if (CHAMBER.cells[s] !== '.') return null;
    let best = -Infinity, known = false;
    for (const m of MOVES) {
      const o = stepEnv(CHAMBER, s, m);
      if (o.s2 === s) continue;
      const v = o.done ? o.r : V[o.s2] === null ? null : o.r + GAMMA * V[o.s2];
      if (v === null) continue;
      if (!o.done || o.outcome !== 'pit') known = true;
      best = Math.max(best, v);
    }
    return known ? best : null;
  });
}

// Every sweep from none-known to none-changing; the last entry equals the one before it.
function spread() {
  const all = [Array(CHAMBER.nStates).fill(null)];
  for (;;) {
    const next = sweep(all.at(-1));
    all.push(next);
    if (next.every((v, s) => v === all.at(-2)[s])) return all;
  }
}
export const SP = spread();
export const LAST = SP.length - 1;
export const CAPS = [1, 2, LAST];
export const V = SP[LAST];

// One arrow per floor tile: the lowest move whose reward plus discounted next number is within rounding of the top.
const worth = (s, m) => { const o = stepEnv(CHAMBER, s, m); return o.r + (o.done ? 0 : GAMMA * V[o.s2]); };
export const POL = CHAMBER.cells.map((c, s) => (c === '.' ? MOVES.find(m => worth(s, m) > Math.max(...MOVES.map(k => worth(s, k))) - 1e-9) : null));
export const GREEDY = run(CHAMBER, s => POL[s]);

export const labelsAt = k => SP[k].map(v => (v === null ? null : f2(v)));
export const changed = k => SP[k].map((v, s) => (v !== null && v !== SP[k - 1][s] ? s : -1)).filter(s => s >= 0);

function best(prev, s) {
  const o = MOVES.map(a => ({ a, ...stepEnv(CHAMBER, s, a) })).filter(x => x.s2 !== s && (x.done ? x.outcome !== 'pit' : prev[x.s2] !== null));
  return o.reduce((b, x) => { const v = x.done ? x.r : x.r + GAMMA * prev[x.s2]; return !b || v > b.v ? { v, x } : b; }, null);
}
const sumLine = (k, s) => {
  const { v, x } = best(SP[k - 1], s);
  const sum = x.done ? `${REWARD[x.outcome]} \u2212 ${f1(-REWARD.step)}` : `${f1(x.r)} + ${GAMMA} \u00d7 ${f2(SP[k - 1][x.s2])}`;
  return `<p><b>${cap(tile(s))}</b>, move ${NAMES[x.a]}: ${sum} = ${f2(v)}.</p>`;
};
export const sumsAt = k => changed(k).map(s => sumLine(k, s)).join('');

const nextTo = (s, t) => MOVES.some(m => { const n = stepEnv(CHAMBER, s, m).s2; return n === t && n !== s; });
export const nextToSmall = changed(1).filter(s => nextTo(s, SMALL));
export const passes = GREEDY.steps.find(c => !c.outcome && nextTo(c.s2, SMALL));
const signed = terms => terms.map((t, i) => (i ? (t < 0 ? ` \u2212 ${f2(-t)}` : ` + ${f2(t)}`) : f2(t))).join('');
export const walkSum = r => signed(r.steps.map((c, k) => c.r * GAMMA ** k));

export const FLOORS = CHAMBER.cells.flatMap((c, s) => (c === '.' && s !== START ? [s] : []));
export const checkWalk = t => run(CHAMBER, s => POL[s], { from: t });
export const checkRows = checks => checks.map(c => [cap(tile(c.from)), f2(V[c.from]), f2(c.r.ret)]);

export const tales = {
  first: () => `${cap(tilesWord(changed(1)))} now have numbers, each from the best chest one move away.`,
  second: () => `${cap(tilesWord(changed(2)))} gained numbers this time.`,
  third: () => `Press ${LAST} changed nothing, so the numbers had settled. The start tile, ${tile(START)}, has the number ${f2(V[START])}. The tile beside the small chest, ${tile(nextToSmall[0])}, first showed ${f2(SP[1][nextToSmall[0]])}, then rose to ${f2(V[nextToSmall[0]])} once the big chest's number reached it.`,
  walk: () => `The explorer walked through ${tilesWord(GREEDY.steps.map(c => c.s2))}. It passed beside the small chest on ${tile(passes.s2)} and did not step on it.`,
  checks: checks => `On ${tilesWord(checks.map(c => c.from))} the number matched the gold of the walk every time.`,
};
