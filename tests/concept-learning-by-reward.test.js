import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { TRIES, GOOD, MEANS, CUT, TRAIN, f1 } from '../concepts/learning-by-reward/sim.js';

const writeup = readFileSync(new URL('../concepts/learning-by-reward/writeup.html', import.meta.url), 'utf8').replaceAll('&minus;', '\u2212');

describe('learning by reward in the temple corridor', () => {
  it('try 1 falls in a pit after 7 steps and scores -10.7', () => {
    expect(TRIES[0].out).toBe('pit');
    expect(TRIES[0].steps).toHaveLength(7);
    expect(f1(TRIES[0].score)).toBe('\u221210.7');
  });

  it('the learned walk is Right, Up, Right, Right, Right, Down, Right, Right, Right, Right and scores +9.0', () => {
    expect(GOOD.steps.map(s => ['Up', 'Down', 'Left', 'Right'][s.a])).toEqual(['Right', 'Up', 'Right', 'Right', 'Right', 'Down', 'Right', 'Right', 'Right', 'Right']);
    expect(GOOD.out).toBe('door');
    expect(f1(GOOD.score)).toBe('+9.0');
  });

  it('the mean of each 10 tries starts at -11.4 and ends at +6.8', () => {
    expect(MEANS).toHaveLength(20);
    expect(f1(MEANS[0])).toBe('\u221211.4');
    expect(f1(MEANS.at(-1))).toBe('+6.8');
  });

  it('repeating the learned first move ends in a pit on turn 3 with a score of -10.3', () => {
    expect(CUT.out).toBe('pit');
    expect(CUT.steps).toHaveLength(3);
    expect(f1(CUT.score)).toBe('\u221210.3');
  });

  it('the numbers in the write-up are the numbers of the run', () => {
    for (const text of [`>${TRIES[0].steps.length} steps<`, f1(-0.1 * TRIES[0].steps.length), f1(TRIES[0].score), `After ${TRAIN} tries`, `>${GOOD.steps.length} steps<`, f1(-0.1 * GOOD.steps.length), f1(GOOD.score)]) expect(writeup).toContain(text);
  });
});
