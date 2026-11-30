import { describe, it, expect } from 'vitest';
import { GAMMA } from '../games/maze/lesson-room.js';
import { mcWalk, mcAdd, mcV, tdWalk, tryMove, qWalk, learner, greedySteps, zeros, num } from '../games/maze/sampling.js';
import { ROOM, PATHS } from '../concepts/mdp/sim.js';

const safe = PATHS.safe.arrow, dry = () => 0.9, always = () => 0;
const zero = () => zeros(36);

describe('card numbers', () => {
  it('print two places at most and drop trailing zeros', () => {
    expect([9.9, -7.2, 0.9900000000000001, 3].map(num)).toEqual(['9.9', '-7.2', '0.99', '3']);
  });
});

describe('Monte Carlo walks', () => {
  it('a walk gives each tile passed the discounted return from its first visit to the end', () => {
    const w = mcWalk(ROOM, safe, dry);
    expect(w.steps).toHaveLength(7);
    expect(w.first[23]).toBeCloseTo(9.9, 9);
    expect(w.first[22]).toBeCloseTo(-0.1 + GAMMA * 9.9, 9);
    expect(w.first[24]).toBeCloseTo(w.ret, 9);
  });
  it('the value of a tile is the average of the returns recorded for it, 0 if unseen', () => {
    const M = { sum: zero(), cnt: zero() };
    mcAdd(M, { first: { 5: 2, 6: 1 } });
    mcAdd(M, { first: { 5: 4 } });
    expect(mcV(M)[5]).toBe(3);
    expect(mcV(M)[6]).toBe(1);
    expect(mcV(M)[7]).toBe(0);
  });
});

describe('temporal difference walk', () => {
  it('moves each tile left a tenth of the way to the reward plus the discounted next value, and records the update', () => {
    const V = zero(), w = tdWalk(ROOM, safe, V, dry), last = w.steps.at(-1);
    expect(last.from).toBe(23);
    expect(last.up).toEqual({ s: 23, old: 0, r: last.r, next: 0, target: last.r, now: 0.1 * last.r });
    expect(V[23]).toBeCloseTo(0.99, 9);
    const first = w.steps[0].up;
    expect(first.now).toBeCloseTo(-0.01, 9);
  });
});

describe('trying a move', () => {
  it('makes the move as told, then follows the arrows to the end', () => {
    const t = tryMove(ROOM, safe, 25, 3, dry);
    expect(t.steps[0]).toMatchObject({ from: 25, a: 3, s2: 26 });
    expect(t.steps.at(-1).outcome).toBe('big');
  });
  it('slips to the first side when the dice say so', () => {
    expect(tryMove(ROOM, safe, 25, 3, always).steps[0].a).toBe(0);
  });
});

describe('Q-learning and SARSA walks', () => {
  const scripted = (...xs) => () => (xs.length ? xs.shift() : 0.5);
  const table = () => { const Q = zeros(36).map(() => [0, 0, 0, 0]); Q[24][3] = 1; Q[25][3] = 3; Q[25][0] = -5; return Q; };
  const firstUpdate = sarsa => qWalk(ROOM, table(), scripted(0.5, 0, 0.1, 0), sarsa).steps[0].up;

  it('Q-learning aims a tenth of the way at the reward plus the best move next, though the next move is random', () => {
    const u = firstUpdate(false);
    expect(u).toMatchObject({ s: ROOM.start, a: 3, s2: 25, a2: 0, rand2: true, best: 3, taken: -5 });
    expect(u.now).toBeCloseTo(1 + 0.1 * (-0.1 + 0.9 * 3 - 1), 9);
  });
  it('SARSA aims at the move really made next', () => {
    expect(firstUpdate(true).now).toBeCloseTo(1 + 0.1 * (-0.1 + 0.9 * -5 - 1), 9);
  });
});

describe('the run of 2,000 walks', () => {
  const L = learner(ROOM, 1, false);
  it('keeps the table after walk 1 and walk 200 apart from the last', () => {
    const used = L.q1.flat().filter(x => x !== 0).length;
    expect(used).toBeLessThanOrEqual(L.w1.steps.length);
    expect(L.q1).not.toEqual(L.q200);
    expect(L.q200).not.toEqual(L.q);
  });
  it('counts falls and reward over the last 1,000 walks only', () => {
    expect(L.falls).toBeGreaterThanOrEqual(0);
    expect(L.falls).toBeLessThanOrEqual(1000);
    expect(L.reward).toBeLessThan(10);
  });
});

describe('the walk along the biggest moves', () => {
  it('follows the biggest Q-value of each tile to the treasure', () => {
    const Q = zeros(36).map(() => [0, 0, 0, 0]);
    for (let s = 24; s < 29; s++) Q[s][3] = 1;
    const steps = greedySteps(ROOM, Q);
    expect(steps.map(c => c.from)).toEqual([24, 25, 26, 27, 28]);
    expect(steps.at(-1).outcome).toBe('big');
  });
});
