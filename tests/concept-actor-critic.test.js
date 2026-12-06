import { describe, it, expect, vi, afterEach } from 'vitest';

vi.hoisted(() => vi.stubGlobal('matchMedia', () => ({ matches: false })));
afterEach(() => vi.unstubAllGlobals());

import { SEEDS, AXIS, WALKS, makeExplorer, makeNums, stepAC, walkAC, spread, mean, range, isBad, labels, oneTale, badTale, manyTale, stripsHtml } from '../concepts/actor-critic/sim.js';
import { oddsAt } from '../concepts/policy-gradient/sim.js';
import { CHAMBER, START, SMALL } from '../concepts/state/sim.js';

const firstWalk = x => { const steps = []; let s = START; do { const u = stepAC(x, s); steps.push(u); s = u.s2; if (u.outcome) x.walks = 1; } while (!steps.at(-1).outcome); return steps; };
const tenMore = x => { for (let i = 0; i < 10; i++) walkAC(x); return x; };

describe('lesson 21: actor-critic in the chamber', () => {
  it('the surprise is the gold plus 0.9 times the next tile less this tile, and it moves the number and the arrow used', () => {
    const x = makeExplorer(1);
    x.V[SMALL + CHAMBER.nCols] = 2; x.V[START] = 1;
    const u = stepAC(x, START);
    expect(u.surprise).toBeCloseTo(u.gold + 0.9 * u.next - 1);
    expect(x.V[START]).toBeCloseTo(1 + 0.3 * u.surprise);
    expect(u.odd2 > u.odd).toBe(u.surprise > 0);
    expect(oddsAt(x.theta, START)[u.a]).toBe(u.odd2);
  });

  it('on the lesson seed the first walk reaches a chest, every step before the last is no surprise, and the last finds gold on a tile that expected nothing', () => {
    const steps = firstWalk(makeExplorer(SEEDS.one));
    expect(['small', 'big']).toContain(steps.at(-1).outcome);
    expect(steps.length).toBeGreaterThan(2);
    expect(steps.slice(0, -1).every(u => u.surprise === 0)).toBe(true);
    expect(steps.at(-1).surprise).toBeGreaterThan(0.5);
    expect(steps.at(-1).was).toBe(0);
    expect(oneTale(steps)).toContain(`The first ${steps.length - 1} were no surprise at all`);
  });

  it('after ten more walks the start tile expects gold without a chest beside it, and the tile beside the small chest expects more', () => {
    const x = makeExplorer(SEEDS.one); firstWalk(x); tenMore(x);
    expect(x.V[START]).toBeGreaterThan(0.5);
    expect(x.V[SMALL + CHAMBER.nCols]).toBeGreaterThan(x.V[START]);
    expect(manyTale(x.V)).toMatch(/expects [1-9]\.\d gold/);
  });

  it('the bad step walks into the pit or away from a chest, has a surprise under -0.5, and leaves its arrow thinner', () => {
    const x = makeExplorer(SEEDS.one);
    firstWalk(x); tenMore(x);
    const u = x.bad;
    expect(u).not.toBeNull();
    expect(isBad(u)).toBe(true);
    expect(u.surprise).toBeLessThan(-0.5);
    expect(u.odd2).toBeLessThan(u.odd);
    expect(u.s2).not.toBe(START);
    expect(badTale(u)).toMatch(/into the pit|away from the chest/);
  });

  it('over 300 walks lesson 20 rule spreads wider than this lesson and both averages push the arrow the same way', () => {
    const sp = spread();
    expect(sp.old).toHaveLength(WALKS);
    expect(range(sp.old)).toBeGreaterThan(range(sp.now) * 5);
    expect(Math.sign(mean(sp.old))).toBe(Math.sign(mean(sp.now)));
    expect(Math.sign(mean(sp.now))).toBe(1);
    for (const v of [...sp.old, ...sp.now]) { expect(v).toBeGreaterThan(AXIS[0]); expect(v).toBeLessThan(AXIS[1]); }
    expect(stripsHtml(sp).match(/<circle/g)).toHaveLength(WALKS * 2);
  });

  it('only floor tiles carry a number', () => {
    const l = labels(makeNums());
    expect(l.map((v, s) => (v == null) === (CHAMBER.cells[s] !== '.')).every(Boolean)).toBe(true);
  });
});
