import { describe, it, expect } from 'vitest';
import { ROOM } from '../concepts/mdp/sim.js';
import { QL, DRY_BEST, oddStep } from '../concepts/q-learning/sim.js';
import { argmax } from '../games/maze/sampling.js';

const start = ROOM.start, val = v => +v.toFixed(2);

describe('lesson 16: Q-learning on the dry hall with no arrows', () => {
  it('walk 1 takes 7 moves to the chest and moves the last move from 0 to 0.99', () => {
    expect(QL.w1.steps).toHaveLength(7);
    expect(QL.w1.outcome).toBe('big');
    expect(val(QL.w1.steps.at(-1).up.r)).toBe(9.9);
    expect(val(QL.w1.steps.at(-1).up.now)).toBe(0.99);
  });
  it('after 200 walks the start tile holds Up 0.75, Down 0.61, Left 3.64 and Right 6.15, so Right leads and Left follows it', () => {
    expect(QL.q200[start].map(val)).toEqual([0.75, 0.61, 3.64, 6.15]);
    expect(argmax(QL.q200[start])).toBe(3);
  });
  it('the random-move step is Right from tile 27 then a random Down into the pit, worth -4.73 beside a best move worth 8.81, and the value stays 7.83', () => {
    expect(QL.odd).toMatchObject({ s: 26, a: 3, s2: 27, a2: 1, rand2: true });
    expect(ROOM.cells[QL.odd.s2 + ROOM.nCols]).toBe('P');
    expect([QL.odd.taken, QL.odd.best].map(val)).toEqual([-4.73, 8.81]);
    expect(val(QL.odd.r + 0.9 * QL.odd.best)).toBe(7.83);
    expect([QL.odd.old, QL.odd.now].map(val)).toEqual([7.83, 7.83]);
    expect(oddStep(QL.odd)).toBe('The explorer stepped Right from tile 27 to tile 28. Its next move there was a random one, Down, into the pit below. That move was worth −4.73. The best move on tile 28 was worth 8.81.');
  });
  it('after 2,000 walks the arrows reach the chest in 5 moves and the start tile is worth 6.15, the rulebook value', () => {
    expect(QL.path).toHaveLength(5);
    expect(QL.path.at(-1).outcome).toBe('big');
    expect([DRY_BEST, Math.max(...QL.q[start])].map(val)).toEqual([6.15, 6.15]);
  });
  it('falls 205 times in the last 1,000 walks for an average reward of 5.31', () => {
    expect([QL.falls, val(QL.reward)]).toEqual([205, 5.31]);
  });
});
