import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { walkTo, sayWalk, sumHtml, returnTable } from '../concepts/return/sim.js';

describe('the two walks on the near-or-far room', () => {
  it('at discount 1 the far walk wins, 9.5 against 2.8', () => {
    expect(walkTo('near', 1).ret).toBeCloseTo(2.8, 5);
    expect(walkTo('far', 1).ret).toBeCloseTo(9.5, 5);
  });
  it('at discount 0.5 the near walk wins, 1.35 against 0.43', () => {
    expect(walkTo('near', 0.5).ret).toBeCloseTo(1.35, 5);
    expect(walkTo('far', 0.5).ret).toBeCloseTo(0.43125, 5);
  });
});

describe('the sum under the room', () => {
  it('shows the far walk at discount 0.5 as a typeset sum', () => {
    expect(sumHtml('far', 0.5, walkTo('far', 0.5).ret)).toBe(`The far walk at discount 0.5 earns ${mathHtml('-0.19 + 0.5^4 x 9.9 = 0.43')}`);
  });
});

describe('the table of returns', () => {
  it('shows walks not made yet, and marks the larger return in a pair', () => {
    expect(returnTable({})).toContain('Not walked yet');
    const t = returnTable({ '1near': 2.8, '1far': 9.5 });
    expect(t).toContain('9.50 (larger)');
    expect(t).not.toContain('2.80 (larger)');
    expect(t).toContain('Not walked yet');
  });
});

describe('what the page says', () => {
  const r = which => walkTo(which, 1);
  it('after one walk it asks for the other', () => {
    expect(sayWalk({ which: 'near', g: 1, r: r('near'), near: 2.8, far: null })).toBe('The walk to the near treasure took 2 steps, and its return is 2.80. Now walk to the other one.');
  });
  it('after both it names the winner, and says the choice flipped when near wins', () => {
    expect(sayWalk({ which: 'far', g: 1, r: r('far'), near: 2.8, far: 9.5 })).toBe('At discount 1, the far treasure gives the larger return: 9.50 against 2.80. Now set the discount to 0.5 and walk to both again.');
    expect(sayWalk({ which: 'far', g: 0.5, r: walkTo('far', 0.5), near: 1.35, far: 0.43 })).toContain('The rewards did not change. Only the discount did, and the choice flipped.');
  });
});
