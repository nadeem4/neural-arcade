import { describe, it, expect } from 'vitest';
import { fk, ik, REACH } from '../worlds/outpost/index.js';
import { GOOD, FAR, TOL, dist, rounded, miss, WORDS } from '../concepts/arm-kinematics/sim.js';

describe('lesson 11, joints and the hand', () => {
  it('the auto drive of scene 1 puts the hand within the tolerance, and the sentence says how far in centimetres', () => {
    const q = rounded(ik(GOOD).up), d = dist(fk(q.a, q.b), GOOD);
    expect(d).toBeLessThanOrEqual(TOL);
    expect(d).toBeGreaterThan(0);
    expect(WORDS.fkTale({ ...q, d })).toContain(`${(d * 100).toFixed(1)} centimetres from the bolt`);
    expect(TOL).toBe(.03);
  });

  it('each answer of scene 2 lands within the millimetres its sentence prints', () => {
    const r = ik(GOOD), err = Math.max(...[r.up, r.down].map(q => dist(fk(q.a, q.b), GOOD)));
    expect(err).toBeLessThan(.001);
    expect(WORDS.solveTale(r, GOOD)).toMatch(/within 1 millimetre of the bolt\.$/);
  });

  it('the far bolt has no answer, and the sentence calls the shortfall the distance less the reach', () => {
    expect(ik(FAR)).toBeNull();
    const m = miss(FAR);
    expect(m.d).toBeCloseTo(Math.hypot(.62, .25), 12);
    expect(m.short).toBeCloseTo(m.d - REACH, 12);
    expect(WORDS.outTale(m, { d: .3 })).toContain('the hand fell 12 centimetres short');
  });

  it('a bolt moved to a spot inside the reach has an answer again', () => {
    expect(ik({ x: .3, y: .2 })).not.toBeNull();
    expect(ik({ x: .6, y: .3 })).toBeNull();
  });

  it('a grab names how far the hand is when it is over the tolerance', () => {
    expect(WORDS.tooFar(.052)).toBe('The hand is 5.2 centimetres from the bolt, and Grab needs 3 centimetres or less.');
  });
});
