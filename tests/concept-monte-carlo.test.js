import { describe, it, expect } from 'vitest';
import { START, MC, returnLines } from '../concepts/monte-carlo/sim.js';
import { VAL } from '../concepts/bellman-equation/sim.js';

describe('lesson 13: Monte Carlo on the wet hall, following the safe arrows', () => {
  it('walk 1 takes 9 moves for a return of 3.69, the longer walk 2 takes 14 for 1.77, and both reach the chest', () => {
    expect([MC.w1.outcome, MC.w2.outcome]).toEqual(['big', 'big']);
    expect([MC.w1.steps.length, MC.w2.steps.length]).toEqual([9, 14]);
    expect([MC.w1.ret, MC.w2.ret].map(r => +r.toFixed(2))).toEqual([3.69, 1.77]);
  });
  it('the start tile averages 2.73 after 2 walks and 3.32 after 1,000, within 0.1 of the book value 3.39', () => {
    expect(MC.v2[START]).toBeCloseTo(2.73, 2);
    expect(MC.v3[START]).toBeCloseTo(3.32, 2);
    expect(VAL[START]).toBeCloseTo(3.39, 2);
    expect(Math.abs(MC.v3[START] - VAL[START])).toBeLessThan(0.1);
  });
  it('prints the return of a 9 move walk as its chest gold less its oil', () => {
    expect(returnLines(9, MC.w1.ret).map(l => l.replace(/<\/?sup>/g, '^'))).toEqual(['Chest: 10 \u00d7 0.9^8^ = 4.30', 'Oil: 0.1 \u00d7 (1 + 0.9 + \u2026 + 0.9^8^) = 0.61', 'Return: 4.30 \u2212 0.61 = 3.69']);
  });
});
