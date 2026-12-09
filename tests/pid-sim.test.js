import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim } from '../worlds/outpost/index.js';
import { tryPid, settled, parked, pastMark, rows, WORDS, NEAR, PARK, SLOPE, FROM, FLAT_TIME, SLOPE_TIME } from '../concepts/pid/sim.js';

let flat, hill, p3, p6, p1, d12, d20, i0, i2;

beforeAll(async () => {
  const mj = await loadMujoco();
  flat = makeSim(mj); hill = makeSim(mj, { slope: SLOPE });
  [p3, p6, p1] = [3, 6, 1].map(P => tryPid(flat, { P, D: 0, I: 0 }));
  [d12, d20] = [12, 20].map(D => tryPid(flat, { P: 6, D, I: 0 }));
  [i0, i2] = [0, 2].map(I => tryPid(hill, { P: 6, D: 9, I }));
});

describe('lesson 4, P', () => {
  it('P alone does not stop on the mark: it passes it, runs off, or has not reached it', () => {
    expect(settled(p3)).toBe(false);
    expect(p3.over).toBeGreaterThan(0.5);
    expect(p6).toMatchObject({ off: true });
    expect(p1.over).toBeGreaterThan(0.5);
    expect(settled(p6)).toBe(false);
  });

  it('the sentence says how far the try went past the mark, or that it ran off', () => {
    expect(pastMark(p3)).toBe(`ran ${p3.over.toFixed(1)} metres past the mark`);
    expect(pastMark(p6)).toBe('reached the mark, kept going and ran off the strip');
    expect(pastMark({ fell: false, off: false, over: -0.4 })).toBe('had not reached the mark when the clock stopped');
  });
});

describe('lesson 4, D', () => {
  it('D 12 stops within the near distance with little overshoot', () => {
    expect(settled(d12)).toBe(true);
    expect(Math.abs(d12.x)).toBeLessThan(NEAR);
    expect(d12.t).toBe(FLAT_TIME / 100);
  });

  it('D raised far enough knocks the robot over', () => {
    expect(d20.fell).toBe(true);
    expect(settled(d20)).toBe(false);
  });
});

describe('lesson 4, I', () => {
  it('on the slope with I 0 the robot parks off the mark and stays there', () => {
    expect(i0).toMatchObject({ fell: false, off: false, t: SLOPE_TIME / 100 });
    expect(Math.abs(i0.x)).toBeGreaterThan(PARK);
    expect(parked(i0)).toBe(false);
  });

  it('on the slope with I 2 the robot parks on the mark', () => {
    expect(parked(i2)).toBe(true);
  });

  it('a try starts 1.5 metres before the mark on flat floor and on the mark on the slope', () => {
    expect(FROM).toBe(-1.5);
    expect(p3.from).toBe(FROM);
    expect(i0.from).toBe(0);
  });
});

describe('lesson 4, sentences', () => {
  it('scene tales quote the tries they were made from', () => {
    expect(WORDS.pTale(p3, p6)).toBe(`At P 3 the robot ${pastMark(p3)}. At P 6 it ${pastMark(p6)}.`);
    expect(WORDS.dTale(d12, d20)).toBe(`With D at 12 the robot slowed as it came in and stopped ${Math.round(Math.abs(d12.x) * 100)} centimetres from the mark. With D at 20 the braking itself knocked it over.`);
    expect(WORDS.dTale(d12)).not.toContain('knocked');
    expect(WORDS.iTale(i0, i2)).toBe(`With I at 0 the robot parked ${Math.round(Math.abs(i0.x) * 100)} centimetres downhill and stayed there. With I at 2 it parked ${Math.round(Math.abs(i2.x) * 100)} centimetres from the mark.`);
  });

  it('the tasks name the thresholds the checks use', () => {
    expect(WORDS.dTask).toContain(`${NEAR * 100} centimetres`);
    expect(WORDS.iTask).toContain(`${PARK * 100} centimetres`);
    expect(WORDS.iTask).toContain(`${SLOPE} degrees`);
  });

  it('the table has one row each for P, D and I, read from measured tries', () => {
    const t = rows(p3, d12, i2);
    expect(t.map(r => r[0])).toEqual(['P', 'D', 'I']);
    expect(t[0][2]).toContain(pastMark(p3));
    expect(t[1][2]).toContain(`${Math.round(Math.abs(d12.x) * 100)} centimetres`);
    expect(t[2][2]).toContain(`${Math.round(Math.abs(i2.x) * 100)} centimetres`);
  });
});
