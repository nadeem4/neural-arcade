// Lesson 12: policy iteration from the short path on the wet hall, set beside the sweeps of lesson 11. Pure, no DOM.
import { policyRounds, floorOr } from '../../games/maze/planning.js';
import { ROOM, PATHS } from '../mdp/sim.js';
import { SWEEPS, ARROWS } from '../value-iteration/sim.js';

export const START = ROOM.start;
const SHORT = floorOr(ROOM, PATHS.short.arrow);
export const ROUNDS = policyRounds(ROOM, SHORT);
export const LASTROUND = ROUNDS.length - 1;
export const CAPS = [1, 2, Math.min(4, 2 * ROUNDS.length), 2 * ROUNDS.length];
export const SWEEPS_USED = SWEEPS.length - 1;
export const DIFFER = ARROWS.filter((m, s) => m !== ROUNDS[LASTROUND].pol[s]).length;
export const AGAIN = ROUNDS[1] ? ROUNDS[1].turned.filter(s => ROUNDS[0].turned.includes(s)) : [];
