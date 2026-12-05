import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { explore, settledAt, room4 } from '../concepts/bandit/sim.js';
import { SEED, KEYS, ROOM, GREEDY, TENTH, hundred, picHtml, numHtml } from '../concepts/exploration/sim.js';

const writeup = readFileSync(new URL('../concepts/exploration/writeup.html', import.meta.url), 'utf8');

describe('the two explorers of lesson 4', () => {
  it('in the seed 7 room the greedy explorer opens the chests 1, 98 and 1 times for 474 gold', () => {
    expect(ROOM.kinds).toEqual(['poor', 'steady', 'wild']);
    expect(GREEDY.counts).toEqual([1, 98, 1]);
    expect(GREEDY.gold).toBe(474);
  });

  it('the one-in-ten explorer opens them 6, 24 and 70 times for 788 gold, and the wild chest is its best from key 21', () => {
    expect(TENTH.counts).toEqual([6, 24, 70]);
    expect(TENTH.gold).toBe(788);
    expect(settledAt(TENTH)).toBe(21);
  });

  it('an explorer with epsilon 0 makes no random pick', () => {
    expect(explore(room4(SEED), KEYS, 0, SEED).picks.some(p => p.how === 'random')).toBe(false);
  });

  it('the one-in-ten explorer spends 21 of its 100 keys on random chests', () => {
    expect(TENTH.picks.filter(p => p.how === 'random')).toHaveLength(21);
  });

  it('100 rooms: Never finds the wild chest in 69, 1 in 10 in 96, 1 in 2 in 100 and Always in 100, at 7.63, 8.18, 7.23 and 5.65 gold per key', () => {
    const t = hundred();
    expect(t.map(r => r.n)).toEqual([69, 96, 100, 100]);
    expect(t.map(r => r.perKey.toFixed(2))).toEqual(['7.63', '8.18', '7.23', '5.65']);
  });

  it('every number in the write-up is the number the sim gives', () => {
    expect(writeup).toContain(picHtml());
    expect(writeup).toContain(numHtml());
  });
});
