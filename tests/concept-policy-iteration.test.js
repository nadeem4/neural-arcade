import { describe, it, expect } from 'vitest';
import { START, ROUNDS, AGAIN, DIFFER, SWEEPS_USED } from '../concepts/policy-iteration/sim.js';
import { SWEEPS } from '../concepts/value-iteration/sim.js';

describe('lesson 12: policy iteration from the short path', () => {
  it('round 1 scores the start tile 1.22 and turns 8 arrows, round 2 scores 3.42 and turns 2, round 3 turns none', () => {
    expect(ROUNDS.map(r => +r.W[START].toFixed(2))).toEqual([1.22, 3.42, 3.42]);
    expect(ROUNDS.map(r => r.turned.length)).toEqual([8, 2, 0]);
    expect(AGAIN.map(s => s + 1)).toEqual([10, 31]);
  });

  it('ends on the arrows value iteration finds, and counts the sweeps the sim made', () => {
    expect(DIFFER).toBe(0);
    expect(SWEEPS_USED).toBe(SWEEPS.length - 1);
    expect(SWEEPS_USED).toBe(23);
  });
});
