// Lesson 14: the explorer walks the safe arrows of lesson 9 on the wet hall and corrects a tile after every step. The walks and the sums the scenes print. Pure, no DOM.
import { mulberry32 } from '../../engine/rng.js';
import { GAMMA, f2 } from '../../games/maze/lesson-room.js';
import { tdWalk, ALPHA } from '../../games/maze/sampling.js';
import { ROOM } from '../mdp/sim.js';
import { MANY, arrow } from '../monte-carlo/sim.js';

// The first seed whose first two walks reach the chest in 10 and 12 moves or fewer, and whose walk 2 steps from one tile onto another that already holds a number above 0.
const SEED = 4;

const rng = mulberry32(SEED), V = Array(ROOM.nStates).fill(null);
const w1 = tdWalk(ROOM, arrow, V, rng), v1 = V.slice(), w2 = tdWalk(ROOM, arrow, V, rng), v2 = V.slice();
const u2 = w2.steps.findLast(c => !c.outcome && c.up.next > 0 && c.s !== c.s2).up;
for (let i = 2; i < MANY; i++) tdWalk(ROOM, arrow, V, rng);
export const TD = { w1, v1, w2, v2, v3: V, u1: w1.steps.at(-1).up, u2 };

// Three more walks for the third scene to play, from the numbers after walk 2; they do not change the numbers above.
export const flash = () => { const r = mulberry32(98), W = v2.slice(); return Array.from({ length: 3 }, () => tdWalk(ROOM, arrow, W, r)); };

const par = v => (v < 0 ? `(${f2(v)})` : f2(v));
export const targetCells = u => [['Target', f2(u.target)], '=', ['Reward', f2(u.r)], '+', ['Discount', String(GAMMA)], '\u00d7', ['Next value', f2(u.next)]];
export const nudgeLine = u => `${f2(u.old)} + ${ALPHA} \u00d7 (${f2(u.target)} \u2212 ${par(u.old)}) = ${f2(u.now)}`;
