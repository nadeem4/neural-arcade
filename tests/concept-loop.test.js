import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { GOOD, MOVES, PITS, rc, f1 } from '../concepts/learning-by-reward/sim.js';
import { LEN, ansOf, cutWalk } from '../concepts/loop/sim.js';

const writeup = readFileSync(new URL('../concepts/loop/writeup.html', import.meta.url), 'utf8').replaceAll('&minus;', '−');
const move = st => MOVES[st.a][0];

describe('the loop in the temple corridor', () => {
  it('turn 1 of the learned walk is Right and earns -0.1', () => {
    expect(move(GOOD.steps[0])).toBe('Right');
    expect(ansOf(GOOD.steps[0])).toBe('−0.1 points, one tile to the right');
  });

  it('the last turn earns +9.9 and ends at the door', () => {
    expect(LEN).toBe(10);
    expect(ansOf(GOOD.steps.at(-1))).toBe('+9.9 points, at the door');
  });

  it('the lantern going out after turn 1 repeats Right into the first pit, scoring -10.3', () => {
    const cut = cutWalk(1);
    expect(cut.steps).toHaveLength(3);
    expect(cut.steps.slice(1).every(s => s.blind && move(s) === 'Right')).toBe(true);
    expect(cut.out).toBe('pit');
    expect(f1(cut.score)).toBe('−10.3');
  });

  it('the lantern going out after turn 9 still reaches the door, because the last move was right', () => {
    const cut = cutWalk(LEN - 1);
    expect(cut.out).toBe('door');
    expect(f1(cut.score)).toBe('+9.0');
  });

  it('the turn claims in the write-up are the walk', () => {
    const [r5, c5] = rc(GOOD.steps[4].s2);
    expect(r5).toBe(0);
    expect(PITS.map(rc)).toContainEqual([0, c5 + 2]);
    for (const text of ['Turn 1: Right', f1(GOOD.steps[0].r), `Turn 10: ${move(GOOD.steps[9])}`, f1(GOOD.steps[9].r), `picks ${move(GOOD.steps[5])} on turn 6`, `is ${GOOD.steps.length} of these turns`]) expect(writeup).toContain(text);
  });
});
