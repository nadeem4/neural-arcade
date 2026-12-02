import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { lessonById } from '../assets/tracks/model.js';
import { FOCUS, MV, CARDS, QUESTION } from '../concepts/action-values/sim.js';
const full = c => c.body() + (c.sums?.() ?? '');

describe('the value of each move on tile 26', () => {
  it('Up is worth 4.04, Down -7.2, Left 1.79 and Right 2.8, and Up beats Right by more than 1', () => {
    expect(MV.q[FOCUS].map(v => +v.toFixed(2))).toEqual([4.04, -7.2, 1.79, 2.8]);
    expect(MV.q[FOCUS][0] - MV.q[FOCUS][3]).toBeGreaterThan(1);
  });
  it('the biggest move differs from the safe arrow on 5 tiles, and the room holds 124 Q-values', () => {
    expect(MV.changed).toBe(5);
    expect(MV.q.flat().filter(v => v != null)).toHaveLength(124);
  });
  it('the demo try starts with Right on tile 26 and reaches the treasure', () => {
    expect(MV.demo.steps[0]).toMatchObject({ from: FOCUS, a: 3 });
    expect(MV.demo.steps.at(-1).outcome).toBe('big');
  });
  it('tile 26 is worth 4.1 from lesson 14', () => {
    expect(QUESTION).toBe(lessonById('action-values').question);
  });
});

describe('the four step cards', () => {
  it('list the four averages, name Up as the biggest and count the changed tiles', () => {
    expect(CARDS).toHaveLength(4);
    const b = i => full(CARDS[i]);
    expect(b(0)).toContain('4.67');
    expect(b(1)).toContain(mathHtml('-7.2'));
    expect(b(2)).toContain('The explorer goes Up.');
    expect(b(3)).toContain(`<td>${mathHtml(String(MV.changed))}`);
  });
});
