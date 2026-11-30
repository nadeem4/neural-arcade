import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { ROOM, TD, CARDS } from '../concepts/td-learning/sim.js';
import { VAL } from '../concepts/bellman-equation/sim.js';

const start = ROOM.start;

describe('temporal difference learning on the slippery safe path', () => {
  it('walk 1 ends from tile 24 and moves it from 0 a tenth of the way to 9.9', () => {
    expect(TD.w1.steps.at(-1).from).toBe(23);
    expect(TD.u1).toMatchObject({ s: 23, old: 0, next: 0 });
    expect(TD.u1.target).toBeCloseTo(9.9, 9);
    expect(TD.u1.now).toBeCloseTo(0.99, 9);
  });
  it('walk 2 steps from tile 23 to tile 24 and learns from the 0.99 already there', () => {
    expect([TD.u2.s, TD.u2.next]).toEqual([22, expect.closeTo(0.99, 9)]);
    expect(TD.u2.target).toBeCloseTo(0.79, 2);
    expect(TD.u2.now).toBeCloseTo(0.06, 2);
  });
  it('the start tile is -0.02 after 2 walks and 3.38 after 1,000, within 0.1 of the rulebook', () => {
    expect(TD.v2[start]).toBeCloseTo(-0.02, 2);
    expect(TD.v3[start]).toBeCloseTo(3.38, 2);
    expect(Math.abs(TD.v3[start] - VAL[start])).toBeLessThan(0.1);
  });
});

describe('the four step cards', () => {
  it('show the two worked updates, the 1,000-walk value and the rulebook beside it', () => {
    expect(CARDS).toHaveLength(4);
    expect(CARDS[0].body()).toContain(mathHtml('0 + 0.1 x (9.9 - 0) = 0.99'));
    expect(CARDS[1].body()).toContain('0.06');
    expect(CARDS[2].body()).toContain('3.38');
    expect(CARDS[3].body()).toContain('3.39');
  });
});
