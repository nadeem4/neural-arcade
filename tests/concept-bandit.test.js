import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { KIND, MEAN, SEED, room3, makeRoom, avg, f1, strip, gap } from '../concepts/bandit/sim.js';
import { QL } from '../concepts/q-learning/sim.js';
import { tile, NAMES, f1 as qf1 } from '../games/maze/lesson-room.js';

const writeup = readFileSync(new URL('../concepts/bandit/writeup.html', import.meta.url), 'utf8').replaceAll('&minus;', '−');

describe('the three chests of lesson 3', () => {
  it('in the seed 40 room the first opens pay 6, 0 and 4, and the Middle chest pays 18 the second time', () => {
    const room = room3(SEED);
    expect(room.kinds).toEqual(['steady', 'wild', 'poor']);
    expect([0, 1, 2].map(i => room.open(i, 0))).toEqual([6, 0, 4]);
    expect(room.open(1, 1)).toBe(18);
  });

  it('a chest pays its n-th payout whatever order the chests are opened in', () => {
    const late = room3(SEED), inOrder = room3(SEED);
    late.open(2, 0); late.open(1, 3);
    const first = [0, 1, 2, 3].map(n => inOrder.open(1, n));
    expect([0, 1, 2, 3].map(n => late.open(1, n))).toEqual(first);
  });

  it('200 payouts of each kind are whole numbers inside its range', () => {
    for (const kind of Object.keys(KIND)) {
      const room = makeRoom(5, [kind, kind, kind]);
      for (let n = 0; n < 200; n++) {
        const p = room.open(0, n);
        expect(Number.isInteger(p) && p >= KIND[kind].lo && p <= KIND[kind].hi).toBe(true);
      }
    }
  });

  it('after 100 more opens every estimate is closer to its true average than after one open, and the printed gap is 0.4', () => {
    const room = room3(SEED), pays = n => [0, 1, 2].map(i => Array.from({ length: n }, (_, k) => room.open(i, k)));
    const err = (s, i) => Math.abs(avg(s[i]) - MEAN(room.kinds[i])), one = pays(1), many = pays(102);
    [0, 1, 2].forEach(i => expect(err(many, i)).toBeLessThan(err(one, i)));
    expect(gap(many, room.kinds)).toBe(0.4);
  });

  it('every number in the write-up is the number the sim gives', () => {
    const room = room3(SEED), mid = Array.from({ length: 12 }, (_, n) => room.open(1, n)), four = mid.slice(0, 4);
    expect(writeup).toContain(`their average, ${f1(avg(mid))}.`);
    expect(writeup).toContain(`really pays on average, ${MEAN(room.kinds[1])}.`);
    expect(writeup).toContain(strip(mid, avg(mid), MEAN(room.kinds[1])));
    let est = 0;
    four.forEach((p, k) => {
      const next = est + (p - est) / (k + 1);
      expect(writeup).toContain(`Open ${k + 1}: payout ${p}</td><td data-math>${f1(est)} + (${p} - ${f1(est)}) / ${k + 1} = ${f1(next)}`);
      est = next;
    });
    expect(writeup).toContain(`(${four.join(' + ')}) / 4 = ${f1(avg(four))}`);
  });

  it('the What comes next cards quote each chest average and the learned table of lesson 16', () => {
    const room = room3(SEED);
    const row = cells => cells.map(c => `<i>${c}</i>`).join('');
    expect(writeup).toContain(row([0, 1, 2].map(i => f1(avg(Array.from({ length: 12 }, (_, n) => room.open(i, n)))))));
    const [a, b] = [22, 26], down = NAMES.indexOf('Down');
    expect(writeup).toContain(`Stepping down is worth ${qf1(QL.q[a][down])} on ${tile(a)} and ${qf1(QL.q[b][down])} on ${tile(b)}`);
    expect(writeup).toContain(`<span></span>${NAMES.map(n => `<span>${n}</span>`).join('')}`);
    expect(writeup).toContain(row(QL.q[a].map(qf1)));
    expect(writeup).toContain(row(QL.q[b].map(qf1)));
  });
});
