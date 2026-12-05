// Lesson 15: every move on tile 26 tried 1,000 times on the wet floor, then every tile. Pure, no DOM.
import { mulberry32 } from '../../engine/rng.js';
import { tryMove, argmax } from '../../games/maze/sampling.js';
import { ROOM } from '../mdp/sim.js';
import { SAFE } from '../bellman-equation/sim.js';
import { TD } from '../td-learning/sim.js';

export { ROOM };
export const X = ROOM.start + 1, UPT = X - ROOM.nCols, RT = X + 1, LT = X - 1, TRIES = 1000, MOVES = [0, 3, 2, 1];
export const V = TD.v3, FLOORS = ROOM.cells.filter(c => c === '.').length;
const SEED = 7, arrow = s => SAFE[s];

// One stream: for each move in the order of MOVES one shown try, then its 1,000 tries; then every move on every tile.
const rng = mulberry32(SEED);
const avg = (s, a) => { let t = 0; for (let i = 0; i < TRIES; i++) t += tryMove(ROOM, arrow, s, a, rng).ret; return t / TRIES; };
export const DEMO = [], Q = [];
for (const a of MOVES) { DEMO[a] = tryMove(ROOM, arrow, X, a, rng); Q[a] = avg(X, a); }
export const ARROWS = ROOM.cells.map((c, s) => (c === '.' ? argmax([0, 1, 2, 3].map(a => avg(s, a))) : null));
export const BEST = argmax(Q), CHANGED = ARROWS.filter((m, s) => m !== null && m !== SAFE[s]).length;
