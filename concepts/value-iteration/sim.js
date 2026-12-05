// Lesson 11: every sweep of the Bellman equation over the wet hall until the numbers settle. Pure, no DOM.
import { f2 } from '../../games/maze/lesson-room.js';
import { sweeps, gap, bestArrows, floorOr } from '../../games/maze/planning.js';
import { ROOM } from '../mdp/sim.js';

export const START = ROOM.start;
export const SWEEPS = sweeps(ROOM);
export const LAST = SWEEPS.length - 1;
export const REACH = SWEEPS.findIndex(V => V[START] > 0);
export const ARROWS = bestArrows(ROOM, SWEEPS[LAST]);
export const FINAL = SWEEPS.findIndex((_, k) => SWEEPS.slice(k).every(V => bestArrows(ROOM, V).every((m, s) => m === ARROWS[s])));
export const CAPS = [1, 2, REACH, LAST];

export const moved = k => gap(SWEEPS[k], SWEEPS[k - 1]);
export const numbers = k => floorOr(ROOM, s => f2(SWEEPS[k][s]));
export const front = k => (k ? ROOM.cells.flatMap((c, s) => (c === '.' && SWEEPS[k][s] > 0 && SWEEPS[k - 1][s] <= 0 ? [s] : [])) : []);
