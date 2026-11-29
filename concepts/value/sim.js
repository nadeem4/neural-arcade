// Lesson 8: value spread back from the treasure on the 4 by 4 room, and the lines it says. Pure, no DOM.
import { stepEnv } from '../../games/maze/sim.js';
import { run, GAMMA } from '../../games/maze/lesson-room.js';
import { ROOM } from '../state/sim.js';

export { ROOM };
export const f2 = v => v.toFixed(2).replace('-', '−');

const MOVES = [0, 1, 2, 3];
const worth = (V, s, a) => { const e = stepEnv(ROOM, s, a); return e.r + (e.done ? 0 : GAMMA * V[e.s2]); };

// One sweep: every floor tile takes the best move's step cost plus the discounted value of the tile it reaches.
export const sweep = V => V.map((_, s) => (ROOM.cells[s] === '.' ? Math.max(...MOVES.map(a => worth(V, s, a))) : 0));

// Ties go to the lowest move, so the walk is always the same.
export const bestWalk = V => run(ROOM, s => MOVES.map(a => [worth(V, s, a), a]).sort((x, y) => y[0] - x[0])[0][1]);

export function saySweep(V, presses) {
  if (V[ROOM.start] > 0) return `The value has reached the start tile: ${f2(V[ROOM.start])}. That is the return of the best walk from here, and nobody walked it. Press Walk the best way to check.`;
  if (presses === 1) return 'The two tiles beside the treasure know their value now: one step, then the treasure, is 9.9.';
  return `${V.filter(v => v > 0).length} tiles have a value. Each new one is a step cost plus 0.9 times the value next to it.`;
}

export const sayBest = ret => `The walk earned a return of ${f2(ret)}, the same number the start tile showed. The value told you before the explorer moved.`;
