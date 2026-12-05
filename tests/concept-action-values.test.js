import { describe, it, expect } from 'vitest';
import { X, V, Q, BEST, CHANGED, DEMO } from '../concepts/action-values/sim.js';
import { SAFE } from '../concepts/bellman-equation/sim.js';
import { f2 } from '../games/maze/lesson-room.js';
import { lessonById } from '../assets/tracks/model.js';

describe('lesson 15: the value of a move on tile 26', () => {
  it('tile 26 is worth 4.03 and the four moves average 4.01 up, 2.86 right, 1.76 left and -7.22 down', () => {
    expect(V[X]).toBeCloseTo(4.03, 2);
    expect(Q.map(q => +q.toFixed(2))).toEqual([4.01, -7.22, 1.76, 2.86]);
    expect(BEST).toBe(0);
    expect(SAFE[X]).toBe(BEST);
    expect(lessonById('action-values').question).toContain(f2(V[X]));
  });
  it('the shown tries take 8 moves up, 1 down into the pit, 17 left and 10 right', () => {
    expect(DEMO.map(d => d.steps.length)).toEqual([8, 1, 17, 10]);
    expect(DEMO[1].outcome).toBe('pit');
  });
  it('the every tile pass turns 5 of the 31 arrows', () => {
    expect(CHANGED).toBe(5);
  });
});
