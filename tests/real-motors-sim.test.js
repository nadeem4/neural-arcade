import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim } from '../worlds/outpost/index.js';
import { pushTest, calm, CALM, WORDS, WEAK, SLOW, READ } from '../concepts/real-motors/sim.js';

let full, weak, ontime, late, fast, slow, tune55, tune50, tune90, tune100;

beforeAll(async () => {
  const sim = makeSim(await loadMujoco());
  full = pushTest(sim, {}, 60, 250);
  weak = pushTest(sim, { lim: WEAK }, 60, 250);
  ontime = pushTest(sim, {}, 40, 500);
  late = pushTest(sim, { late: 2 }, 40, 500);
  fast = pushTest(sim, { every: READ }, 40, 500);
  slow = pushTest(sim, { every: SLOW }, 40, 500);
  tune55 = pushTest(sim, { late: 2, g: .55 }, 40, 500);
  tune90 = pushTest(sim, { late: 2, g: .9 }, 40, 500);
  tune50 = pushTest(sim, { late: 2, g: .5 }, 40, 500);
  tune100 = pushTest(sim, { late: 2, g: 1 }, 40, 500);
});

describe('lesson 5, the motor limit', () => {
  it('full force takes the 60 newton push and the limited motor falls on it', () => {
    expect(full.fell).toBe(false);
    expect(weak.fell).toBe(true);
  });
});

describe('lesson 5, the late motor', () => {
  it('40 ms late shakes the wheels past the calm count; on time stays calm', () => {
    expect(calm(late)).toBe(false);
    expect(late.rev).toBeGreaterThan(CALM);
    expect(calm(ontime)).toBe(true);
  });
});

describe('lesson 5, the slow loop', () => {
  it('a slow loop shakes the wheels where the fast loop is calm', () => {
    expect(calm(fast)).toBe(true);
    expect(calm(slow)).toBe(false);
  });
});

describe('lesson 5, retune', () => {
  it('55 percent and below are calm on the late motor; 90 and 100 percent are not', () => {
    expect(calm(tune50)).toBe(true);
    expect(calm(tune55)).toBe(true);
    expect(calm(tune90)).toBe(false);
    expect(calm(tune100)).toBe(false);
  });
});

describe('lesson 5, sentences', () => {
  const deg = r => Math.round(Math.abs(r.lean) * 180 / Math.PI);

  it('the weak-motor tale says what each push did', () => {
    expect(WORDS.weakTale(full, weak)).toBe(`At full force the robot took the push and leaned as far as ${deg(full)} degrees. Limited to 2 newton metres, the motor could not answer the same push, and the robot fell.`);
    expect(WORDS.weakTale(full, full)).toContain(`it leaned as far as ${deg(full)} degrees`);
  });

  it('the late tale gives the reversals and lean it measured, and the on-time try when there is one', () => {
    expect(WORDS.lateTale(late, ontime)).toBe(`With the motor 40 milliseconds late, the wheels changed direction ${late.rev} times in 5 seconds and the robot leaned as far as ${deg(late)} degrees. On time, the wheels changed direction ${ontime.rev} time${ontime.rev === 1 ? '' : 's'} in 5 seconds and the robot leaned as far as ${deg(ontime)} degrees.`);
    expect(WORDS.lateTale(late)).not.toContain('On time');
  });

  it('the slow tale names the loop times and the retune tale names the strength', () => {
    expect(WORDS.slowTale(slow, fast)).toContain(`Checking every ${SLOW * 10} milliseconds, the wheels changed direction ${slow.rev} times`);
    expect(WORDS.slowTale(slow, fast)).toContain('Every 20 milliseconds');
    expect(WORDS.tuneTale(tune50, tune100)).toBe(`At 50 percent, the wheels changed direction ${tune50.rev} times in 5 seconds and the robot leaned as far as ${deg(tune50)} degrees. At full strength, the wheels changed direction ${tune100.rev} times in 5 seconds and the robot leaned as far as ${deg(tune100)} degrees.`);
  });
});
