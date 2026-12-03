import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { GOOD, CUT, MOVES, PITS, rc, f1 } from '../concepts/learning-by-reward/sim.js';
import { answer } from '../concepts/loop/sim.js';

const writeup = readFileSync(new URL('../concepts/loop/writeup.html', import.meta.url), 'utf8').replaceAll('&minus;', '\u2212');
const move = st => MOVES[st.a][0];

describe('the loop in the temple corridor', () => {
  it('turn 1 of the learned walk is Right and earns -0.1', () => {
    expect(move(GOOD.steps[0])).toBe('Right');
    expect(f1(GOOD.steps[0].r)).toBe('\u22120.1');
    expect(answer(GOOD.steps[0])).toBe('\u22120.1 points. The explorer now stands one tile to the right.');
  });

  it('the last turn earns +9.9 and ends at the door', () => {
    const last = GOOD.steps.at(-1);
    expect(GOOD.steps).toHaveLength(10);
    expect(f1(last.r)).toBe('+9.9');
    expect(answer(last)).toBe('+9.9 points. The explorer is at the door, so the walk is over.');
  });

  it('repeating the first move ends in a pit on turn 3 with a score of -10.3, and the answer is not seen', () => {
    expect(CUT.steps).toHaveLength(3);
    expect(CUT.out).toBe('pit');
    expect(f1(CUT.score)).toBe('\u221210.3');
    expect(answer(CUT.steps.at(-1), true)).toBe('\u221210.1 points. The explorer fell in a pit, so the walk is over. The explorer cannot see this answer.');
  });

  it('a wall stops the explorer where it stands', () => {
    expect(answer({ from: 0, s2: 0, a: 0, r: -0.1 })).toBe('\u22120.1 points. A wall stopped the explorer, so it stands where it was.');
  });

  it('the turn claims in the write-up are the walk', () => {
    const [r5, c5] = rc(GOOD.steps[4].s2);
    expect(r5).toBe(0);
    expect(PITS.map(rc)).toContainEqual([0, c5 + 2]);
    expect(move(GOOD.steps[5])).toBe('Down');
    for (const text of ['Turn 1: Right', f1(GOOD.steps[0].r), 'Turn 10: Right', f1(GOOD.steps[9].r), 'picks Down on turn 6', `is ${GOOD.steps.length} of these turns`]) expect(writeup).toContain(text);
  });
});
