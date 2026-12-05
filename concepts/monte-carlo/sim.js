// Lesson 13: the explorer walks the safe arrows of lesson 9 on the wet hall and averages the returns. The walks and the sums the scenes print. Pure, no DOM.
import { mulberry32 } from '../../engine/rng.js';
import { GAMMA, f1, f2 } from '../../games/maze/lesson-room.js';
import { REWARD } from '../../games/maze/sim.js';
import { mcWalk, mcAdd, mcV, zeros } from '../../games/maze/sampling.js';
import { ROOM, PATHS } from '../mdp/sim.js';

export const START = ROOM.start, BIG = ROOM.cells.indexOf('T'), MANY = 1000;
export const arrow = PATHS.safe.arrow;
// The first seed whose walk 1 takes 9 moves or fewer and whose walk 2 is longer, both reaching the chest.
const SEED = 1;

const rng = mulberry32(SEED), M = { sum: zeros(ROOM.nStates), cnt: zeros(ROOM.nStates) };
const w1 = mcWalk(ROOM, arrow, rng), w2 = mcWalk(ROOM, arrow, rng);
mcAdd(M, w1); const v1 = mcV(M);
mcAdd(M, w2); const v2 = mcV(M);
for (let i = 2; i < MANY; i++) mcAdd(M, mcWalk(ROOM, arrow, rng));
export const MC = { w1, w2, v1, v2, v3: mcV(M) };

// Three more walks for the third scene to play; they do not change the numbers above.
export const flash = () => { const r = mulberry32(99); return Array.from({ length: 3 }, () => mcWalk(ROOM, arrow, r)); };

export const returnLines = (moves, ret) => {
  const chest = f2(REWARD.big * GAMMA ** (moves - 1)), oil = f2(1 - GAMMA ** moves);
  return [
    `Chest: ${REWARD.big} \u00d7 ${GAMMA}<sup>${moves - 1}</sup> = ${chest}`,
    `Oil: ${f1(-REWARD.step)} \u00d7 (1 + ${GAMMA} + \u2026 + ${GAMMA}<sup>${moves - 1}</sup>) = ${oil}`,
    `Return: ${chest} \u2212 ${oil} = ${f2(ret)}`,
  ];
};
