import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { ROOM, MC, CARDS } from '../concepts/monte-carlo/sim.js';
import { VAL } from '../concepts/bellman-equation/sim.js';
const full = c => c.body() + (c.sums?.() ?? '');

const start = ROOM.start;

describe('Monte Carlo on the slippery safe path', () => {
  it('walk 1 takes 9 steps for a return of 3.69, the longer walk 2 takes 14 for 1.77, and both reach the treasure', () => {
    expect([MC.w1.outcome, MC.w2.outcome]).toEqual(['big', 'big']);
    expect([MC.w1.steps.length, MC.w2.steps.length]).toEqual([9, 14]);
    expect(MC.w1.ret).toBeCloseTo(3.69, 2);
    expect(MC.w2.ret).toBeCloseTo(1.77, 2);
  });
  it('the start tile averages 2.73 after 2 walks and 3.32 after 1,000, within 0.1 of the rulebook', () => {
    expect(MC.v2[start]).toBeCloseTo(2.73, 2);
    expect(MC.v3[start]).toBeCloseTo(3.32, 2);
    expect(Math.abs(MC.v3[start] - VAL[start])).toBeLessThan(0.1);
  });
});

describe('the four step cards', () => {
  it('show the returns, the average, the 1,000-walk value and the rulebook beside it', () => {
    expect(CARDS).toHaveLength(4);
    expect(full(CARDS[0])).toContain('3.69');
    expect(full(CARDS[1])).toContain(mathHtml('(3.69 + 1.77) / 2 = 2.73'));
    expect(full(CARDS[2])).toContain('3.32');
    expect(full(CARDS[3])).toContain('3.39');
  });
});
