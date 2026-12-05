import { describe, it, expect } from 'vitest';
import { ROOM, PATHS } from '../concepts/mdp/sim.js';
import { landings, worth, sweep, sweeps, bestArrows, scorePolicy, improve, floorOr } from '../games/maze/planning.js';

const zeros = Array(ROOM.nStates).fill(0);
const arrows = path => floorOr(ROOM, PATHS[path].arrow);
const after = n => { let V = zeros; for (let i = 0; i < n; i++) V = sweep(ROOM, V); return V; };

describe('a move on the slippery floor', () => {
  it('goes as told 8 times in 10 and to each side once in 10', () => {
    const l = landings(ROOM, 23, 1);
    expect(l.map(o => o.p)).toEqual([0.8, 0.1, 0.1]);
    expect(l.map(o => o.m)).toEqual([1, 2, 3]);
  });
  it('is worth the odds-weighted reward plus the discounted value of where it lands', () => {
    expect(worth(ROOM, zeros, 23, 1)).toBeCloseTo(0.8 * 9.9 + 0.2 * -0.1, 6);
  });
});

describe('a sweep', () => {
  it('lets the treasure spread one tile at a time', () => {
    expect(after(1)[23]).toBeCloseTo(7.9, 2);
    expect(after(2)[17]).toBeCloseTo(5.57, 2);
  });
  it('leaves the treasure and the pits at zero', () => {
    const V = after(5);
    expect([29, 31, 32].map(s => V[s])).toEqual([0, 0, 0]);
  });
});

describe('sweeping until the numbers settle', () => {
  it('stops at sweep 23, with the start tile at 3.42 and the last change under 0.001', () => {
    const all = sweeps(ROOM);
    expect(all).toHaveLength(24);
    expect(all.at(-1)[ROOM.start]).toBeCloseTo(3.42, 2);
  });
});

describe('best arrows', () => {
  it('point each floor tile at its best move and leave the others empty', () => {
    const a = bestArrows(ROOM, after(1));
    expect(a[23]).toBe(1);
    expect(a[29]).toBeNull();
  });
});

describe('improving a policy', () => {
  it('turns an arrow only where another move is worth more', () => {
    const pol = arrows('short'), W = scorePolicy(ROOM, pol), { next, turned } = improve(ROOM, pol, W);
    expect(turned).toHaveLength(8);
    expect(next[ROOM.start]).toBe(0);
  });
});
