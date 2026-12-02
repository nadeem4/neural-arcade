import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { QL } from '../concepts/q-learning/sim.js';
import { SA, CARDS, beside } from '../concepts/sarsa/sim.js';
const full = c => c.body() + (c.sums?.() ?? '');

const val = v => +v.toFixed(2);

describe('SARSA on the dry floor with 2 random moves in 10', () => {
  it('falls 18 times in the last 1,000 walks, for an average reward of 8.73', () => {
    expect([SA.falls, val(SA.reward)]).toEqual([18, 8.73]);
  });
  it('its arrows reach the treasure in 7 steps, one row away from the pits, against 5 for Q-learning', () => {
    expect(SA.path).toHaveLength(7);
    expect(SA.path.at(-1).outcome).toBe('big');
    expect(beside(SA.path)).toBe(false);
    expect(beside(QL.path)).toBe(true);
  });
});

describe('the four step cards', () => {
  it('show the two targets for one random-move step and where the longer path runs', () => {
    expect(full(CARDS[1])).toContain(mathHtml('-0.1 + 0.9 x 8.81 = 7.83'));
    expect(full(CARDS[1])).toContain(mathHtml('-0.1 + 0.9 x -4.73 = -4.36'));
    expect(full(CARDS[2])).toContain('one row away from the pits');
  });
});
