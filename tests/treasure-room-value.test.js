import { describe, it, expect } from 'vitest';
import { stateId } from '../assets/grid.js';
import { ROOM, START, sweepOnce, valueIteration } from '../games/treasure-room/sim.js';
import { heatOf, uphillWalk, sweepsToSettle } from '../games/treasure-room/level-value.js';

const zeros = () => new Array(ROOM.w * ROOM.h).fill(0);

describe('heatOf', () => {
  const settled = valueIteration(ROOM, { gamma: 0.9 });
  it('stays within 0..1, brightest next to the treasure, dimmest far away', () => {
    const h = heatOf(settled);
    expect(Math.max(...h)).toBe(1);
    expect(Math.min(...h)).toBe(0);
    expect(h[stateId(ROOM, { x: 3, y: 3 })]).toBe(1);
  });
  it('is all zeros when the values are flat', () => {
    expect(heatOf(zeros()).every(x => x === 0)).toBe(true);
  });
});

describe('uphillWalk', () => {
  it('reaches the treasure with strictly rising values at discount 0.9', () => {
    const v = valueIteration(ROOM, { gamma: 0.9 });
    const w = uphillWalk(ROOM, v, START);
    expect(w.outcome).toBe('treasure');
    expect(w.path[0]).toEqual(START);
    const vals = w.path.slice(0, -1).map(c => v[stateId(ROOM, c)]);
    for (let i = 1; i < vals.length; i++) expect(vals[i]).toBeGreaterThan(vals[i - 1]);
  });
  it('stands still when there is no value around it yet', () => {
    const w = uphillWalk(ROOM, zeros(), START);
    expect(w.path).toEqual([START]);
    expect(w.outcome).toBe('still');
  });
  it('stands still after one sweep, when no neighbour of the robot is better yet', () => {
    const v = sweepOnce(ROOM, zeros(), { gamma: 0.9 });
    expect(uphillWalk(ROOM, v, START).outcome).toBe('still');
  });
});

describe('sweepsToSettle', () => {
  it('is a small positive whole number', () => {
    for (const g of [0.3, 0.9, 0.99]) {
      const n = sweepsToSettle(ROOM, g);
      expect(Number.isInteger(n) && n > 0 && n < 60, String(g)).toBe(true);
    }
  });
  it('a low discount settles sooner, and a high one never sooner (a dry room settles once the farthest tile is reached, so 0.9 and 0.99 tie)', () => {
    expect(sweepsToSettle(ROOM, 0.3)).toBeLessThan(sweepsToSettle(ROOM, 0.9));
    expect(sweepsToSettle(ROOM, 0.99)).toBeGreaterThanOrEqual(sweepsToSettle(ROOM, 0.9));
  });
});
