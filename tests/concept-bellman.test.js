import { describe, it, expect } from 'vitest';
import { X, NEXT, MOVE, STAR, DRY, DRY_NEXT, longRows, bellCells, wetRows, manyAvg, liveSum } from '../concepts/bellman-equation/sim.js';

describe('lesson 10: scoring tile 27', () => {
  it('the dry walk of 3 moves earns 7.83, and one step plus 0.9 times the 8.81 stored on tile 28 gives the same', () => {
    expect([X + 1, NEXT + 1]).toEqual([27, 28]);
    expect(DRY.steps).toHaveLength(3);
    expect(longRows().map(r => r.slice(1))).toEqual([['\u22120.1', '1.00', '\u22120.10'], ['\u22120.1', '0.90', '\u22120.09'], ['9.9', '0.81', '8.02'], ['', '', '7.83']]);
    expect(DRY_NEXT).toBeCloseTo(8.81, 2);
    expect(bellCells().map(c => c[1]).filter(Boolean)).toEqual(['7.83', '\u22120.1', '0.9', '8.81']);
    expect(liveSum(DRY.steps.slice(0, 2))).toBe('\u22120.10 \u2212 0.09 = \u22120.19');
  });

  it('on the wet floor the best move on tile 27 is Up, with landings worth 5.00, 3.55 and 5.20 averaging 4.87', () => {
    expect(MOVE).toBe(0);
    expect(wetRows()).toEqual([['Tile 21', '0.8', '5.00'], ['Tile 26', '0.1', '3.55'], ['Tile 28', '0.1', '5.20'], ['Average', '', '4.87']]);
    expect(STAR[X]).toBeCloseTo(4.87, 2);
  });

  it('1,000 seeded wet walks from tile 27 average 4.88', () => {
    expect(manyAvg()).toBeCloseTo(4.88, 2);
  });
});
