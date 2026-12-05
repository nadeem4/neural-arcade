// Lesson 2: the learned walk of lesson 1, slowed to one turn at a time, and what happens when the explorer cannot see the temple's answer. No DOM.
import { MOVES, GOOD, env, f1 } from '../learning-by-reward/sim.js';

export const LEN = GOOD.steps.length;

const placeOf = st => (st.out === 'door' ? 'at the door' : st.out === 'pit' ? 'in a pit' : st.s2 === st.from ? 'still on the same tile' : `one tile ${MOVES[st.a][3]}`);
export const ansOf = st => `${f1(st.r)} points, ${placeOf(st)}`;

// After the lantern goes out the explorer cannot see its new tile, so it repeats the move of the tile it last saw.
export function cutWalk(n) {
  const steps = GOOD.steps.slice(0, n), a = steps.at(-1).a;
  let s = steps.at(-1).s2, out = null, bumps = 0;
  while (!out) {
    const res = env(s, a);
    steps.push({ from: s, a, ...res, blind: true });
    if (res.s2 === s) bumps++;
    s = res.s2; out = res.out || (bumps >= 4 ? 'wall' : null);
  }
  return { n, steps, out, score: steps.reduce((t, x) => t + x.r, 0) };
}
