// Lesson 13: the explorer walks the safe path of lesson 9 on the slippery floor 1,000 times and averages the returns. The four step cards. Pure, no DOM.
import { mulberry32 } from '../../engine/rng.js';
import { res, table, sums } from '../../games/maze/step-cards.js';
import { mcWalk, mcAdd, mcV, zeros, num } from '../../games/maze/sampling.js';
import { ROOM, PATHS } from '../mdp/sim.js';
import { VAL } from '../bellman-equation/sim.js';

export { ROOM };

const START = ROOM.start, WALKS = 1000, arrow = PATHS.safe.arrow;
// The first seed whose walk 1 takes 9 steps or fewer and whose walk 2 is longer, both reaching the treasure.
const SEED = 1;

const rng = mulberry32(SEED), M = { sum: zeros(ROOM.nStates), cnt: zeros(ROOM.nStates) };
const w1 = mcWalk(ROOM, arrow, rng), w2 = mcWalk(ROOM, arrow, rng);
mcAdd(M, w1); const v1 = mcV(M);
mcAdd(M, w2); const v2 = mcV(M);
for (let i = 2; i < WALKS; i++) mcAdd(M, mcWalk(ROOM, arrow, rng));
export const MC = { w1, w2, v1, v2, v3: mcV(M) };

export const CARDS = [
  { title: 'Walk once', body: () => `<p>The walk took ${w1.steps.length} steps and ended on the treasure. Only now can the explorer work out the return from each tile it passed, the way lesson 6 did.</p>`
    + res(`After one walk the start tile is worth ${num(v1[START])}. Nothing was learned until the walk ended.`),
  sums: () => table(['The return from the last tile before the treasure is', '9.9'], [`The return from the start tile, ${w1.steps.length} steps from the treasure, is`, num(w1.ret)]) },
  { title: 'Walk a second time', body: () => `<p>This walk slipped more. It took ${w2.steps.length} steps, so its return from the start tile is smaller: ${num(w2.ret)}.</p>`
    + sums(['The value of the start tile is the average of the two returns.', `(${num(w1.ret)} + ${num(w2.ret)}) / 2 = ${num(v2[START])}`])
    + res('Two walks gave two different returns. The value is their average.') },
  { title: 'Walk 1,000 times', body: () => '<p>Every walk adds one more return to the average of each tile it passed.</p>'
    + res('Lucky walks and unlucky walks cancel out. The average stops moving.'),
  sums: () => table(['The start tile after 2 walks is worth', num(v2[START])], ['The start tile after 1,000 walks is worth', num(MC.v3[START])]) },
  { title: 'Check against the rulebook', body: () => `<p>Lesson 10 scored one tile with the odds in hand. Scoring this whole path the way lesson 12 does gives the start tile exactly ${num(VAL[START])}. Compare it.</p>`
    + table(['With the rulebook, the start tile is worth', num(VAL[START])], ['From 1,000 walks, the start tile is worth', num(MC.v3[START])])
    + res('The two numbers are close. The explorer never saw the odds. They are not equal, because 1,000 walks are only a sample, and another batch would land a little differently.') },
];
