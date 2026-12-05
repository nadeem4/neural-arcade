import { describe, it, expect } from 'vitest';
import { HALL_Q, CAV_Q, D, X, TOP, glowOf, START, startSteps, glowLabels } from '../concepts/function-approximation/sim.js';
import { f2, tile, NAMES } from '../games/maze/lesson-room.js';

describe('lesson 18: three weights in the cavern', () => {
  it('a table needs 536 Q-values against 124 in the hall, and 40 walks try 206 moves on 107 tiles', () => {
    expect([CAV_Q, HALL_Q, D.tried, D.seen]).toEqual([536, 124, 206, 107]);
  });
  it('the glow is 0.10 on the start tile, 22 steps from the chest, and shows on floor tiles only', () => {
    expect([startSteps, f2(glowOf(START))]).toEqual([22, '0.10']);
    const g = glowLabels();
    expect(g[START]).toBe('0.10');
    expect(g.filter(x => x != null)).toHaveLength(134);
  });
  it('the sum scores Down on tile 19, the first tile never stood on, at 2.31 with a glow of 0.23 ahead and no pit', () => {
    expect([tile(X), NAMES[TOP.a], f2(TOP.q), f2(TOP.f[1]), TOP.f[2]]).toEqual(['tile 19', 'Down', '2.31', '0.23', 0]);
  });
  it('126 arrows reach the chest and 8 do not', () => {
    expect([D.ok.length, D.lost.length]).toEqual([126, 8]);
  });
});
