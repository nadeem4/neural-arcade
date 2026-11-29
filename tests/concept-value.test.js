import { describe, it, expect } from 'vitest';
import { ROOM, sweep, bestWalk, saySweep } from '../concepts/value/sim.js';

const after = n => { let V = Array(ROOM.nStates).fill(0); while (n--) V = sweep(V); return V; };

describe('spreading value from the treasure', () => {
  it('one, two and three sweeps reach tiles one, two and three steps away', () => {
    for (const [n, tile, value] of [[1, 2, 9.9], [2, 1, 8.81], [3, 0, 7.83]]) expect(after(n)[tile]).toBeCloseTo(value, 2);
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
  });
});

describe('what the room says after a sweep', () => {
  it('names the first two tiles, then counts tiles, then the start tile', () => {
    expect(saySweep(after(1), 1)).toBe('The two tiles beside the treasure know their value now: one step, then the treasure, is 9.9.');
    expect(saySweep(after(2), 2)).toBe('5 tiles have a value. Each new one is a step cost plus 0.9 times the value next to it.');
    expect(saySweep(after(6), 6)).toContain('The value has reached the start tile: 5.44.');
  });
});
