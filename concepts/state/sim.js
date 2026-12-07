// Lesson 5: the tiled chamber, the best move on every tile, and the lines the scenes print. Pure, no DOM.
import { stepEnv } from '../../games/maze/sim.js';
import { makeRoom, NAMES, tile, f1 } from '../../games/maze/lesson-room.js';
import { ROOMS } from '../../worlds/temple/rooms.js';

export const CHAMBER = makeRoom(ROOMS.chamber.rows);
export const START = CHAMBER.start;
const at = ch => CHAMBER.cells.indexOf(ch);
export const BIG = at('T'), SMALL = at('N'), PIT = at('P');
export const LOST = PIT - 1;
export const TOUR = [LOST, BIG - 1, SMALL + CHAMBER.nCols];
export const CHEST_WORD = ['zero', 'one', 'two', 'three'][CHAMBER.cells.filter(c => c === 'T' || c === 'N').length];
export const LAYOUT_ALT = `The explorer stands on ${tile(START)}, the big chest is on ${tile(BIG)}, the small chest is on ${tile(SMALL)} and a pit is on ${tile(PIT)}.`;
export const ALT = `A tiled chamber of ${CHAMBER.nStates} numbered tiles. ${LAYOUT_ALT}`;

const MOVES = [0, 1, 2, 3];
const RIGHT = 3;
export const step = (s, a) => ({ s, a, ...stepEnv(CHAMBER, s, a) });

// With no discount the best move on a tile is its best reward plus the best number next door; `best` lists every move within rounding of the top, `pol` takes the lowest.
function solve() {
  let V = CHAMBER.cells.map(() => 0);
  for (let i = 0; i < 60; i++) {
    V = V.map((_, s) => {
      if (CHAMBER.cells[s] !== '.') return 0;
      return Math.max(...MOVES.map(m => { const o = stepEnv(CHAMBER, s, m); return o.r + (o.done ? 0 : V[o.s2]); }));
    });
  }
  const best = CHAMBER.cells.map((c, s) => {
    if (c !== '.') return null;
    const q = MOVES.map(m => { const o = stepEnv(CHAMBER, s, m); return o.r + (o.done ? 0 : V[o.s2]); });
    return MOVES.filter(m => q[m] > Math.max(...q) - 1e-9);
  });
  return { V, best, pol: best.map(b => (b ? b[0] : null)) };
}
export const PLAIN = solve();

const chestWord = o => (o === 'pit' ? 'the pit' : `the ${o} chest`);
export const words = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const bestNames = s => PLAIN.best[s].map(m => NAMES[m]).join(' or ');

export const where = o => (o.outcome ? `reaches ${chestWord(o.outcome)}` : o.s2 === o.s ? `bumps the wall and stays on ${tile(o.s)}` : `lands on ${tile(o.s2)}`);

const why = t => {
  const b = PLAIN.pol[t], o = stepEnv(CHAMBER, t, b), into = k => MOVES.find(m => stepEnv(CHAMBER, t, m).outcome === k);
  const head = o.outcome ? `${NAMES[b]} steps onto ${chestWord(o.outcome)} for ${f1(o.r)} gold.` : `${NAMES[b]} keeps the way open to the big chest.`;
  const pit = into('pit'), small = into('small');
  return `${head}${pit === undefined ? '' : ` ${NAMES[pit]} would drop the explorer into the pit and lose ${f1(-stepEnv(CHAMBER, t, pit).r)} gold.`}${small === undefined || o.outcome === 'small' ? '' : ` ${NAMES[small]} reaches the small chest, but for only ${f1(stepEnv(CHAMBER, t, small).r)} gold.`}`;
};
export const tourLine = t => `<p><b>On ${tile(t)}</b> the best move is ${NAMES[PLAIN.pol[t]]}. ${why(t)}</p>`;

export const rightLine = c => `On ${tile(c.s)}, ${NAMES[RIGHT]} cost ${f1(-c.r)} gold.`;
export const sameMoveTale = steps => {
  const fine = steps.filter(c => !c.outcome), bad = steps.at(-1);
  return `The same move, ${NAMES[RIGHT]}, was fine on ${fine.length > 1 ? 'tiles' : 'tile'} ${words(fine.map(c => c.s + 1))}: each press cost ${f1(-fine[0].r)} gold of lantern oil. On ${tile(bad.s)} it dropped the explorer into the pit and cost ${f1(-bad.r)} gold.`;
};
export const walkTale = (steps, reward) => `You sent the explorer ${steps.map(c => NAMES[c.a]).join(', ')}. It reached the ${steps.at(-1).outcome} chest on ${tile(steps.at(-1).s2)} and collected ${f1(reward)} gold.`;

// One arrow per tile along the shortest walk to `chest`, never stepping on another chest or the pit; ties go to the lowest move.
export function toward(chest) {
  const next = (s, m) => stepEnv(CHAMBER, s, m).s2, floor = t => CHAMBER.cells[t] === '.';
  const dist = Array(CHAMBER.nStates).fill(Infinity), queue = [];
  for (const m of MOVES) { const t = next(chest, m); if (t !== chest && floor(t)) { dist[t] = 1; queue.push(t); } }
  for (const s of queue) for (const m of MOVES) { const t = next(s, m); if (t !== s && floor(t) && dist[t] === Infinity) { dist[t] = dist[s] + 1; queue.push(t); } }
  return CHAMBER.cells.map((c, s) => {
    if (c !== '.') return null;
    let best = [Infinity, null];
    for (const m of MOVES) { const t = next(s, m), d = t === chest ? 0 : t !== s && floor(t) ? dist[t] : Infinity; if (d < best[0]) best = [d, m]; }
    return best[1];
  });
}
