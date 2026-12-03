// Lesson 16: the explorer learns Q-values on the dry floor with no arrows, 2 moves in 10 random. The four step cards. Pure, no DOM.
import { NAMES, GAMMA, tile, f2 } from '../../games/maze/lesson-room.js';
import { stepEnv } from '../../games/maze/sim.js';
import { res, table, sums } from '../../games/maze/step-cards.js';
import { learner, num, argmax, WALKS } from '../../games/maze/sampling.js';
import { floorOr } from '../../games/maze/planning.js';
import { ROOM } from '../mdp/sim.js';

const START = ROOM.start, G = GAMMA;
export const many = n => n.toLocaleString('en');
export const bestOf = Q => Q.map(m => Math.max(...m));
export const arrowsOf = Q => floorOr(ROOM, s => (Q[s].some(x => x !== 0) ? argmax(Q[s]) : null));

// The first seed whose first walk reaches the treasure in 14 steps or fewer, whose run holds a tidy random-move step, and whose arrows reach the treasure in 5 steps.
const SEED = 53;
export const QL = learner(ROOM, SEED, false);

// The best value of the start tile on the dry floor, found with the rulebook by value iteration.
const dryStart = () => {
  let V = Array(ROOM.nStates).fill(0);
  for (let i = 0; i < 200; i++) V = V.map((_, s) => (ROOM.cells[s] === '.' ? Math.max(...[0, 1, 2, 3].map(a => { const e = stepEnv(ROOM, s, a); return e.r + (e.done ? 0 : G * V[e.s2]); })) : 0));
  return V[START];
};

export const oddStep = u => `The explorer stepped ${NAMES[u.a]} from ${tile(u.s)} to ${tile(u.s2)}. Its next move there was a random one, ${NAMES[u.a2]}, which was worth ${f2(u.taken)}. The best move on ${tile(u.s2)} was worth ${f2(u.best)}.`;

const u16 = QL.w1.steps.at(-1).up, odd = QL.odd;

export const CARDS = [
  { title: 'Walk once', body: () => `<p>Every Q-value is 0, so the explorer wanders. After ${QL.w1.steps.length} steps it lands on the treasure.</p>`
    + `<p>The last step was ${NAMES[u16.a]} from ${tile(u16.s)}. The reward for that step was 9.9, the treasure's 10 less 0.1 for the step, and nothing comes after the treasure.</p>`
    + sums([`The Q-value of ${NAMES[u16.a]} on ${tile(u16.s)} moves a tenth of the way to the target.`, `${num(u16.old)} + 0.1 x (${num(u16.r)} + 0.9 x 0 - ${num(u16.old)}) = ${num(u16.now)}`])
    + res(`One move, the last one, now has a value above 0. Each other move the walk made dropped a little below 0, so arrows already show on ${arrowsOf(QL.q1).filter(a => a != null).length} tiles. On most of them the arrow points at a move the explorer has not tried yet, which is still at 0. Only the last tile's arrow points at a move that earned something.`) },
  { title: 'Walk 200 times', body: () => '<p>Each walk carries the values further back from the treasure. Here are the four moves on the start tile after 200 walks.</p>'
    + table(...NAMES.map((name, a) => [`The Q-value of ${name} on the start tile is`, num(QL.q200[START][a])]))
    + res('Every tile the explorer visits has a biggest move now, drawn as its arrow.') },
  { title: 'Watch one random move', body: () => `<p>${oddStep(odd)}</p>`
    + sums(['The target uses the best next move, not the random one.', `${num(odd.r)} + 0.9 x ${num(odd.best)} = ${num(odd.r + G * odd.best)}`], ['The Q-value moves a tenth of the way to the target.', `${num(odd.old)} + 0.1 x (${num(odd.r + G * odd.best)} - ${num(odd.old)}) = ${num(odd.now)}`])
    + res('The random move did not drag the value down. The explorer learns as if it will always make the best move next.') },
  { title: `Walk ${many(WALKS)} times and check`, body: () => `<p>After ${many(WALKS)} walks the arrows lead from the start to the treasure in ${QL.path.length} steps. Lesson 9 walked the short path on this dry floor and it earned ${num(dryStart())}. With the rulebook, no path earns more.</p>`
    + res('The explorer found the best path by itself, while 2 of its moves in 10 were random.'),
  sums: () => table(['With the rulebook, the best move on the start tile is worth', num(dryStart())], [`From ${many(WALKS)} walks, the best move on the start tile is worth`, num(Math.max(...QL.q[START]))]) },
];
