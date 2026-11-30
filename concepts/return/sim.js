// Lesson 6: the two walks on the near-or-far room, and the lines the explorer says. Pure, no DOM.
import { loadMap } from '../../games/maze/sim.js';
import { mathHtml } from '../../assets/tracks/math.js';
import { run, f2, scoreTable } from '../../games/maze/lesson-room.js';

export const ROOM = loadMap('near-or-far');

const MOVE = { near: 3, far: 0 };

export const walkTo = (which, g) => run(ROOM, () => MOVE[which], { g });

const SUM = { '1near': '-0.1 + 2.9', '1far': '4 x -0.1 + 9.9', '0.5near': '-0.1 + 0.5 x 2.9', '0.5far': '-0.19 + 0.5^4 x 9.9' };

export const sumHtml = (which, g, ret) => `The ${which} walk at discount ${g} earns ${mathHtml(`${SUM[g + which]} = ${ret.toFixed(2)}`)}`;

// `seen` holds the returns walked so far, keyed by discount then 'near' or 'far' (such as '1near').
export function returnTable(seen) {
  const cell = (d, w) => {
    const v = seen[d + w], other = seen[d + (w === 'near' ? 'far' : 'near')];
    return v == null ? 'Not walked yet' : f2(v) + (other != null && v > other ? ' (larger)' : '');
  };
  return scoreTable(['Return', 'Near treasure', 'Far treasure'], [1, 0.5].map(d => [`At discount ${d}`, cell(d, 'near'), cell(d, 'far')]));
}

// `near` and `far` are the returns already walked at this discount, or null.
export function sayWalk({ which, g, r, near, far }) {
  if (near == null || far == null) return `The walk to the ${which} treasure took ${r.steps.length} steps, and its return is ${f2(r.ret)}. Now walk to the other one.`;
  const win = near > far ? 'near' : 'far';
  return `At discount ${g}, the ${win} treasure gives the larger return: ${f2(Math.max(near, far))} against ${f2(Math.min(near, far))}.`
    + (win === 'near' ? ' The rewards did not change. Only the discount did, and the choice flipped.' : ' Now set the discount to 0.5 and walk to both again.');
}
