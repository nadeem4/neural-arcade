// Lesson 15: every move on tile 26 tried 1,000 times on the slippery floor, then every tile. The four step cards. Pure, no DOM.
import { mulberry32 } from '../../engine/rng.js';
import { NAMES, f1 } from '../../games/maze/lesson-room.js';
import { res, table } from '../../games/maze/step-cards.js';
import { tryMove, num } from '../../games/maze/sampling.js';
import { ROOM } from '../mdp/sim.js';
import { SAFE } from '../bellman-equation/sim.js';
import { TD } from '../td-learning/sim.js';

export { ROOM };

export const FOCUS = 25;
const SEED = 7;
const TRIES = 1000, arrow = s => SAFE[s], argmax = xs => xs.indexOf(Math.max(...xs));

// The demo try is drawn after the 124 averages from the same seeded stream: it starts with Right and reaches the treasure in 8 steps or fewer.
export const MV = (() => {
  const rng = mulberry32(SEED);
  const q = ROOM.cells.map((c, s) => (c === '.' ? [0, 1, 2, 3].map(a => { let t = 0; for (let i = 0; i < TRIES; i++) t += tryMove(ROOM, arrow, s, a, rng).ret; return t / TRIES; }) : null));
  let demo;
  do demo = tryMove(ROOM, arrow, FOCUS, 3, rng); while (demo.steps[0].a !== 3 || demo.steps.at(-1).outcome !== 'big' || demo.steps.length > 8);
  const arrows = q.map(m => m && argmax(m));
  return { q, demo, arrows, best: q.map(m => (m ? Math.max(...m) : 0)), changed: arrows.filter((a, s) => a != null && a !== SAFE[s]).length };
})();

const q = MV.q[FOCUS], v = TD.v3;
export const QUESTION = `Tile 26 is worth ${f1(v[FOCUS])}. Which way should the explorer go?`;

export const CARDS = [
  { title: 'Look at the tile values', body: () => '<p>The explorer reads the values of the tiles around tile 26.</p>'
    + res('The numbers say which tile is good to be on. They do not say how risky the move toward it is, because the odds of a slip are hidden.'),
  sums: () => table(['Tile 20, above, is worth', num(v[19])], ['Tile 27, to the right, is worth', num(v[26])], ['Tile 25, to the left, is worth', num(v[24])], ['Below is a pit, which pays', '-10']) },
  { title: 'Try each move 1,000 times', body: () => '<p>The explorer makes one move on tile 26 and then follows the arrows to the end. It does this 1,000 times for each move and averages the returns, as in lesson 13.</p>'
    + res('Tile 26 now holds four numbers, one for each move.'),
  sums: () => table(...NAMES.map((name, a) => [`The average return after ${name} is`, num(q[a])])) },
  { title: 'Take the biggest', body: () => '<p>Right is the short way to the treasure. Up is the long way round.</p>'
    + res(`The explorer goes ${NAMES[argmax(q)]}. Right is worth less because it walks beside the pits, and the tries that slipped into a pit are inside its average.`),
  sums: () => table(['The biggest of the four numbers is', num(Math.max(...q))], ['The move that holds it is', NAMES[argmax(q)]]) },
  { title: 'Do it for every tile', body: () => '<p>The explorer tries every move on every tile the same way, then draws the biggest move on each tile as an arrow.</p>'
    + res('The explorer picked a move on every tile, and it never needed to know where a move lands.'),
  sums: () => table(['The Q-values the explorer holds for this room number', '124'], ['The tiles where the biggest move is not the old arrow number', String(MV.changed)]) },
];
