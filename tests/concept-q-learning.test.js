import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { ROOM } from '../concepts/mdp/sim.js';
import { QL, CARDS, arrowsOf } from '../concepts/q-learning/sim.js';
const full = c => c.body() + (c.sums?.() ?? '');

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
  it('the random-move step is Right from tile 27, a random Down worth -4.73 beside a best move worth 8.81', () => {
    expect(QL.odd).toMatchObject({ s: 26, a: 3, s2: 27, a2: 1, rand2: true });
    expect([QL.odd.taken, QL.odd.best].map(val)).toEqual([-4.73, 8.81]);
    expect(val(QL.odd.now)).toBe(7.83);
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
  it('the card after walk 1 says how many arrows the room draws, not one', () => {
    const drawn = arrowsOf(QL.q1).filter(a => a != null).length;
    expect(drawn).toBeGreaterThan(1);
    expect(full(CARDS[0])).toContain(`arrows already show on ${drawn} tiles`);
    expect(full(CARDS[0])).not.toContain('first arrow');
  });
  it('show the first update, the random-move sums and the rulebook value beside the learned one', () => {
    expect(full(CARDS[0])).toContain(mathHtml('0 + 0.1 x (9.9 + 0.9 x 0 - 0) = 0.99'));
    expect(full(CARDS[2])).toContain(mathHtml('-0.1 + 0.9 x 8.81 = 7.83'));
    expect(full(CARDS[3]).split(mathHtml('6.15'))).toHaveLength(3);
    expect(full(CARDS[3])).toContain('Lesson 9 walked the short path on this dry floor and it earned 6.15. With the rulebook, no path earns more.');
  });
});
