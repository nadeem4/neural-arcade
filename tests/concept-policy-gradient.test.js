import { describe, it, expect, vi, afterEach } from 'vitest';

vi.hoisted(() => vi.stubGlobal('matchMedia', () => ({ matches: false })));
afterEach(() => vi.unstubAllGlobals());

import { SEEDS, makeExplorer, makeOdds, learn, turn, oddsAt, oddsOf, reached, worth, routeWorth, ROUTE, makeHill, hillStep, chance, manyTale, pairTale, threeTale } from '../concepts/policy-gradient/sim.js';
import { roomSvg } from '../worlds/temple/room-svg.js';
import { ROOMS } from '../worlds/temple/rooms.js';

const run = (seed, n) => { const x = makeExplorer(seed); for (let i = 0; i < n; i++) learn(x); return x; };

describe('lesson 20: policy gradient in the chamber', () => {
  it('a walk worth 0 gold changes no arrow, and a walk that found gold thickens every move it made', () => {
    const theta = makeOdds(), before = JSON.stringify(theta);
    turn(theta, { steps: [{ s: 12, a: 0 }, { s: 8, a: 3 }], gold: 0 });
    expect(JSON.stringify(theta)).toBe(before);
    turn(theta, { steps: [{ s: 12, a: 0 }], gold: 6 });
    const p = oddsAt(theta, 12);
    expect(p[0]).toBeGreaterThan(0.25);
    expect(p.slice(1).every(v => v < 0.25)).toBe(true);
    expect(p.reduce((a, b) => a + b)).toBeCloseTo(1);
  });
  it('the shortest walks are 2 moves to the small chest and 6 to the big chest, worth 2.7 and 5.9 gold', () => {
    expect(ROUTE).toEqual({ big: 6, small: 2 });
    expect([routeWorth('small'), routeWorth('big')].map(v => v.toFixed(1))).toEqual(['2.7', '5.9']);
  });
  it('the first three walks of the lesson explorer find nothing, fall in the pit, then reach the small chest, and the next twenty all reach it', () => {
    const x = run(SEEDS.one, 3);
    expect(x.walks.map(w => worth(w).toFixed(1))).toEqual(['0.0', '0.0', '2.2']);
    expect(threeTale(x.walks)).toContain('never learns that the pit is bad');
    for (let i = 0; i < 20; i++) learn(x);
    const later = x.walks.slice(3);
    expect(reached(later)).toEqual({ big: 0, small: 20 });
    expect(manyTale(later)).toContain('reached the small chest 20 times and the big chest 0 times');
  });
  it('two explorers with one rule end up with different habits: the first mostly finds the big chest, the second the small one', () => {
    const pair = SEEDS.pair.map(s => run(s, 20));
    expect(pair.map(p => reached(p.walks))).toEqual([{ big: 14, small: 5 }, { big: 0, small: 18 }]);
    expect(pairTale(pair)).toContain('The first explorer reached the big chest 14 times and the small chest 5 times.');
  });
  it('the one-tile habit climbs toward the move that pays, from 20% to 55% in five walks', () => {
    const h = makeHill();
    expect(chance(h)).toBeCloseTo(0.2);
    for (let i = 0; i < 5; i++) hillStep(h);
    expect(Math.round(chance(h) * 100)).toBe(55);
  });
  it('the still room draws four arrows on each floor tile and none on chests or the pit', () => {
    const odds = oddsOf(run(SEEDS.one, 3).theta);
    expect(roomSvg(ROOMS.chamber.rows, odds, 'x').match(/<polygon/g)).toHaveLength(odds.filter(Boolean).length * 4);
  });
});
