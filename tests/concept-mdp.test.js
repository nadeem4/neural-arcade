import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { batch, resultRow, sayBatch } from '../concepts/mdp/sim.js';

const avg = (path, slip) => batch(path, slip).avg;

describe('1,000 walks along each path', () => {
  it('with slip the safe path earns more than the short path', () => {
    expect(avg('short', true)).toBeCloseTo(1.43, 2);
    expect(avg('safe', true)).toBeCloseTo(3.4, 2);
  });
  it('without slip the short path earns more than the safe path', () => {
    expect(avg('short', false)).toBeCloseTo(6.15, 2);
    expect(avg('safe', false)).toBeCloseTo(4.79, 2);
  });
  it('is the same every time, because one seed draws all 1,000 walks', () => {
    expect(batch('short', true).falls).toBe(batch('short', true).falls);
    expect(batch('short', true).runs).toHaveLength(1000);
  });
  it('slip sends walks into the pits and no slip never does', () => {
    expect(batch('short', true).falls).toBeGreaterThan(batch('safe', true).falls);
    expect(batch('short', false).falls).toBe(0);
  });
  it('the write-up numbers are these averages and 0.9 four times', () => {
    const w = readFileSync(new URL('../concepts/mdp/writeup.html', import.meta.url), 'utf8');
    for (const [slip, path] of [[true, 'short'], [true, 'safe'], [false, 'short'], [false, 'safe']]) expect(w).toContain(`<td data-math>${avg(path, slip).toFixed(2)}</td>`);
    expect(w).toContain(`<td data-math>0.9^4 = ${(0.9 ** 4).toFixed(2)}</td>`);
  });
});

describe('what the room says', () => {
  const out = { falls: 187, avg: 1.4321 };
  it('gives the result row and asks for the other path first', () => {
    expect(resultRow(true, 'short path', out)).toBe('With slip on, the short path fell 187 times in 1,000 walks. The average return was 1.43.');
    expect(sayBatch(true, 'short path', out, 1.43, undefined)).toBe('The short path fell 187 times in 1,000 walks, and the average return is 1.43. Now run the other path.');
  });
  it('names the winner once both ran, and asks for slip after the first round', () => {
    expect(sayBatch(false, 'safe path', out, 6.15, 4.79)).toBe('With slip off, the short path earns more on average: 6.15 against 4.79. Now turn slip on and run both again.');
    expect(sayBatch(true, 'safe path', out, 1.43, 3.4)).toBe('With slip on, the safe path earns more on average: 3.40 against 1.43. The arrows did not change. The odds did, so the better policy changed.');
  });
});
