// Lesson 14: the explorer walks the safe path of lesson 9 on the slippery floor and corrects a tile after every step. The four step cards. Pure, no DOM.
import { mulberry32 } from '../../engine/rng.js';
import { res, table, sums } from '../../games/maze/step-cards.js';
import { tdWalk, zeros, num } from '../../games/maze/sampling.js';
import { ROOM, PATHS } from '../mdp/sim.js';
import { VAL } from '../bellman-equation/sim.js';
import { MC } from '../monte-carlo/sim.js';

export { ROOM };

const START = ROOM.start, WALKS = 1000, arrow = PATHS.safe.arrow;
// The first seed whose first two walks both reach the treasure, walk 1 ending from tile 24 and walk 2 stepping from tile 23 to tile 24.
const SEED = 2;

const rng = mulberry32(SEED), V = zeros(ROOM.nStates);
const w1 = tdWalk(ROOM, arrow, V, rng), v1 = V.slice(), w2 = tdWalk(ROOM, arrow, V, rng), v2 = V.slice();
for (let i = 2; i < WALKS; i++) tdWalk(ROOM, arrow, V, rng);
export const TD = { w1, v1, w2, v2, v3: V, u1: w1.steps.at(-1).up, u2: w2.steps.findLast(c => c.from === 22 && c.s2 === 23).up };

const upRows = u => sums(['The target is the reward plus 0.9 times the next value.', `${num(u.r)} + 0.9 x ${num(u.next)} = ${num(u.target)}`], ['The value moves a tenth of the way to the target.', `${num(u.old)} + 0.1 x (${num(u.target)} - ${num(u.old)}) = ${num(u.now)}`]);

export const CARDS = [
  { title: 'Walk once', body: () => '<p>The explorer follows the arrows. After each step it looks at the reward it got and at the value of the tile it landed on.</p>'
    + '<p>The last step went from tile 24 onto the treasure. The reward was 9.9, which is 10 for the treasure less 0.1 for the step, and nothing comes after the treasure, so the next value is 0.</p>' + upRows(TD.u1)
    + res('Tile 24 moved a tenth of the way from 0 to 9.9. Every other tile on the walk paid a step and saw 0 ahead, so it dropped a little below 0.') },
  { title: 'Walk a second time', body: () => '<p>Tile 23 is one step before tile 24. On this walk the explorer steps from tile 23 onto a tile that already holds a number.</p>'
    + `<p>The step from tile 23 cost 0.1, and tile 24 was worth ${num(TD.u2.next)}.</p>` + upRows(TD.u2)
    + res('Tile 23 learned from the guess on tile 24. It did not wait for the treasure.') },
  { title: 'Walk 1,000 times', body: () => `<p>Each walk carries the numbers about one tile further back, and each step corrects them a little.</p><p>After 2 walks the treasure's value has only reached the last tiles before it, so the start tile holds only step costs. Lesson 13 used whole returns and had a number at once, ${num(MC.v2[START])}, on its own walks.</p>`
    + res('Every tile on the path has a value now, and the explorer only walked.'),
  sums: () => table(['The start tile after 2 walks is worth', num(TD.v2[START])], ['The start tile after 1,000 walks is worth', num(TD.v3[START])]) },
  { title: 'Check against the rulebook', body: () => `<p>Lesson 10 scored one tile with the odds in hand. Scoring this whole path the way lesson 12 does gives the start tile exactly ${num(VAL[START])}.</p>`
    + table(['With the rulebook, the start tile is worth', num(VAL[START])], ['From 1,000 walks, the start tile is worth', num(TD.v3[START])])
    + res('The two numbers are close. The explorer never saw the odds. They are not equal, because 1,000 walks are only a sample, and each new walk still nudges a value by a tenth of its surprise, so the numbers keep moving a little.') },
];
