import { describe, it, expect } from 'vitest';
import { SP, LAST, V, POL, GREEDY, changed, sumsAt, checkWalk, checkRows, FLOORS, tales, labelsAt } from '../concepts/value/sim.js';
import { START } from '../concepts/state/sim.js';

describe('lesson 8: value spreads back from the chests', () => {
  it('the first press numbers the five tiles one move from a chest, 9.90 beside the big chest and 2.90 beside the small one', () => {
    expect(changed(1).map(s => s + 1)).toEqual([1, 3, 6, 8, 9]);
    expect(labelsAt(1).filter(Boolean)).toEqual(['2.90', '9.90', '2.90', '9.90', '2.90']);
  });

  it('the second press gives the start tile 2.51, and later presses raise it to 5.44', () => {
    expect(changed(2).map(s => s + 1)).toEqual([2, 7, 10, 12, 13]);
    expect(SP[2][START]).toBeCloseTo(2.51, 2);
    expect(V[START]).toBeCloseTo(5.44, 2);
  });

  it('the seventh press changes nothing, so the numbers have settled', () => {
    expect(LAST).toBe(7);
    expect(SP[LAST]).toEqual(SP[LAST - 1]);
    expect(SP[LAST - 1]).not.toEqual(SP[LAST - 2]);
  });

  it('prints the sum behind each new number', () => {
    expect(sumsAt(1)).toContain('<b>Tile 3</b>, move Right: 10 \u2212 0.1 = 9.90.');
    expect(sumsAt(2)).toContain('<b>Tile 2</b>, move Right: \u22120.1 + 0.9 \u00d7 9.90 = 8.81.');
  });

  it('the walk toward the biggest numbers passes beside the small chest and earns the number on the start tile', () => {
    expect(GREEDY.outcome).toBe('big');
    expect(GREEDY.steps.map(c => c.s2 + 1)).toEqual([9, 10, 6, 2, 3, 4]);
    expect(GREEDY.ret).toBeCloseTo(V[START], 6);
    expect(tales.walk()).toBe('The explorer walked through tiles 9, 10, 6, 2, 3 and 4. It passed beside the small chest on tile 9 and did not step on it.');
  });

  it('the settled tale says how the tile beside the small chest rose from 2.90 to 7.83', () => {
    expect(tales.third()).toContain('tile 1, first showed 2.90, then rose to 7.83');
  });

  it('every tile checked matches the gold of the walk from it', () => {
    const checks = FLOORS.map(t => ({ from: t, r: checkWalk(t) }));
    for (const c of checks) expect(c.r.ret).toBeCloseTo(V[c.from], 6);
    expect(checkRows(checks.slice(0, 1))).toEqual([['Tile 1', '7.83', '7.83']]);
    expect(POL.filter(m => m != null)).toHaveLength(13);
  });
});
