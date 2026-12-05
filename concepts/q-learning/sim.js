// Lesson 16: the explorer learns Q-values on the dry hall with no arrows, 2 moves in 10 random. The seeded learner and the numbers the scenes print. Pure, no DOM.
import { NAMES, GAMMA, tile, f2 } from '../../games/maze/lesson-room.js';
import { stepEnv } from '../../games/maze/sim.js';
import { learner, argmax } from '../../games/maze/sampling.js';
import { floorOr } from '../../games/maze/planning.js';
import { ROOM } from '../mdp/sim.js';

export const arrowsOf = Q => floorOr(ROOM, s => (Q[s].some(x => x !== 0) ? argmax(Q[s]) : null));
export const DRY_ALT = `A wide hall of ${ROOM.nStates} tiles. The explorer stands at the lower left, the big chest is at the right end of the same row, and a row of four pits lies below the straight path.`;

// The first seed whose first walk reaches the chest in 14 moves or fewer, whose run holds a tidy random-move step, and whose arrows reach the chest in 5 moves.
const SEED = 53;
export const QL = learner(ROOM, SEED, false);

// The best value of the start tile on the dry floor, found with the rulebook by value iteration.
export const DRY_BEST = (() => {
  let V = Array(ROOM.nStates).fill(0);
  for (let i = 0; i < 200; i++) V = V.map((_, s) => (ROOM.cells[s] === '.' ? Math.max(...[0, 1, 2, 3].map(a => { const e = stepEnv(ROOM, s, a); return e.r + (e.done ? 0 : GAMMA * V[e.s2]); })) : 0));
  return V[ROOM.start];
})();

export const oddStep = u => `The explorer stepped ${NAMES[u.a]} from ${tile(u.s)} to ${tile(u.s2)}. Its next move there was a random one, ${NAMES[u.a2]}, into the pit below. That move was worth ${f2(u.taken)}. The best move on ${tile(u.s2)} was worth ${f2(u.best)}.`;
