import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { START, NEXT, DRY, DRY_NEXT, VAL, LANDS, AVG, thousandWalks, CARDS } from '../concepts/bellman-equation/sim.js';

describe('scoring tile 21 the long way and the short way', () => {
  it('the walk of four steps earns 6.95, and one step plus the stored 7.83 of tile 22 gives the same', () => {
    expect(DRY.steps).toHaveLength(4);
    expect(DRY.ret).toBeCloseTo(6.95, 2);
    expect(DRY_NEXT).toBeCloseTo(7.83, 2);
    expect(-0.1 + 0.9 * DRY_NEXT).toBeCloseTo(DRY.ret, 6);
    expect(NEXT).toBe(START + 1);
  });
});

describe('the slippery floor', () => {
  it('the move can land on three tiles, and tile 21 is the step plus 0.9 times their average value', () => {
    expect(LANDS.map(o => o.s2 + 1)).toEqual([22, 15, 27]);
    expect(LANDS.map(o => +VAL[o.s2].toFixed(2))).toEqual([6.72, 5.11, 4.84]);
    expect(AVG).toBeCloseTo(6.37, 2);
    expect(VAL[START]).toBeCloseTo(5.63, 2);
    expect(-0.1 + 0.9 * AVG).toBeCloseTo(VAL[START], 6);
  });
  it('1,000 walks from tile 21 average near the value the equation gave', () => {
    expect(thousandWalks().avg).toBeCloseTo(5.63, 1);
  });
});

describe('the four step cards', () => {
  it('show the long sum, the fold, the three landings and the check', () => {
    expect(CARDS).toHaveLength(4);
    expect(CARDS[0].body()).toContain('Tile 21 is worth 6.95.');
    expect(CARDS[1].body()).toContain(mathHtml('0.9 x 7.83 = 7.05'));
    expect(CARDS[2].body()).toContain('Tile 21 is worth 5.63 now.');
    expect(CARDS[3].body()).toContain('The equation gave 5.63 without a single walk.');
  });
});
