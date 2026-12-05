// Lesson 17: the same dry hall and random moves, with SARSA's update, against lesson 16's learner. The seeded learner and the numbers the scenes print. Pure, no DOM.
import { stepEnv } from '../../games/maze/sim.js';
import { GAMMA } from '../../games/maze/lesson-room.js';
import { learner, ALPHA } from '../../games/maze/sampling.js';
import { ROOM } from '../mdp/sim.js';
import { QL } from '../q-learning/sim.js';

// The first seed whose arrows reach the chest one row above the pits, with fewer falls and a bigger average reward than lesson 16.
const SEED = 1;
export const SA = learner(ROOM, SEED, true);

// One walk with a random move in it: Right from the start, then a random Down into the pit.
export const FALL = [[ROOM.start, 3], [ROOM.start + 1, 1]].map(([s, a]) => ({ s, a, ...stepEnv(ROOM, s, a) }));

// The random-move step of lesson 16 again, with the target aimed at the move really made next.
const odd = QL.odd;
export const SARSA_TARGET = odd.r + GAMMA * odd.taken;
export const SARSA_NOW = odd.old + ALPHA * (SARSA_TARGET - odd.old);
