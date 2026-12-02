// Lesson 11: value iteration on the slippery 6 by 6 room, and the five step cards. Pure, no DOM.
import { mulberry32 } from '../../engine/rng.js';
import { run, f2 } from '../../games/maze/lesson-room.js';
import { res, table } from '../../games/maze/step-cards.js';
import { sweep, bestArrows } from '../../games/maze/planning.js';
import { ROOM, PATHS } from '../mdp/sim.js';

export { ROOM };

export const START = ROOM.start;
export const SWEEPS = [Array(ROOM.nStates).fill(0)];
export const moved = n => Math.max(...SWEEPS[n].map((v, s) => Math.abs(v - SWEEPS[n - 1][s])));
do SWEEPS.push(sweep(ROOM, SWEEPS.at(-1))); while (moved(SWEEPS.length - 1) >= 0.001);

export const FIRST_POSITIVE = SWEEPS.findIndex(V => V[START] > 0);
export const CONVERGED = SWEEPS.length - 1;
export const BEST = bestArrows(ROOM, SWEEPS[CONVERGED]);
const OFF_SAFE = BEST.filter((a, s) => a != null && a !== PATHS.safe.arrow(s)).length;
const arrows = SWEEPS.map(V => bestArrows(ROOM, V).join());
export const ARROWS_FINAL = arrows.findLastIndex(a => a !== arrows[CONVERGED]) + 1;

// The first seeded slippery walk of the best arrows that reaches the treasure, so the picture is always the same.
export function bestWalk() {
  let seed = 1, r;
  while ((r = run(ROOM, s => BEST[s], { slip: true, rng: mulberry32(seed), cap: 60 })).outcome !== 'big') seed++;
  return r;
}

// Sweeps shown after 0 to 5 finished steps.
export const PRESSES = [0, 1, 2, FIRST_POSITIVE, CONVERGED, CONVERGED];

const at = (n, s = START) => SWEEPS[n][s].toFixed(2);

export const CARDS = [
  { title: 'Sweep the room once', body: () => '<p>Every tile starts at 0. On each tile, look one step ahead with all four moves and keep the best one.</p>'
    + res('After one sweep, only the tiles beside the treasure know something useful.'),
  sums: () => table(['Tile 24 is above the treasure. Down reaches the treasure 8 times in 10.', `0.8 x 9.9 - 0.2 x 0.1 = ${at(1, 23)}`], ['A tile far from the treasure sees only the cost of one step.', '-0.1']) },
  { title: 'Sweep a second time', body: () => '<p>The same rule runs again. Now the tiles beside the treasure hold a number, so their neighbours can use it.</p>'
    + table(['Tile 18, two steps from the treasure, is now worth', at(2, 17)]) + res("One sweep moves the treasure's value about one tile further.") },
  { title: 'Sweep until the start tile has a value', body: () => '<p>The start tile is far from the treasure, and the tiles beside the pits stay low, so it waits.</p>'
    + res(`The start tile is worth more than 0 for the first time after sweep ${FIRST_POSITIVE}.`),
  sums: () => table([`The start tile after sweep ${FIRST_POSITIVE - 1} is worth`, at(FIRST_POSITIVE - 1)], [`The start tile after sweep ${FIRST_POSITIVE} is worth`, at(FIRST_POSITIVE)]) },
  { title: 'Sweep until the numbers stop moving', body: () => '<p>The first numbers are rough, because they were built on rough neighbours. Each sweep corrects them a little less.</p>'
    + res(`After sweep ${CONVERGED} the values have converged. The start tile is worth ${f2(SWEEPS[CONVERGED][START])}. That is a little more than the safe path of lesson 9 earns, because the best arrows differ from the safe path on ${OFF_SAFE} tiles.`),
  sums: () => table(['The largest change in sweep 10 is', moved(10).toFixed(2)], ['The largest change in sweep 15 is', moved(15).toFixed(2)], [`The largest change in sweep ${CONVERGED} is less than`, '0.001']) },
  { title: 'Read the best move from the numbers', body: () => '<p>On each tile, the arrow points to the move that is worth the most one step ahead.</p>'
    + res('The arrows step away from the pits first, then go to the treasure. Nobody walked to find this path. The numbers gave it.') },
];
