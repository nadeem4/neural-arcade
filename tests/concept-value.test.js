import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { ROOM, valuesAfter, bestWalk, CARDS } from '../concepts/value/sim.js';
const full = c => c.body() + (c.sums?.() ?? '');

describe('spreading value from the treasure', () => {
  it('one, two and three sweeps reach tiles one, two and three steps away', () => {
    for (const [n, tile, value] of [[1, 2, 9.9], [2, 1, 8.81], [3, 0, 7.83]]) expect(valuesAfter(n)[tile]).toBeCloseTo(value, 2);
  });
  it('the start tile knows its value after six sweeps and not before', () => {
    expect(valuesAfter(5)[ROOM.start]).toBeLessThan(0);
    expect(valuesAfter(6)[ROOM.start]).toBeCloseTo(5.44, 2);
  });
  it('treasure and pit tiles stay at zero', () => {
    expect(valuesAfter(6)[3]).toBe(0);
    expect(valuesAfter(6)[15]).toBe(0);
  });
});

describe('walking the best way', () => {
  it('earns the number the start tile showed', () => {
    const V = valuesAfter(6), r = bestWalk(V);
    expect(r.outcome).toBe('big');
    expect(r.ret).toBeCloseTo(V[ROOM.start], 6);
  });
});

describe('the five step cards', () => {
  it('the fourth shows the start tile as -0.1 + 0.9 x 6.15 = 5.44', () => {
    expect(full(CARDS[3])).toContain(mathHtml('-0.1 + 0.9 x 6.15 = 5.44'));
  });
});
