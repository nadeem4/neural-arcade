import { describe, it, expect } from 'vitest';
import { ROOM } from '../concepts/mdp/sim.js';
import { SAFE } from '../concepts/bellman-equation/sim.js';
import { QL } from '../concepts/q-learning/sim.js';
import { SA, FALL, SARSA_TARGET, SARSA_NOW } from '../concepts/sarsa/sim.js';

const val = v => +v.toFixed(2);
const beside = steps => steps.some(c => ROOM.cells[c.s + ROOM.nCols] === 'P');

describe('lesson 17: SARSA on the dry hall with 2 random moves in 10', () => {
  it('falls 18 times in the last 1,000 walks against 205, and brings home 8.73 gold a walk against 5.31', () => {
    expect([SA.falls, val(SA.reward)]).toEqual([18, 8.73]);
    expect([QL.falls, val(QL.reward)]).toEqual([205, 5.31]);
  });
  it('its arrows reach the chest in 7 moves along the safe arrows of lesson 9, one row from the pits, against 5 beside them', () => {
    expect(SA.path).toHaveLength(7);
    expect(SA.path.at(-1).outcome).toBe('big');
    expect(SA.path.every(c => c.a === SAFE[c.s])).toBe(true);
    expect(beside(SA.path)).toBe(false);
    expect(beside(QL.path)).toBe(true);
    expect(QL.path).toHaveLength(5);
  });
  it('the shown walk steps Right from the start tile then falls Down into the pit', () => {
    expect(FALL.map(c => [c.s, c.s2, c.outcome])).toEqual([[24, 25, null], [25, 31, 'pit']]);
  });
  it('the random-move step aims at -4.36 under SARSA, and its value drops from 7.83 to 6.61', () => {
    expect([SARSA_TARGET, QL.odd.old, SARSA_NOW].map(val)).toEqual([-4.36, 7.83, 6.61]);
  });
});
