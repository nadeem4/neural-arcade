// Lesson 17: the same dry floor and random moves, with SARSA's update, against lesson 16's learner. The four step cards. Pure, no DOM.
import { GAMMA } from '../../games/maze/lesson-room.js';
import { res, table, sums } from '../../games/maze/step-cards.js';
import { learner, num, WALKS } from '../../games/maze/sampling.js';
import { ROOM } from '../mdp/sim.js';
import { QL, many, oddStep } from '../q-learning/sim.js';

// The first seed whose arrows reach the treasure along the row above the pits, not right beside them.
const SEED = 1;
export const SA = learner(ROOM, SEED, true);

export const beside = steps => steps.some(c => ROOM.cells[c.from + ROOM.nCols] === 'P');
const where = L => (beside(L.path) ? 'right beside the pits' : 'one row away from the pits');

const odd = QL.odd;

export const CARDS = [
  { title: 'Count the falls', body: () => '<p>The arrows of lesson 16 never step into a pit. The random moves do.</p>'
    + table(['In its last 1,000 walks, the explorer of lesson 16 fell into a pit this many times', String(QL.falls)], ['Its rewards for one walk, added up with no discount, came on average to', num(QL.reward)])
    + res('The path is the best one only for an explorer that never makes a random move. This explorer still does.') },
  { title: 'Change one thing in the update', body: () => `<p>Take the step from lesson 16 again. ${oddStep(odd)}</p>`
    + sums(['Q-learning aims at the best next move.', `${num(odd.r)} + 0.9 x ${num(odd.best)} = ${num(odd.r + GAMMA * odd.best)}`], ['SARSA aims at the move really made next.', `${num(odd.r)} + 0.9 x ${num(odd.taken)} = ${num(odd.r + GAMMA * odd.taken)}`])
    + res('SARSA lets the random move count. A tile beside the pits now looks as risky as it really is for this explorer.') },
  { title: `Walk ${many(WALKS)} times with the new update`, body: () => '<p>The explorer starts again from 0 and uses the new update on every step.</p>'
    + res(`The new path is longer. It runs ${where(SA)}, where one random move is not a fall.`),
  sums: () => table(['The steps from the start to the treasure along the new arrows number', String(SA.path.length)], ['The path of lesson 16 took this many steps', String(QL.path.length)]) },
  { title: 'Count the falls again', body: () => '<p>Both explorers made a random move 2 times in 10. Compare their last 1,000 walks.</p>'
    + table(['Falls with Q-learning', String(QL.falls)], ['Falls with SARSA', String(SA.falls)])
    + res('The shortest path is not the safest path. While the explorer still explores, the longer path earns more.'),
  sums: () => table(['Average of the rewards of one walk added up, with Q-learning', num(QL.reward)], ['Average of the rewards of one walk added up, with SARSA', num(SA.reward)]) },
];
