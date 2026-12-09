import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim } from '../worlds/outpost/index.js';
import { drive, ok, told, WORDS, ACCEL_ONLY, GYRO_ONLY, BLEND, DEFAULT } from '../concepts/sensor-fusion/sim.js';

let sim, accel, gyro, blend, start;

beforeAll(async () => {
  sim = makeSim(await loadMujoco());
  accel = drive(sim, ACCEL_ONLY);
  gyro = drive(sim, GYRO_ONLY);
  blend = drive(sim, BLEND);
  start = drive(sim, DEFAULT);
});

describe('lesson 6, the three recorded drives on seed 5', () => {
  it('the accelerometer alone makes the robot fall', () => {
    expect(accel.fell).toBe(true);
  });

  it('the gyro alone drives the robot off the strip, and its estimate is further off than the blend', () => {
    expect(gyro.off).toBe(true);
    expect(gyro.rms).toBeGreaterThan(blend.rms);
  });

  it('the blend stays up and on the strip for the full 10 seconds', () => {
    expect(ok(blend)).toBe(true);
    expect(blend.t).toBeCloseTo(10, 5);
  });

  it('the slider starts on a setting that fails, and the robot stays up only between 0.97 and 0.995', () => {
    expect(ok(start)).toBe(false);
    expect([.965, .97, .995, 1].map(a => ok(drive(sim, a)))).toEqual([false, true, true, false]);
  });
});

describe('lesson 6, sentences', () => {
  const rms = r => Math.round(r.rms * 180 / Math.PI);

  it('says what happened to each drive in words', () => {
    expect(told({ fell: true, t: 2.34 })).toBe('fell after 2.3 seconds');
    expect(told({ off: true, t: 7.06 })).toBe('ran off the strip after 7.1 seconds');
    expect(told(blend)).toBe('stayed up for the full 10 seconds');
  });

  it('the tales print the average error the drive measured', () => {
    expect(WORDS.shakyTale(accel)).toContain(`wrong by ${rms(accel)} degree`);
    expect(WORDS.driftTale(gyro)).toContain(`off by ${rms(gyro)} degree`);
    expect(WORDS.blendTale(blend, accel, 2)).toContain(`off by ${rms(blend)} degree`);
    expect(WORDS.blendTale(blend, accel, 2)).toContain('2 other tries failed.');
    expect(WORDS.blendTale(blend, accel, 0)).not.toContain('failed');
  });

  it('the table has one row for each drive', () => {
    expect(WORDS.rows(accel, gyro, blend).map(r => r[0])).toEqual(['Accelerometer only', 'Gyro only', 'Blend']);
  });
});
