import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { ROOM, ROUNDS, CARDS } from '../concepts/policy-iteration/sim.js';
const full = c => c.body() + (c.sums?.() ?? '');

describe('policy iteration from the short path', () => {
  it('round 1 scores the start tile 1.22 and turns 8 arrows, round 2 scores 3.42 and turns 2, round 3 turns none', () => {
    expect(ROUNDS.map(r => +r.W[ROOM.start].toFixed(2))).toEqual([1.22, 3.42, 3.42]);
    expect(ROUNDS.map(r => r.turned.length)).toEqual([8, 2, 0]);
  });
});

describe('the five step cards', () => {
  it('compare Right at 1.22 with Up at 2.62 on the start tile and name the arrows turned', () => {
    expect(CARDS).toHaveLength(5);
    expect(full(CARDS[1])).toContain(mathHtml('1.22'));
    expect(full(CARDS[1])).toContain(mathHtml('2.62'));
    expect(full(CARDS[1])).toContain('8 arrows turned');
    expect(full(CARDS[2])).toContain('only 2 arrows');
    expect(full(CARDS[3])).toContain('No arrow turned in round 3');
  });
});
