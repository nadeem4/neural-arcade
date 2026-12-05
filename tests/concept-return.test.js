import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { lessonById } from '../assets/tracks/model.js';
import { WALKS, RATES, QUESTION, total, bigger, sumHtml, discRows, returnsRows, rateRows, firstTale, secondTale, lowTale, flipTale } from '../concepts/return/sim.js';

describe('lesson 6: the two chests of the tiled chamber', () => {
  it('the small chest is 2 steps away and the big chest 6, and the config question says so', () => {
    expect([WALKS.small.length, WALKS.big.length]).toEqual([2, 6]);
    expect(QUESTION).toBe('Would you take a small chest 2 steps away, or a big one 6 steps away?');
    expect(lessonById('return').question).toBe(QUESTION);
  });

  it('adds the gold up: 2.8 against 9.4 with no discount', () => {
    expect(total('small')).toBeCloseTo(2.8, 5);
    expect(total('big')).toBeCloseTo(9.4, 5);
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
});
