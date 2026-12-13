import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mathHtml } from '../assets/tracks/math.js';
import { lessonById } from '../assets/tracks/model.js';
import { WALKS, RATES, QUESTION, total, bigger, sumHtml, discRows, returnsRows, rateRows, firstTale, secondTale, lowTale, flipTale, dark, darkRows, darkTale, darkMeans } from '../concepts/return/sim.js';

describe('lesson 6: the two chests of the tiled chamber', () => {
  it('the small chest is 2 steps away and the big chest 6, and the config question says so', () => {
    expect([WALKS.small.length, WALKS.big.length]).toEqual([2, 6]);
    expect(QUESTION).toBe('Would you take a small chest 2 steps away, or a big one 6 steps away?');
    expect(lessonById('return').question).toBe(QUESTION);
  });

  it('the choice flips between a discount of 0.9 and 0.7', () => {
    expect(RATES.map(g => bigger(g))).toEqual(['big', 'big', 'small', 'small']);
    expect(RATES.map(g => total('small', g).toFixed(2))).toEqual(['2.80', '2.51', '1.93', '1.35']);
    expect(RATES.map(g => total('big', g).toFixed(2))).toEqual(['9.40', '5.44', '1.39', '0.12']);
  });

  it('types the sum of the gold the explorer collected', () => {
    expect(firstTale('small')).toBe(`The explorer took 2 steps to the small chest. The gold it collected, added up: ${mathHtml('-0.1 + 2.9 = 2.8')}.`);
    expect(sumHtml([-0.1, -0.1, 9.9])).toBe(mathHtml('-0.1 - 0.1 + 9.9 = 9.7'));
  });

  it('the second tale names the bigger chest, and the returns table marks it', () => {
    expect(secondTale('small')).toBe('You chose the small chest first. The big chest is worth more: 9.4 gold against 2.8.');
    expect(returnsRows(1)).toEqual({ rows: [['Small chest', 2, '2.80'], ['Big chest', 6, '9.40']], win: 1 });
  });

  it('at a discount of 0.5 the table shows each step times its discount', () => {
    const t = discRows(0.5);
    expect(t.rows[0]).toEqual(['Step 1', '1.00', '−0.10', '−0.10']);
    expect(t.rows.at(-1)).toEqual(['Return', '', '1.35', '0.12']);
    expect(t.win).toBe(t.rows.length - 1);
    expect(lowTale()).toBe('With the discount at 0.5, the small chest wins: 1.35 gold against 0.12. The big chest\'s 9.9 gold arrives on step 6, so it counts for 0.03 of its worth, about one part in 32.');
  });

  it('the rate table shows "not tried" until a discount is tried, and the flip tale names every winner', () => {
    expect(rateRows([1, 0.5])[1]).toEqual(['Discount 0.9', 'not tried', 'not tried', '']);
    expect(rateRows([1, 0.5])[3]).toEqual(['Discount 0.5', '1.35', '0.12', 'Small chest']);
    expect(flipTale()).toContain('at 1 the big chest, at 0.9 the big chest, at 0.7 the small chest, at 0.5 the small chest');
  });

  it('the lantern goes out 1 time in 10, and 1,000 seeded explorers per chest land near the discounted return', () => {
    expect(dark('small')).toEqual({ reached: 887, mean: expect.closeTo(2.47, 2) });
    expect(dark('big')).toEqual({ reached: 596, mean: expect.closeTo(5.49, 2) });
    expect(Math.abs(dark('big').mean - total('big', 0.9))).toBeLessThan(0.15);
    expect(Math.abs(dark('small').mean - total('small', 0.9))).toBeLessThan(0.1);
    expect(dark('big').mean).toBeGreaterThan(dark('small').mean);
  });

  it('the dark table lists steps, the plain return, who arrived, the gold they collected and the discounted return', () => {
    const t = darkRows();
    expect(t.rows).toEqual([
      ['Steps away', 2, 6],
      ['Return if the lantern never goes out', '2.80', '9.40'],
      ['Explorers that reached the chest', '887 of 1,000', '596 of 1,000'],
      ['Gold each explorer collected, on average', '2.47', '5.49'],
      ['Return with each later step counted 0.9 times as much', '2.51', '5.44'],
    ]);
    expect(t.win).toBe(4);
  });

  it('the dark tale and meaning quote the seeded counts and the discount', () => {
    expect(darkTale()).toBe('Only 596 of 1,000 explorers reached the big chest, so its walk paid 5.49 gold on average, not 9.40. The small chest is close, so 887 reached it and its walk paid 2.47.');
    expect(darkMeans).toBe('Gold that is far away is less sure, so it is worth less today. Counting each step later 0.9 times as much gives the same answer without sending anyone. That multiplier is the discount.');
  });

  it('In a picture, Why count later gold for less? and What comes next sit between the words table and the code', () => {
    const w = readFileSync(new URL('../concepts/return/writeup.html', import.meta.url), 'utf8');
    const at = ['data-words', '<h2>In a picture</h2>', '<h2>Why count later gold for less?</h2>', '<h2>What comes next</h2>', 'data-code'].map(s => w.indexOf(s));
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it('every number the write-up prints is worked out from the walks and the discount', () => {
    const w = readFileSync(new URL('../concepts/return/writeup.html', import.meta.url), 'utf8').replace(/&minus;/g, '-');
    const g = 0.9, neg = v => (v < 0 ? `-${(-v).toFixed(2)}` : v.toFixed(2));
    for (const id of ['small', 'big']) {
      WALKS[id].forEach((c, k) => {
        expect(w).toContain(`<em>${neg(c.r * g ** k)}</em>`);
        expect(w).toContain(`&times; ${(g ** k).toFixed(2)}`);
      });
      expect(w).toContain(`Return: <b>${total(id, g).toFixed(2)}</b>`);
    }
    expect(w).toContain(`counts for only ${(WALKS.big.at(-1).r * g ** 5).toFixed(2)}`);
    expect(w).toContain(`<b>${Math.round(100 * g)} of 100</b>`);
    expect(w).toContain(`<b>${Math.round(100 * g ** 5)} of 100</b>`);
    expect(w).toContain(`is ${(g ** 5).toFixed(2)}`);
    for (const n of [1, 5, 20, 50]) expect(w).toContain(`<i>${((1 - g ** n) / (1 - g)).toFixed(2)}</i>`);
    expect(w).toContain('settles at 10');
  });
});
