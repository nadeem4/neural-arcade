import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim } from '../worlds/outpost/index.js';
import { tryKp, told, WORDS } from '../concepts/feedback/sim.js';

let low, high, mid, off;

beforeAll(async () => {
  const sim = makeSim(await loadMujoco());
  [low, high, mid, off] = [2, 40, 8, 4].map(kp => tryKp(sim, kp));
});

describe('lesson 3, one dial', () => {
  it('a weak push back falls without swinging through upright', () => {
    expect(low.fell).toBe(true);
    expect(low.sw).toBe(0);
    expect(low.t).toBeGreaterThan(0);
    expect(low.t).toBeLessThan(3);
  });

  it('a hard push back falls after swinging through upright at least once', () => {
    expect(high.fell).toBe(true);
    expect(high.sw).toBeGreaterThanOrEqual(1);
  });

  it('a middle setting stays up for 10 seconds, swings, and ends on the strip', () => {
    expect(mid).toMatchObject({ fell: false, off: false, t: 10 });
    expect(mid.sw).toBeGreaterThanOrEqual(1);
    expect(Math.abs(mid.x)).toBeLessThan(3);
  });

  it('a try that rolls off the strip is neither a fall nor a stay', () => {
    expect(off).toMatchObject({ fell: false, off: true });
    expect(off.t).toBeLessThan(10);
  });
});

describe('lesson 3, sentences', () => {
  it('each tale says what its try did, with the numbers the try measured', () => {
    expect(WORDS.lowTale(low)).toBe(`At 2 the robot fell after ${low.t.toFixed(1)} seconds. The push back was too weak to catch the lean.`);
    expect(WORDS.highTale(high)).toContain(`At 40 the robot fell after ${high.t.toFixed(1)} seconds. It swung through upright ${high.sw} times`);
    expect(WORDS.okTale(mid)).toBe(`At 8 the robot stayed up for 10 seconds. It still swung through upright ${mid.sw} times, and it ended ${Math.round(Math.abs(mid.x) * 100)} centimetres from where it started.`);
  });

  it('each table row says fell, rolled off or stayed up', () => {
    expect(told(low)).toBe(`Fell after ${low.t.toFixed(1)} seconds`);
    expect(told(off)).toBe('Rolled off the strip');
    expect(told(mid)).toBe(`Stayed up, ${mid.sw} swings`);
  });
});
