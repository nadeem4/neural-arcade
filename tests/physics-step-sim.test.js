import { describe, it, expect } from 'vitest';
import { BOUND, simulate, FIRST, SECONDS, MS_MIN, MS_MAX, MS_STEP, WORDS } from '../concepts/physics-step/sim.js';

describe('lesson 15, the time step', () => {
  it('the largest step that balances is 120 ms, and 130 ms falls near 4.9 seconds', () => {
    expect(BOUND).toBe(120);
    expect(simulate(120).fell).toBeNull();
    expect(simulate(130).fell).toBeCloseTo(4.94, 2);
  });

  it('every step up to the bound balances and every step above it falls, so no dial setting breaks a sentence', () => {
    for (let ms = MS_MIN; ms <= MS_MAX; ms += MS_STEP) expect(simulate(ms).fell === null, `${ms} ms`).toBe(ms <= 120);
    expect(SECONDS).toBe(5);
  });

  it('the first by-hand row is gravity 2.08 N m, 1.70 rad/s², and a lean speed of 0.017', () => {
    expect(FIRST.gravity).toBeCloseTo(2.0831, 4);
    expect(FIRST.alpha).toBeCloseTo(1.7037, 4);
    expect(FIRST.after.w).toBeCloseTo(.017037, 5);
  });

  it('the scene 3 sentence names the last run and says which way to go', () => {
    expect(WORDS.sizeTask(simulate(130))).toContain('Try a smaller step');
    expect(WORDS.sizeTask(simulate(60))).toContain('Try a bigger step');
    expect(WORDS.sizeTask(undefined)).not.toContain('Try a');
  });
});
