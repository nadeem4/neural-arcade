import { describe, it, expect } from 'vitest';
import { fk, ik } from '../worlds/outpost/index.js';
import { GOOD, FAR, TOL, dist, rounded, miss, WORDS } from '../concepts/arm-kinematics/sim.js';

describe('lesson 11, joints and the hand', () => {
  it('the auto drive of scene 1 puts the hand within the tolerance, and the sentence says how far in centimetres', () => {
    const q = rounded(ik(GOOD).up), d = dist(fk(q.a, q.b), GOOD);
    expect(d).toBeLessThanOrEqual(TOL);
    expect(d).toBeGreaterThan(0);
    expect(WORDS.fkTale({ ...q, d })).toContain('0.2 centimetres from the bolt');
  });

  it('each answer of scene 2 lands within the millimetres its sentence prints', () => {
    const r = ik(GOOD), err = Math.max(...[r.up, r.down].map(q => dist(fk(q.a, q.b), GOOD)));
    expect(err).toBeLessThan(.001);
    expect(WORDS.solveTale(r, GOOD)).toMatch(/within 1 millimetre of the bolt\.$/);
  });

  it('the far bolt has no answer, and the sentence calls the shortfall the distance less the reach', () => {
    expect(ik(FAR)).toBeNull();
    expect(WORDS.outTale(miss(FAR), { d: Math.hypot(.4, .2) })).toContain('the hand fell 12 centimetres short');
    expect(WORDS.outTale(miss(FAR), { d: Math.hypot(.4, .2) })).toContain('45 centimetres');
  });

  it('a grab names how far the hand is when it is over the tolerance', () => {
    expect(WORDS.away(.034)).toBe('The hand is 3.4 cm from the bolt.');
    expect(WORDS.tooFar(.052)).toBe('The hand is 5.2 centimetres from the bolt, and Grab the bolt needs 3 centimetres or less.');
  });
});
