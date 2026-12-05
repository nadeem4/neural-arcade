// Lesson 8: value spread back from the treasure on the 4 by 4 room, and the five step cards. Pure, no DOM.
import { stepEnv } from '../../games/maze/sim.js';
import { run, GAMMA, f2 } from '../../games/maze/lesson-room.js';
import { res, table } from '../../games/maze/step-cards.js';
import { makeRoom } from '../../games/maze/lesson-room.js';

export const ROOM = makeRoom(['...T', '....', '....', 'S..P']);

const MOVES = [0, 1, 2, 3];
const worth = (V, s, a) => { const e = stepEnv(ROOM, s, a); return e.r + (e.done ? 0 : GAMMA * V[e.s2]); };

// One sweep: every floor tile takes the best move's step cost plus the discounted value of the tile it reaches.
const sweep = V => V.map((_, s) => (ROOM.cells[s] === '.' ? Math.max(...MOVES.map(a => worth(V, s, a))) : 0));

export function valuesAfter(n) {
  let V = Array(ROOM.nStates).fill(0);
  while (n--) V = sweep(V);
  return V;
}

// Sweeps shown after 0 to 5 finished steps.
export const PRESSES = [0, 1, 2, 3, 6, 6];

// Ties go to the lowest move, so the walk is always the same.
export const bestWalk = V => run(ROOM, s => MOVES.map(a => [worth(V, s, a), a]).sort((x, y) => y[0] - x[0])[0][1]);

const V6 = valuesAfter(6), BEST = bestWalk(V6), START = V6[ROOM.start];
export const BEST_STEPS = BEST.steps;

export const CARDS = [
  { title: 'Spread the value one step', body: () => '<p>Value starts at the treasure. One step from it, the explorer pays a step and gets the treasure.</p>'
    + table(['A tile one step from the treasure is worth', '-0.1 + 10 = 9.9']) + res('The two tiles beside the treasure know their value now.') },
  { title: 'Spread the value a second step', body: () => '<p>The next tile pays a step and gets 0.9 times the value beside it.</p>'
    + table(['A tile two steps away is worth', `-0.1 + 0.9 x 9.9 = ${V6[1].toFixed(2)}`]) + res('Each new tile needs only the value of the tile next to it.') },
  { title: 'Spread the value a third step', body: () => '<p>The same sum runs one tile further back.</p>'
    + table(['A tile three steps away is worth', `-0.1 + 0.9 x ${V6[1].toFixed(2)} = ${V6[0].toFixed(2)}`]) + res('One step moves the numbers exactly one tile further from the treasure.') },
  { title: 'Spread until the start tile has a value', body: () => '<p>Three more steps reach the start tile.</p>'
    + table(['The start tile, six steps away, is worth', `-0.1 + 0.9 x ${V6[BEST.steps[0].s2].toFixed(2)} = ${START.toFixed(2)}`]) + res(`The start tile is worth ${f2(START)}. That is the return of the best walk, and nobody walked it.`) },
  { title: 'Check by walking the best way', body: () => '<p>On each tile the explorer takes the move where the reward for the step plus 0.9 times the value of the next tile is largest.</p>'
    + res(`The walk earned a return of ${f2(BEST.ret)}, the same number the start tile showed.`) },
];
