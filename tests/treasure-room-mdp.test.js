import { describe, it, expect } from 'vitest';
import { ROOM, START, SLIP, valueIteration, greedyPolicy } from '../games/treasure-room/sim.js';
import { TAGS, tagNote, compareRoutes, simulateTrips, tripsVerdict } from '../games/treasure-room/level-mdp.js';

const plan = slip => greedyPolicy(ROOM, valueIteration(ROOM, { gamma: 0.9, slip }), { gamma: 0.9, slip });

describe('compareRoutes', () => {
  const { dry, icy } = compareRoutes(ROOM, 0.9, SLIP);
  it('the dry plan hugs the pit and the icy plan keeps away from it, going the longer way round', () => {
    expect(dry.pitAdjacent).toBe(true);
    expect(icy.pitAdjacent).toBe(false);
    expect(icy.cells.length).toBeGreaterThan(dry.cells.length);
  });
  it('ice lowers the value of the start, and the numbers match the room', () => {
    expect(icy.startValue).toBeLessThan(dry.startValue);
    expect(dry.startValue).toBeCloseTo(1.81, 2);
    expect(icy.startValue).toBeCloseTo(-2.259, 2);
    expect(dry.cells[0]).toEqual(START);
  });
});

describe('simulateTrips', () => {
  const dry = plan(0), icy = plan(SLIP);
  const a = simulateTrips(ROOM, dry, { slipEach: SLIP, n: 500, seed: 1 });
  const b = simulateTrips(ROOM, icy, { slipEach: SLIP, n: 500, seed: 1 });
  it('the dry plan falls in the pit more often on ice than the icy plan', () => {
    expect(a.pit).toBeGreaterThan(b.pit);
    expect(b.meanTotal).toBeGreaterThan(a.meanTotal);
    expect(a.treasure + a.pit).toBeLessThanOrEqual(500);
  });
  it('is the same for the same seed and different for another', () => {
    expect(simulateTrips(ROOM, dry, { slipEach: SLIP, n: 500, seed: 1 })).toEqual(a);
    expect(simulateTrips(ROOM, dry, { slipEach: SLIP, n: 500, seed: 2 })).not.toEqual(a);
  });
  it('on a dry floor every trip is the same', () => {
    expect(simulateTrips(ROOM, dry, { slipEach: 0, n: 20, seed: 1 })).toMatchObject({ treasure: 20, pit: 0 });
  });
});

describe('tags', () => {
  it('has five, in the order they light up', () => {
    expect(TAGS).toEqual(['states', 'actions', 'rewards', 'slip', 'gamma']);
  });
  it('the slip note says 80% and 10%, the gamma note carries the number', () => {
    const s = tagNote('slip', { slip: 0.1 });
    expect(s).toMatch(/80%/);
    expect(s).toMatch(/10%/);
    expect(tagNote('gamma', { gamma: 0.9 })).toContain('0.9');
    for (const t of TAGS) expect(tagNote(t, { slip: 0.1, gamma: 0.9 }).length).toBeGreaterThan(10);
  });
});

describe('tripsVerdict', () => {
  it('says which plan did better from the counts, and says so when they tie', () => {
    expect(tripsVerdict({ pit: 3, meanTotal: -1 }, { pit: 0, meanTotal: 2 })).toMatch(/made for ice/);
    expect(tripsVerdict({ pit: 0, meanTotal: 2 }, { pit: 3, meanTotal: -1 })).toMatch(/dry plan/);
    expect(tripsVerdict({ pit: 1, meanTotal: 2 }, { pit: 1, meanTotal: 2 })).toMatch(/same/i);
  });
});
