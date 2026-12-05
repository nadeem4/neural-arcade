// Lesson 18: three weights learned from two clues in the cavern, read from the recorded run. Pure, no DOM.
import runs from '../../games/maze/cavern-runs.js';
import { CAVERN, CFLOOR, CHEST, glowOf, clues, valueOf, lands, toChest, CLUE_WALKS } from '../../games/maze/cavern.js';
import { f2 } from '../../games/maze/lesson-room.js';
import { argmax } from '../../games/maze/sampling.js';
import { ROOM } from '../mdp/sim.js';

export { CAVERN, CFLOOR, CHEST, CLUE_WALKS, glowOf, lands };
export const D = runs.fa;
export const START = CAVERN.start;
export const HALL_Q = ROOM.cells.filter(c => c === '.').length * 4;
export const CAV_Q = CFLOOR.length * 4;

// The first tile the explorer never stood on, and the four moves from it.
export const X = D.fresh[0];
const EX = [0, 1, 2, 3].map(a => ({ a, f: clues(X, a), q: valueOf(D.w, X, a) }));
export const TOP = EX[argmax(EX.map(e => e.q))];

export const glowLabels = () => CAVERN.cells.map((c, s) => (c === '.' ? f2(glowOf(s)) : null));
export const arrows = () => CAVERN.cells.map((c, s) => (c === '.' ? D.act[s] : null));
export const startSteps = toChest(START);
