import { describe, it, expect } from 'vitest';
import { START, SWEEPS, LAST, REACH, FINAL, front, moved, numbers } from '../concepts/value-iteration/sim.js';

describe('lesson 11: sweeping the wet hall', () => {
  it('the gold of the chest spreads: tiles 24, 29 and 36 first, then 18, 23 and 28', () => {
    expect(front(1).map(s => s + 1)).toEqual([24, 29, 36]);
    expect(front(2).map(s => s + 1)).toEqual([18, 23, 28]);
    expect(numbers(1)[0]).toBe('\u22120.10');
  });

  it('the start tile turns positive at sweep 7 (1.31) and the numbers settle at sweep 23 (3.42)', () => {
    expect(REACH).toBe(7);
    expect(SWEEPS[REACH][START]).toBeCloseTo(1.31, 2);
    expect(LAST).toBe(23);
    expect(moved(LAST)).toBeLessThan(0.001);
    expect(moved(LAST - 1)).toBeGreaterThanOrEqual(0.001);
    expect(SWEEPS[LAST][START]).toBeCloseTo(3.42, 2);
  });

  it('the best arrows stop changing at sweep 9', () => {
    expect(FINAL).toBe(9);
  });
});
