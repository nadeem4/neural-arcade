import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { ROOM, FOCUS, MV, CARDS, QUESTION } from '../concepts/action-values/sim.js';
import { SAFE } from '../concepts/bellman-equation/sim.js';

describe('the value of each move on tile 26', () => {
  it('Up is worth 4.04, Down -7.2, Left 1.79 and Right 2.8, and Up beats Right by more than 1', () => {
    expect(MV.q[FOCUS].map(v => +v.toFixed(2))).toEqual([4.04, -7.2, 1.79, 2.8]);
    expect(MV.q[FOCUS][0] - MV.q[FOCUS][3]).toBeGreaterThan(1);
  });
  it('the biggest move differs from the safe arrow on 5 tiles, and the room holds 124 Q-values', () => {
    expect(MV.changed).toBe(5);
    expect(MV.arrows.filter((a, s) => a != null && a !== SAFE[s])).toHaveLength(5);
    expect(MV.q.flat().filter(v => v != null)).toHaveLength(124);
  });
  it('the demo try starts with Right on tile 26 and reaches the treasure', () => {
    expect(MV.demo.steps[0]).toMatchObject({ from: FOCUS, a: 3 });
    expect(MV.demo.steps.at(-1).outcome).toBe('big');
  });
  it('tile 26 is worth 4.1 from lesson 14', () => {
    expect(QUESTION).toBe('Tile 26 is worth 4.1. Which way should the explorer go?');
    expect(ROOM.cells[FOCUS]).toBe('.');
  });
});

describe('the four step cards', () => {
  it('list the four averages, name Up as the biggest and count the changed tiles', () => {
    expect(CARDS).toHaveLength(4);
    const b = i => CARDS[i].body();
    expect(b(0)).toContain('4.67');
    expect(b(1)).toContain(mathHtml('-7.2'));
    expect(b(2)).toContain('The explorer goes Up.');
    expect(b(3)).toContain('124');
  });
});
