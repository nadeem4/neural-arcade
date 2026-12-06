import { describe, it, expect } from 'vitest';
import { f1 } from '../games/maze/lesson-room.js';
import { ROOMS } from '../worlds/temple/rooms.js';
import * as R from '../concepts/reward-design/sim.js';

const num = html => [...html.matchAll(/<td>([^<]*)<\/td>/g)].map(m => parseFloat(m[1].replace('−', '-')));
const rowsOf = (pay, r) => R.slipHtml(pay, r);

describe('the mosaic room', () => {
  it('is a stone path of 10 steps around five pillars and a painted floor of 6 steps straight across', () => {
    expect(ROOMS.mosaic.rows).toEqual(['.......', '.#####.', 'SgggggT']);
    expect([R.AROUND, R.ACROSS, R.PAINTED]).toEqual([10, 6, 5]);
  });
  it('a pillar stops the explorer, a painted tile costs the fine and the chest pays and ends the walk', () => {
    const pay = { chest: R.CHEST, fine: 2, perTile: 0 };
    expect(R.stepToy({ x: 0, y: 1 }, 3, pay)).toMatchObject({ moved: false, r: -1 });
    expect(R.stepToy({ x: 0, y: 2 }, 3, pay)).toMatchObject({ painted: true, r: -3 });
    expect(R.stepToy({ x: 5, y: 2 }, 3, pay)).toMatchObject({ done: true, r: R.CHEST - 1 });
  });
  it('the same seed gives the same walk', () => {
    const pay = { chest: R.CHEST, fine: 1.5, perTile: 0 };
    expect(R.trainToy(pay, { seed: 3 }).route).toEqual(R.trainToy(pay, { seed: 3 }).route);
  });
});

describe('scene 1, pay for speed', () => {
  const r = R.run(0, 0);
  it('the explorer crosses the painted floor in the fewest steps, for the gold the scene prints', () => {
    expect(r.arrived).toBe(true);
    expect(r.steps).toBe(R.ACROSS);
    expect(r.painted).toBe(R.PAINTED);
    expect(r.reward).toBe(R.CHEST - R.ACROSS);
    const tale = R.oneTale(r);
    expect(tale).toContain(`${R.ACROSS} steps`);
    expect(tale).toContain(`earned ${f1(R.CHEST - R.ACROSS)} gold`);
    expect(tale).toContain(`would have earned ${f1(R.CHEST - R.AROUND)}`);
  });
  it('the path around is longer and pays less', () => {
    expect(R.AROUND).toBeGreaterThan(R.ACROSS);
    expect(R.CHEST - R.AROUND).toBeLessThan(r.reward);
  });
});

describe('scene 2, fine the painted floor', () => {
  const low = R.lowestFine();
  it('the explorer walks no painted tile from the lowest fine up, and still arrives', () => {
    for (const f of R.FINES) {
      const r = R.run(f, 0);
      expect(r.arrived, `fine ${f}`).toBe(true);
      if (f >= low) expect(r.painted, `fine ${f}`).toBe(0);
      else expect(r.painted, `fine ${f}`).toBe(R.PAINTED);
    }
    expect(low).toBeGreaterThan(0);
  });
  it('the lowest fine is where the fine on the painted floor costs more than the steps it saves', () => {
    expect(R.PAINTED * low).toBeGreaterThan(R.AROUND - R.ACROSS);
    expect(R.PAINTED * (low - 0.5)).toBeLessThan(R.AROUND - R.ACROSS);
  });
  it('the sentence names the lowest fine', () => {
    expect(R.fineTale(low, R.run(low, 0))).toContain(`${f1(low)} gold`);
  });
});

describe('scene 3, pay for walking', () => {
  const loop = R.loopPay();
  it('at the loop pay the explorer never opens the chest, walks to the step cap and earns more than a delivery', () => {
    const r = R.run(R.FINE3, loop);
    expect(r.arrived).toBe(false);
    expect(r.steps).toBe(R.CAP);
    expect(r.reward).toBeGreaterThan(R.CHEST - R.AROUND * (R.COST - loop));
  });
  it('at every lower pay on the slider it opens the chest', () => {
    for (const p of R.PAYS.filter(p => p < loop)) expect(R.run(R.FINE3, p).arrived, `pay ${p}`).toBe(true);
  });
  it('the sentence names the pay and what a delivery would have earned', () => {
    const tale = R.loopTale(loop, R.run(R.FINE3, loop));
    expect(tale).toContain(`${f1(loop)} gold`);
    expect(tale).toContain(`would have earned ${f1(R.CHEST - R.AROUND * (R.COST - loop))}`);
  });
});

describe('the result table', () => {
  it('lists the steps and tiles of the walk and adds up to its gold', () => {
    for (const [f, p] of [[0, 0], [1, 0], [R.FINE3, 0], [R.FINE3, 1], [R.FINE3, 2]]) {
      const pay = { chest: R.CHEST, fine: f, perTile: p }, r = R.run(f, p), html = rowsOf(pay, r), n = num(html);
      expect(html).toContain(`Steps: ${r.steps} at 1 each`);
      if (f) expect(html).toContain(`${r.painted} painted tiles at ${f1(f)} each`);
      if (p) expect(html).toContain(`${r.tiles} tiles at ${f1(p)} each`);
      expect(n.at(-1)).toBeCloseTo(r.reward, 5);
      expect(n.slice(0, -1).reduce((a, b) => a + b, 0), `fine ${f} pay ${p}`).toBeCloseTo(r.reward, 5);
    }
  });
});
