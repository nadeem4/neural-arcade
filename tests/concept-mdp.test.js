import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { batch, sayBatch, mdpTable, allRun, ROOM, PATHS } from '../concepts/mdp/sim.js';
import { scorePolicy } from '../games/maze/planning.js';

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
  it('slip sends walks into the pits and no slip never does', () => {
    expect(batch('short', true).falls).toBe(275);
    expect(batch('safe', true).falls).toBe(0);
    expect(batch('short', false).falls).toBe(0);
  });
});

describe('the write-up', () => {
  it('quotes the exact value of the short path with slip, to one decimal', () => {
    const exact = scorePolicy(ROOM, ROOM.cells.map((c, s) => (c === '.' ? PATHS.short.arrow(s) : null)))[ROOM.start];
    const html = readFileSync(new URL('../concepts/mdp/writeup.html', import.meta.url), 'utf8');
    expect(html).toContain(`The average lands near ${exact.toFixed(1)}`);
  });
});

describe('what the room says', () => {
  const out = { falls: 187, avg: 1.4321 };
  it('asks for the other path first', () => {
    expect(sayBatch(true, 'short path', out, 1.43, undefined)).toBe('The short path fell 187 times in 1,000 walks, and the average return is 1.43. Now run the other path.');
  });
  it('names the winner once both ran, and asks for slip after the first round', () => {
    expect(sayBatch(false, 'safe path', out, 6.15, 4.79)).toBe('With slip off, the short path earns more on average: 6.15 against 4.79. Now turn slip on and run both again.');
    expect(sayBatch(true, 'safe path', out, 1.43, 3.4)).toBe('With slip on, the safe path earns more on average: 3.40 against 1.43. The arrows did not change. The odds did, so the better policy changed.');
  });
});

describe('both paths on both floors', () => {
  it('are all run only when the dry and the slippery floor each have both paths', () => {
    const run = { falls: 0, avg: 1 };
    expect(allRun({ falsesafe: run, falseshort: run, truesafe: run })).toBe(false);
    expect(allRun({ falsesafe: run, falseshort: run, truesafe: run, trueshort: run })).toBe(true);
  });
});

describe('the table of 1,000 walks', () => {
  it('shows falls and average return, and marks the larger average in a row', () => {
    const t = mdpTable({ truesafe: { falls: 0, avg: 3.4 }, trueshort: { falls: 275, avg: 1.43 } });
    expect(t).toContain('275 falls, average return 1.43');
    expect(t).toContain('0 falls, average return 3.40 (larger)');
    expect(mdpTable({})).toContain('Not run yet');
  });
});
