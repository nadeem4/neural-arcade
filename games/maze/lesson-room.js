// What the maze lessons share: a room from rows, the four move names, number formats and the walker. No DOM.
import { stepEnv } from './sim.js';

export const NAMES = ['Up', 'Down', 'Left', 'Right'];
export const GAMMA = 0.9;
export const SIDE = [[2, 3], [2, 3], [0, 1], [0, 1]];
export const SLIP = 0.2;

export function makeRoom(rows) {
  const flat = rows.join('');
  return { id: 'room', rows, nRows: rows.length, nCols: rows[0].length, nStates: flat.length, start: flat.indexOf('S'), cells: Array.from(flat, c => (c === 'S' ? '.' : c)) };
}

export const tile = s => 'tile ' + (s + 1);
const fixed = (v, d) => v.toFixed(d).replace('-', '\u2212');
export const f1 = v => fixed(v, 1);
export const f2 = v => fixed(v, 2);

// Follows `pol` (state to action) from `from`. Ends on treasure, pit, a state seen before ('loop'), or the cap.
// With slip, a move turns to a side when `rng() < SLIP`, and then `rng() < 0.5` picks the side.
export function run(map, pol, { from = map.start, g = GAMMA, slip = false, rng = Math.random, cap = 40 } = {}) {
  let s = from, ret = 0, k = 1, outcome = null;
  const steps = [], seen = new Set([s]);
  while (!outcome) {
    let a = pol(s);
    if (a == null) { outcome = 'loop'; break; }
    if (slip && rng() < SLIP) a = SIDE[a][rng() < 0.5 ? 0 : 1];
    const res = stepEnv(map, s, a);
    steps.push({ from: s, s, a, s2: res.s2, r: res.r, outcome: res.outcome });
    ret += k * res.r; k *= g; s = res.s2;
    outcome = res.outcome || (steps.length >= cap ? 'cap' : !slip && seen.has(s) ? 'loop' : null);
    seen.add(s);
  }
  return { steps, ret, outcome };
}

// The inside of a `.ms-table`: a header row, then one row per [label, ...cells].
export const scoreTable = (head, rows) => `<thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([label, ...cells]) => `<tr><th scope="row">${label}</th>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>`;
