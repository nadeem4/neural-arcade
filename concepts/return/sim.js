// Lesson 6: the two walks on the near-or-far room, and the lines the explorer says. Pure, no DOM.
import { loadMap } from '../../games/maze/sim.js';
import { run } from '../../games/maze/lesson-room.js';

export const f2 = v => v.toFixed(2).replace('-', '−');
export const ROOM = loadMap('near-or-far');

const MOVE = { near: 3, far: 0 };

export const walkTo = (which, g) => run(ROOM, () => MOVE[which], { g });

export const resultLine = (which, g, r) => `At discount ${g}, the walk to the ${which} treasure took ${r.steps.length} steps. The return was ${f2(r.ret)}.`;

// `near` and `far` are the returns already walked at this discount, or null.
export function sayWalk({ which, g, r, near, far }) {
  if (near == null || far == null) return `The walk to the ${which} treasure took ${r.steps.length} steps, and its return is ${f2(r.ret)}. Now walk to the other one.`;
  const win = near > far ? 'near' : 'far';
  return `With discount ${g}, the ${win} treasure gives the larger return: ${f2(Math.max(near, far))} against ${f2(Math.min(near, far))}.`
    + (win === 'near' ? ' The rewards did not change. Only the discount did, and the choice flipped.' : ' Now set the discount to 0.5 and walk both again.');
}
