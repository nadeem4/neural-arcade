import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim, FELL } from '../worlds/outpost/index.js';
import { watched, doublingTime, pushed, WORDS } from '../concepts/body-in-the-world/sim.js';

let sim;
beforeAll(async () => { sim = makeSim(await loadMujoco()); });

describe('lesson 1, watched person', () => {
  it('keeps the robot up for about two seconds in each of three tries', () => {
    const { tries } = watched(sim);
    expect(tries).toHaveLength(3);
    for (const t of tries) {
      expect(t.t).toBeGreaterThanOrEqual(1.5);
      expect(t.t).toBeLessThanOrEqual(2.5);
    }
  });

  it('ends the scene on the third try because the best is under 5 seconds', () => {
    const { best } = watched(sim);
    expect(best).toBeLessThan(5);
    expect(WORDS.watchedTale(best)).toBe(`A person with ordinary reactions kept the robot up for ${best.toFixed(1)} seconds at best, in three tries.`);
  });
});

describe('lesson 1, the fall and the controller', () => {
  it('prints the measured doubling time of the lean', () => {
    const d = doublingTime(sim);
    expect(d).toBeGreaterThan(0.05);
    expect(d).toBeLessThan(0.5);
    expect(WORDS.fallTale(d)).toContain(`doubles about every ${d.toFixed(2)} seconds`);
  });

  it('holds the robot through two pushes and prints the greatest lean in degrees', () => {
    const lean = pushed(sim);
    expect(lean).toBeGreaterThan(0.05);
    expect(lean).toBeLessThan(FELL);
    expect(WORDS.pushTale(lean)).toContain(`as far as ${Math.round(lean * 57.3)} degrees`);
  });
});
