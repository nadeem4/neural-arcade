// The cavern of lessons 18 and 19: a 12 by 12 room, the glow of each tile, the two clues, and the two learners that games/maze/cavern-data.js records. No DOM.
import { makeRoom, GAMMA } from './lesson-room.js';
import { stepEnv, ACTIONS } from './sim.js';
import { EPS, argmax } from './sampling.js';
import { mulberry32 } from '../../engine/rng.js';

export const CAVERN = makeRoom(['S...........', '............', '............', '.....P....P.', '...P........', '...........P', '.....P......', '......P.....', '.........P..', '....P.......', '......P.....', '...........T']);
export const CAVERN_ALT = 'A cavern of 12 rows of 12 tiles, seen from above. The explorer starts in the top left corner and the chest glows in the bottom right corner. Nine pits are scattered across the floor.';
const CN = CAVERN.nCols;
export const CHEST = CAVERN.cells.indexOf('T');
export const CFLOOR = CAVERN.cells.flatMap((c, s) => (c === '.' ? [s] : []));

const rc = s => [Math.floor(s / CN), s % CN];
export const toChest = s => Math.abs(rc(CHEST)[0] - rc(s)[0]) + Math.abs(rc(CHEST)[1] - rc(s)[1]);
export const glowOf = s => (CAVERN.cells[s] === 'P' ? 0 : GAMMA ** toChest(s));
export const lands = (s, a) => { const [r, c] = rc(s), r2 = r + ACTIONS[a].dr, c2 = c + ACTIONS[a].dc; return r2 < 0 || c2 < 0 || r2 >= CN || c2 >= CN ? s : r2 * CN + c2; };

// The clues of lesson 18 for a move: 1, the glow of the tile it leads to, and 1 if that tile is a pit.
export const clues = (s, a) => { const t = lands(s, a); return [1, glowOf(t), CAVERN.cells[t] === 'P' ? 1 : 0]; };
export const valueOf = (w, s, a) => clues(s, a).reduce((t, x, i) => t + x * w[i], 0);

// The walk along the moves `act` picks from `from`: ends on a chest or a pit, or after 4 x 12 moves.
export function greedyWalk(act, from) {
  const steps = [];
  let s = from;
  for (let t = 0; t < 4 * CN; t++) {
    const a = act(s), e = stepEnv(CAVERN, s, a);
    steps.push({ s, a, ...e });
    if (e.done) break;
    s = e.s2;
  }
  return steps;
}
const reaches = act => CFLOOR.filter(s => greedyWalk(act, s).at(-1).outcome === 'big');
const tableOf = act => CAVERN.cells.map((c, s) => (c === '.' ? act(s) : null));
const moves = [0, 1, 2, 3];

export const CLUE_WALKS = 40;

// Lesson 18: three weights learned in 40 walks from random tiles, 2 random moves in 10, step size 0.05.
export function learnClues() {
  const rng = mulberry32(2), w = [0, 0, 0], seen = new Set(), tried = new Set(), LR = 0.05, q = (s, a) => valueOf(w, s, a);
  for (let n = 1; n <= CLUE_WALKS; n++) {
    let s = CFLOOR[Math.floor(rng() * CFLOOR.length)];
    for (let t = 0; t < 3 * CN; t++) {
      seen.add(s);
      const a = rng() < EPS ? Math.floor(rng() * 4) : argmax(moves.map(b => q(s, b))), e = stepEnv(CAVERN, s, a);
      tried.add(s * 4 + a);
      const err = e.r + (e.done ? 0 : GAMMA * Math.max(...moves.map(b => q(e.s2, b)))) - q(s, a), f = clues(s, a);
      for (let i = 0; i < 3; i++) w[i] += LR * err * f[i];
      if (e.done) break;
      s = e.s2;
    }
  }
  const act = s => argmax(moves.map(a => q(s, a))), ok = reaches(act);
  return { w, act: tableOf(act), seen: seen.size, tried: tried.size, ok, lost: CFLOOR.filter(s => !ok.includes(s)), fresh: CFLOOR.filter(s => !seen.has(s) && ok.includes(s)) };
}

// What the network senses on a tile: its row and column, then a pit and a wall on each of the four sides.
const sense = s => {
  const [r, c] = rc(s), x = [r / (CN - 1), c / (CN - 1)];
  for (let a = 0; a < 4; a++) {
    const r2 = r + ACTIONS[a].dr, c2 = c + ACTIONS[a].dc, wall = r2 < 0 || c2 < 0 || r2 >= CN || c2 >= CN;
    x.push(!wall && CAVERN.cells[r2 * CN + c2] === 'P' ? 1 : 0, wall ? 1 : 0);
  }
  return x;
};
export const NET = { hidden: 24, lr: 0.02, walks: 1500, every: 50, book: 5000, copy: 150, per: 8 };
export const NET_SEED = 1;
const forward = (n, x) => { const h = n.W1.map(w => Math.tanh(w.reduce((t, v, i) => t + v * (i < x.length ? x[i] : 1), 0))); return { h, q: n.W2.map(w => w.reduce((t, v, i) => t + v * (i < h.length ? h[i] : 1), 0)) }; };
const cloneNet = n => ({ W1: n.W1.map(w => w.slice()), W2: n.W2.map(w => w.slice()) });
function trainNet(n, x, a, tgt) {
  const { h, q } = forward(n, x), err = Math.max(-2, Math.min(2, tgt - q[a])), w2 = n.W2[a].slice();
  for (let i = 0; i <= h.length; i++) n.W2[a][i] += NET.lr * err * (i < h.length ? h[i] : 1);
  for (let j = 0; j < h.length; j++) { const g = err * w2[j] * (1 - h[j] * h[j]); for (let i = 0; i <= x.length; i++) n.W1[j][i] += NET.lr * g * (i < x.length ? x[i] : 1); }
}

// Lesson 19: one network trained for 1,500 walks, with a journal (`mem`) and an older copy (`frz`) or without. `curve` counts the tiles whose arrows reach the chest at every 50th walk.
export function trainDqn(seed, mem, frz) {
  const rng = mulberry32(seed), on = { W1: Array.from({ length: NET.hidden }, () => Array.from({ length: 11 }, () => (rng() - .5) * 1.2)), W2: Array.from({ length: 4 }, () => Array.from({ length: NET.hidden + 1 }, () => (rng() - .5) * .4)) };
  let old = cloneNet(on), steps = 0;
  const book = [], curve = [];
  const learn = ([x, a, r, x2, done]) => trainNet(on, x, a, r + (done ? 0 : GAMMA * Math.max(...forward(frz ? old : on, x2).q)));
  const act = s => argmax(forward(on, sense(s)).q);
  for (let n = 1; n <= NET.walks; n++) {
    const eps = Math.max(0.1, 1 - n / 400);
    let s = CFLOOR[Math.floor(rng() * CFLOOR.length)];
    for (let t = 0; t < 3 * CN; t++) {
      const x = sense(s), a = rng() < eps ? Math.floor(rng() * 4) : argmax(forward(on, x).q), e = stepEnv(CAVERN, s, a), row = [x, a, e.r, sense(e.s2), e.done];
      if (mem) { book.push(row); if (book.length > NET.book) book.shift(); for (let i = 0; i < NET.per; i++) learn(book[Math.floor(rng() * book.length)]); } else for (let i = 0; i < NET.per; i++) learn(row);
      if (frz && ++steps % NET.copy === 0) old = cloneNet(on);
      if (e.done) break;
      s = e.s2;
    }
    if (n % NET.every === 0) curve.push(reaches(act).length);
  }
  const tail = curve.slice(-15);
  return { curve, act: tableOf(act), ok: reaches(act), mean: tail.reduce((a, b) => a + b) / tail.length, worst: Math.min(...tail) };
}
