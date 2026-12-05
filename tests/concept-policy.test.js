import { describe, it, expect } from 'vitest';
import { POLICIES, polById, runPolicy, turnArrow, offWalk, refuseProbe, refuseTurn, retRows, endText, arrowsOf } from '../concepts/policy/sim.js';

const ret = id => runPolicy(polById(id).pol);

describe('lesson 7: the three ready sets of arrows on the tiled chamber', () => {
  it('Always Right falls into the pit in 3 steps, returning -8.37', () => {
    const r = ret('right');
    expect([r.outcome, r.steps.length]).toEqual(['pit', 3]);
    expect(r.ret).toBeCloseTo(-8.37, 2);
  });
  it('the walk to the small chest takes 2 steps, returning 2.51', () => {
    const r = ret('small');
    expect([r.outcome, r.steps.length]).toEqual(['small', 2]);
    expect(r.ret).toBeCloseTo(2.51, 2);
  });
  it('the walk to the big chest takes 6 steps, returning 5.44', () => {
    const r = ret('big');
    expect([r.outcome, r.steps.length]).toEqual(['big', 6]);
    expect(r.ret).toBeCloseTo(5.44, 2);
  });
  it('puts an arrow on every floor tile and none on chests or the pit', () => {
    const a = arrowsOf(polById('big').pol);
    expect(a.filter(m => m != null)).toHaveLength(13);
    expect([a[3], a[4], a[15]]).toEqual([null, null, null]);
  });
});

describe('a policy answers every tile', () => {
  it('names the tiles the big walk never touches, and the big arrows still reach the chest from one', () => {
    expect(offWalk().length).toBeGreaterThanOrEqual(3);
    const r = runPolicy(polById('big').pol, offWalk()[0]);
    expect(r.outcome).toBe('big');
  });
});

describe('turning an arrow', () => {
  it('goes Up, Right, Down, Left and back to Up', () => {
    let a = 0; const seen = [];
    for (let i = 0; i < 5; i++) { seen.push(a); a = turnArrow(a); }
    expect(seen).toEqual([0, 3, 1, 2, 0]);
  });
});

describe('a refused tap changes nothing and says why', () => {
  it('scene 3 refuses a tile on the walk, a chest and a tile already tried', () => {
    const [first] = offWalk();
    expect(refuseProbe(first, [])).toBeNull();
    expect(refuseProbe(first, [{ from: first }])).toBe(`You already tried tile ${first + 1}. Tap a different tile.`);
    expect(refuseProbe(12, [])).toMatch(/^The walk to the big chest already crosses tile 13\. Tap a tile it never touches, such as tiles /);
    expect(refuseProbe(3, [])).toBe('Tile 4 is not floor. Tap a floor tile that the walk never touches.');
  });
  it('scene 4 refuses a tile that is not floor', () => {
    expect(refuseTurn(3)).toBe('Tile 4 is not floor, so it has no arrow to turn. Tap a floor tile.');
    expect(refuseTurn(5)).toBeNull();
  });
});

describe('the table of returns', () => {
  it('lists each run and marks the largest return', () => {
    const t = retRows({ right: ret('right'), big: ret('big'), mine: ret('small') });
    expect(t.rows).toEqual([['Always Right', 'ended at the pit', '\u22128.37'], ['To the big chest', 'ended at the big chest', '5.44'], ['Your arrows', 'ended at the small chest', '2.51']]);
    expect(t.win).toBe(1);
  });
  it('says a loop went in a circle', () => {
    expect(endText({ outcome: 'loop' })).toBe('went in a circle');
  });
});
