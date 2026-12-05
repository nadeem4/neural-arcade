import { describe, it, expect } from 'vitest';
import { ROOM } from '../concepts/mdp/sim.js';
import { TD, nudgeLine, targetCells } from '../concepts/td-learning/sim.js';
import { VAL } from '../concepts/bellman-equation/sim.js';

const START = ROOM.start;

describe('lesson 14: temporal difference learning on the wet hall, following the safe arrows', () => {
  it('walk 1 ends from tile 24 onto the chest and moves it from 0 a tenth of the way to 9.9', () => {
    expect(TD.u1).toMatchObject({ s: 23, s2: 29, old: 0, next: 0 });
    expect(TD.u1.target).toBeCloseTo(9.9, 9);
    expect(TD.u1.now).toBeCloseTo(0.99, 9);
  });
  it('walk 2 steps from tile 23 onto tile 24 and learns from the 0.99 already there', () => {
    expect([TD.u2.s, TD.u2.s2]).toEqual([22, 23]);
    expect(TD.u2.next).toBeCloseTo(0.99, 9);
    expect([TD.u2.target, TD.u2.now].map(x => +x.toFixed(2))).toEqual([0.79, 0.07]);
  });
  it('the start tile is -0.02 after 2 walks and 3.38 after 1,000, within 0.1 of the book value 3.39', () => {
    expect(TD.v2[START]).toBeCloseTo(-0.02, 2);
    expect(TD.v3[START]).toBeCloseTo(3.38, 2);
    expect(Math.abs(TD.v3[START] - VAL[START])).toBeLessThan(0.1);
  });
  it('prints the target and the nudge of the second update', () => {
    expect(targetCells(TD.u2).map(c => (Array.isArray(c) ? c[1] : c))).toEqual(['0.79', '=', '\u22120.10', '+', '0.9', '\u00d7', '0.99']);
    expect(nudgeLine(TD.u2)).toBe('\u22120.01 + 0.1 \u00d7 (0.79 \u2212 (\u22120.01)) = 0.07');
  });
});
