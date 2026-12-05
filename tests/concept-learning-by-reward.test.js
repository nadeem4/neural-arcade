import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { TRIES, GOOD, MEANS, TRAIN, AUTO, CAP, env, START, arrowsAt, foundIn, f1 } from '../concepts/learning-by-reward/sim.js';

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

  it('after the last try the arrow on every tile of the learned walk points along it', () => {
    const arrows = arrowsAt(TRAIN - 1);
    for (const st of GOOD.steps) expect(arrows.get(st.from)[0]).toBe(st.a);
    expect(arrowsAt(0).size).toBe(0);
  });

  it('a pit is found by the try that falls in it, and not before', () => {
    expect(foundIn(0).size).toBe(0);
    expect([...foundIn(TRAIN)].sort()).toEqual([...new Set(TRIES.filter(t => t.out === 'pit').map(t => t.steps.at(-1).s2))].sort());
  });

  it('the walk Watch instead plays falls twice and then reaches the door', () => {
    let s = START, moves = 0, score = 0;
    const ends = [];
    for (const a of AUTO) {
      if (ends.at(-1)?.[0] === 'door') break;
      const res = env(s, a);
      moves++; score += res.r; s = res.s2;
      const out = res.out || (moves >= CAP ? 'cap' : null);
      if (out) { ends.push([out, moves, f1(score)]); s = START; moves = 0; score = 0; }
    }
    expect(ends).toEqual([['pit', 3, '−10.3'], ['pit', 7, '−10.7'], ['door', 10, '+9.0']]);
  });

  it('the numbers in the write-up are the numbers of the run', () => {
    for (const text of [`>${TRIES[0].steps.length} steps<`, f1(-0.1 * TRIES[0].steps.length), f1(TRIES[0].score), `After ${TRAIN} tries`, `>${GOOD.steps.length} steps<`, f1(-0.1 * GOOD.steps.length), f1(GOOD.score)]) expect(writeup).toContain(text);
  });
});
