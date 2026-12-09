import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim, FELL, DT } from '../worlds/outpost/index.js';
import { watched, person, doublingTime, pushed, STARTS, WORDS } from '../concepts/body-in-the-world/sim.js';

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

  it('lasts a different time in each try, because the reaction delays differ', () => {
    const [a, b, c] = watched(sim).tries.map(r => r.t);
    for (const [x, y] of [[a, b], [a, c], [b, c]]) expect(Math.abs(x - y)).toBeGreaterThan(0.05);
  });

  it('falls faster with no input than in any watched try, so the hand helps', () => {
    const { tries } = watched(sim);
    STARTS.forEach((lean, i) => {
      sim.reset(lean);
      let t = 0;
      while (Math.abs(sim.s.th) <= FELL) { sim.tick(0); t += DT; }
      expect(t).toBeLessThan(tries[i].t);
    });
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
    expect(WORDS.pushTale(lean)).toContain(`as far as ${Math.round(lean * 180 / Math.PI)} degrees`);
  });
});

describe('lesson 1, the person stepper', () => {
  it('counts a press each time the held button changes', () => {
    const { tries } = watched(sim);
    for (const t of tries) expect(t.presses).toBeGreaterThanOrEqual(1);
    const p = person(0);
    for (const th of [...Array(25).fill(1), ...Array(25).fill(-1)]) p.step({ th, w: 0 });
    expect(p.presses).toBe(2);
  });
});
