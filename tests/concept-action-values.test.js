import { describe, it, expect } from 'vitest';
import { X, V, Q, BEST, ARROWS, CHANGED, FLOORS, DEMO } from '../concepts/action-values/sim.js';

describe('lesson 15: the value of a move on tile 26', () => {
  it('tile 26 is worth 4.03 and the four moves average 4.01 up, 2.86 right, 1.76 left and -7.22 down', () => {
    expect(X + 1).toBe(26);
    expect(V[X]).toBeCloseTo(4.03, 2);
    expect(Q.map(q => +q.toFixed(2))).toEqual([4.01, -7.22, 1.76, 2.86]);
    expect(BEST).toBe(0);
  });
  it('the shown tries take 8 moves up, 1 down into the pit, 17 left and 10 right', () => {
    expect(DEMO.map(d => d.steps.length)).toEqual([8, 1, 17, 10]);
    expect(DEMO[1].outcome).toBe('pit');
  });
  it('the every tile pass holds 124 Q-values and turns 5 of the 31 arrows', () => {
    expect(FLOORS * 4).toBe(124);
    expect(ARROWS.filter(m => m !== null)).toHaveLength(FLOORS);
    expect(CHANGED).toBe(5);
  });
});
