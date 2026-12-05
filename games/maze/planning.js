// The rulebook maths of lessons 10 to 12: what a move is worth on a slippery floor, the sweeps until they settle, the best arrows, scoring a policy and policy rounds. Pure, no DOM.
import { stepEnv } from './sim.js';
import { GAMMA, SIDE, SLIP } from './lesson-room.js';

const MOVES = [0, 1, 2, 3];

// Where a move can land: as told 8 times in 10, to each side 1 time in 10.
export const landings = (map, s, a) => [[1 - SLIP, a], [SLIP / 2, SIDE[a][0]], [SLIP / 2, SIDE[a][1]]].map(([p, m]) => ({ p, m, ...stepEnv(map, s, m) }));

export const worthOf = (o, V) => o.r + (o.done ? 0 : GAMMA * V[o.s2]);
export const worth = (map, V, s, a) => landings(map, s, a).reduce((t, o) => t + o.p * worthOf(o, V), 0);

// Ties go to the lowest move, so the arrows are always the same.
const bestMove = (map, V, s) => MOVES.map(a => [worth(map, V, s, a), a]).sort((x, y) => y[0] - x[0] || x[1] - y[1])[0];

// Calls `f` on each floor tile; walls, pits and the treasure get null.
export const floorOr = (map, f) => map.cells.map((c, s) => (c === '.' ? f(s) : null));

export const sweep = (map, V) => floorOr(map, s => bestMove(map, V, s)[0]).map(v => v ?? 0);
export const gap = (A, B) => Math.max(...A.map((v, s) => Math.abs(v - B[s])));

// Every sweep from all zeros until no value moves by SETTLED.
export const SETTLED = 0.001;
export function sweeps(map) {
  const all = [Array(map.nStates).fill(0)];
  do all.push(sweep(map, all.at(-1))); while (gap(all.at(-1), all.at(-2)) >= SETTLED);
  return all;
}
export const bestArrows = (map, V) => floorOr(map, s => bestMove(map, V, s)[1]);

// shortcut: repeated sweeps (at most 500) stand in for solving the policy exactly, upgrade if a room needs a tighter score.
export function scorePolicy(map, pol) {
  let W = Array(map.nStates).fill(0);
  for (let i = 0; i < 500; i++) {
    const next = W.map((_, s) => (pol[s] == null ? 0 : worth(map, W, s, pol[s])));
    const still = next.every((v, s) => Math.abs(v - W[s]) < 1e-9);
    W = next;
    if (still) break;
  }
  return W;
}

// Turns an arrow only where another move is worth more under the scores `W`.
export function improve(map, pol, W) {
  const next = pol.map((a, s) => {
    if (a == null) return null;
    const [v, b] = bestMove(map, W, s);
    return v > worth(map, W, s, a) + 1e-9 ? b : a;
  });
  return { next, turned: next.flatMap((a, s) => (a === pol[s] ? [] : [s])) };
}

// Score, improve, repeat until no arrow turns. Each round is { pol, W, turned }.
export function policyRounds(map, pol) {
  const rounds = [];
  for (;;) {
    const W = scorePolicy(map, pol), { next, turned } = improve(map, pol, W);
    rounds.push({ pol, W, turned });
    if (!turned.length) return rounds;
    pol = next;
  }
}
