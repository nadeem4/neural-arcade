// Lesson 12: policy iteration from the short path on the slippery 6 by 6 room, and the five step cards. Pure, no DOM.
import { NAMES, f2 } from '../../games/maze/lesson-room.js';
import { res, table } from '../../games/maze/step-cards.js';
import { worth, policyRounds, floorOr } from '../../games/maze/planning.js';
import { ROOM, PATHS } from '../mdp/sim.js';
import { CONVERGED, ARROWS_FINAL } from '../value-iteration/sim.js';

export { ROOM };

const START = ROOM.start;
export const SHORT = floorOr(ROOM, PATHS.short.arrow);
export const ROUNDS = policyRounds(ROOM, SHORT);

const [A, B, C] = ROUNDS;
const w = r => r.W[START].toFixed(2);

export const CARDS = [
  { title: 'Score the short path', body: () => '<p>Start with any policy. To score it, find the value of every tile when the explorer follows its arrows.</p>'
    + table(['Under the short path, the start tile is worth', w(A)]) + res('This step is called evaluate. Lesson 9 averaged 1,000 walks of this path on the slippery floor and got a little more, because 1,000 walks are only a sample and this number is exact.') },
  { title: 'Turn each arrow to the move with the best expected result', body: () => '<p>On each tile, look one step ahead with the new numbers, counting the slips. If another move is worth more, turn the arrow.</p>'
    + res(`The arrow on the start tile turns to ${NAMES[B.pol[START]]}. In all, ${A.turned.length} arrows turned. This step is called improve.`),
  sums: () => table(['On the start tile, Right is worth', worth(ROOM, A.W, START, 3).toFixed(2)], ['On the start tile, Up is worth', worth(ROOM, A.W, START, 0).toFixed(2)]) },
  { title: 'Score the new policy and turn again', body: () => '<p>The arrows changed, so the old numbers are out of date. Score the new policy, then look one step ahead again.</p>'
    + table(['Under the new policy, the start tile is worth', w(B)]) + res(`The second round turned only ${B.turned.length} arrows.`) },
  { title: 'Repeat until no arrow turns', body: () => '<p>Score the policy a third time and look one step ahead on every tile.</p>'
    + table(['Under this policy, the start tile is worth', w(C)]) + res('No arrow turned in round 3, so no move is better anywhere. This is the best policy.') },
  { title: 'Compare with value iteration', body: () => `<p>Value iteration made ${CONVERGED} sweeps before its numbers stopped moving. Its arrows were already final after sweep ${ARROWS_FINAL}.</p><p>Policy iteration watches the arrows, so it stops as soon as they stop. It took ${ROUNDS.length} rounds.</p>`
    + res(`Both methods give the start tile the same value, ${f2(C.W[START])}. A round costs more than a sweep, because scoring a policy takes many sweeps of its own.`) },
];
