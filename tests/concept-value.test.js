import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ROOM, sweep, bestWalk, saySweep, sayBest } from '../concepts/value/sim.js';

const after = n => { let V = Array(ROOM.nStates).fill(0); while (n--) V = sweep(V); return V; };

describe('spreading value from the treasure', () => {
  it('one, two and three sweeps reach tiles one, two and three steps away, as the write-up says', () => {
    const w = readFileSync(new URL('../concepts/value/writeup.html', import.meta.url), 'utf8');
    for (const [n, tile, sum] of [[1, 2, '-0.1 + 10 = 9.9'], [2, 1, '-0.1 + 0.9 x 9.9 = 8.81'], [3, 0, '-0.1 + 0.9 x 8.81 = 7.83']]) {
      expect(after(n)[tile]).toBeCloseTo(+sum.split('= ')[1], 2);
      expect(w).toContain(`<td data-math>${sum}</td>`);
    }
  });
  it('the start tile knows its value after six sweeps and not before', () => {
    expect(after(5)[ROOM.start]).toBeLessThan(0);
    expect(after(6)[ROOM.start]).toBeCloseTo(5.44, 2);
  });
  it('treasure and pit tiles stay at zero', () => {
    expect(after(6)[3]).toBe(0);
    expect(after(6)[15]).toBe(0);
  });
});

describe('walking the best way', () => {
  it('earns the number the start tile showed', () => {
    const V = after(6), r = bestWalk(V);
    expect(r.outcome).toBe('big');
    expect(r.ret).toBeCloseTo(V[ROOM.start], 6);
    expect(sayBest(r.ret)).toContain('a return of 5.44, the same number the start tile showed');
  });
});

describe('what the room says after a sweep', () => {
  it('names the first two tiles, then counts tiles, then the start tile', () => {
    expect(saySweep(after(1), 1)).toBe('The two tiles beside the treasure know their value now: one step, then the treasure, is 9.9.');
    expect(saySweep(after(2), 2)).toBe('5 tiles have a value. Each new one is a step cost plus 0.9 times the value next to it.');
    expect(saySweep(after(6), 6)).toContain('The value has reached the start tile: 5.44.');
  });
});
