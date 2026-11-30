import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { QL } from '../concepts/q-learning/sim.js';
import { SA, CARDS, beside } from '../concepts/sarsa/sim.js';

const val = v => +v.toFixed(2);

describe('SARSA on the dry floor with 2 random moves in 10', () => {
  it('falls 18 times in the last 1,000 walks against 205, for an average reward of 8.73 against 5.31', () => {
    expect([SA.falls, val(SA.reward), QL.falls, val(QL.reward)]).toEqual([18, 8.73, 205, 5.31]);
  });
  it('its arrows reach the treasure in 7 steps, one row away from the pits, against 5 for Q-learning', () => {
    expect(SA.path).toHaveLength(7);
    expect(SA.path.at(-1).outcome).toBe('big');
    expect(beside(SA.path)).toBe(false);
    expect(beside(QL.path)).toBe(true);
  });
});

describe('the four step cards', () => {
  it('show the falls, the two targets for one random-move step, the longer path and the two runs side by side', () => {
    expect(CARDS).toHaveLength(4);
    expect(CARDS[0].body()).toContain('205');
    expect(CARDS[1].body()).toContain(mathHtml('-0.1 + 0.9 x 8.81 = 7.83'));
    expect(CARDS[1].body()).toContain(mathHtml('-0.1 + 0.9 x -4.73 = -4.36'));
    expect(CARDS[2].body()).toContain('one row away from the pits');
    expect(CARDS[3].body()).toContain('8.73');
  });
});
