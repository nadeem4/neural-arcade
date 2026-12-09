import { describe, it, expect } from 'vitest';
import { BOUND, simulate, FIRST, MS_MIN, MS_MAX, MS_STEP, WORDS } from '../concepts/physics-step/sim.js';

describe('lesson 15, the time step', () => {
  it('the largest step that balances is 130 ms, and 140 ms falls near 4.5 seconds', () => {
    expect(BOUND).toBe(130);
    expect(simulate(140).fell).toBeCloseTo(4.48, 2);
  });

  it('every step up to the bound balances and every step above it falls, so no dial setting breaks a sentence', () => {
    for (let ms = MS_MIN; ms <= MS_MAX; ms += MS_STEP) expect(simulate(ms).fell === null, `${ms} ms`).toBe(ms <= 130);
  });

  it('the first by-hand row is gravity 2.31 N m, 1.49 rad/s², and a lean speed of 0.015', () => {
    expect(FIRST.gravity).toBeCloseTo(2.3133, 4);
    expect(FIRST.alpha).toBeCloseTo(1.4891, 4);
    expect(FIRST.after.w).toBeCloseTo(.014891, 5);
  });

  it('the scene 3 sentence names the last run and says which way to go', () => {
    expect(WORDS.sizeTask(simulate(140))).toContain('Try a smaller step');
    expect(WORDS.sizeTask(simulate(60))).toContain('Try a bigger step');
    expect(WORDS.sizeTask(undefined)).not.toContain('Try a');
  });
});
