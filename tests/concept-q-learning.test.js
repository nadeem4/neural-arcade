import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { ROOM, QL, CARDS } from '../concepts/q-learning/sim.js';
import { tidy } from '../games/maze/sampling.js';

const start = ROOM.start, val = v => +v.toFixed(2);

describe('Q-learning on the dry floor with no arrows', () => {
  it('walk 1 takes 7 steps to the treasure and moves the last move from 0 to 0.99', () => {
    expect(QL.w1.steps).toHaveLength(7);
    expect(QL.w1.outcome).toBe('big');
    expect(val(QL.w1.steps.at(-1).up.now)).toBe(0.99);
  });
  it('after 200 walks the start tile holds Up 0.75, Down 0.61, Left 3.64, Right 6.15', () => {
    expect(QL.q200[start].map(val)).toEqual([0.75, 0.61, 3.64, 6.15]);
  });
  it('the random-move step is Right from tile 27, a random Down worth -4.73 beside a best move worth 8.81, and its sums redo from the rounded numbers', () => {
    expect(QL.odd).toMatchObject({ s: 26, a: 3, s2: 27, a2: 1, rand2: true });
    expect([QL.odd.taken, QL.odd.best].map(val)).toEqual([-4.73, 8.81]);
    expect(val(QL.odd.now)).toBe(7.83);
    expect(tidy(QL.odd)).toBe(true);
  });
  it('after 2,000 walks the arrows reach the treasure in 5 steps and the start tile is worth 6.15, the rulebook value', () => {
    expect(QL.path).toHaveLength(5);
    expect(QL.path.at(-1).outcome).toBe('big');
    expect(val(Math.max(...QL.q[start]))).toBe(6.15);
  });
  it('falls 205 times in the last 1,000 walks for an average reward of 5.31', () => {
    expect([QL.falls, val(QL.reward)]).toEqual([205, 5.31]);
  });
});

describe('the four step cards', () => {
  it('show the first update, the four moves, the random-move sums and the check against the rulebook', () => {
    expect(CARDS).toHaveLength(4);
    expect(CARDS[0].body()).toContain(mathHtml('0 + 0.1 x (9.9 + 0.9 x 0 - 0) = 0.99'));
    expect(CARDS[1].body()).toContain('6.15');
    expect(CARDS[2].body()).toContain(mathHtml('-0.1 + 0.9 x 8.81 = 7.83'));
    expect(CARDS[3].body()).toContain(mathHtml('6.15'));
  });
});
