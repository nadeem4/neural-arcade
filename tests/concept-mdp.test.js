import { describe, it, expect } from 'vitest';
import { batch, dry, TRY, LANDS, count, tryRows, routeSteps, routeRows, RULES, oddsLabels, X, SHOWN } from '../concepts/mdp/sim.js';

describe('lesson 9: the wet hall', () => {
  it('on the dry floor the short path returns 6.15 in 5 moves and the safe path 4.79 in 7', () => {
    expect([dry('short').steps.length, dry('short').ret]).toEqual([5, expect.closeTo(6.15, 2)]);
    expect([dry('safe').steps.length, dry('safe').ret]).toEqual([7, expect.closeTo(4.79, 2)]);
  });

  it('100 seeded tries of Right from tile 26 land 81 times on tile 27, 11 on tile 20 and 8 in the pit, with a slide into the pit among the first five', () => {
    expect(X + 1).toBe(26);
    expect(LANDS.map(o => count(TRY, o))).toEqual([81, 11, 8]);
    expect(LANDS.map(o => o.s2 + 1)).toEqual([27, 20, 32]);
    expect(TRY.slice(0, SHOWN).some(c => c.outcome === 'pit')).toBe(true);
    expect(tryRows(TRY)[2]).toEqual(['The pit below', '8 of 100', '1 in 10']);
  });

  it('the odds of Right from tile 26 are the same whichever route brought the explorer there', () => {
    const along = routeSteps('row'), above = routeSteps('above');
    expect([along.length, above.length]).toEqual([1, 3]);
    expect([along.at(-1).s2, above.at(-1).s2]).toEqual([X, X]);
    const [row, from] = routeRows();
    expect(row.slice(1)).toEqual(from.slice(1));
    expect(row.slice(1)).toEqual(['8 in 10', '1 in 10', '1 in 10']);
    expect(oddsLabels()[X + 1]).toBe('8 in 10');
  });

  it('1,000 wet walks: the short path falls 275 times and averages 1.43, the safe path never falls and averages 3.40', () => {
    const [short, safe] = [batch('short', true), batch('safe', true)];
    expect([short.falls, safe.falls]).toEqual([275, 0]);
    expect(short.avg).toBeCloseTo(1.43, 2);
    expect(safe.avg).toBeCloseTo(3.4, 2);
  });

  it('states four rules: the states, the actions, the rewards and the odds', () => {
    expect(RULES.map(([h]) => h)).toEqual(['States', 'Actions', 'Rewards', 'Odds']);
    expect(RULES[0][1]).toBe('36 tiles. Each tile is one state.');
    expect(RULES[3][1]).toBe('8 times in 10 a move goes where it was sent. 1 time in 10 it slides to each side.');
  });
});
