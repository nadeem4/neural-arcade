import { describe, it, expect } from 'vitest';
import { BLOCKS, createBlocks, bump, triedAll, oneDecimal, sayAfter } from '../concepts/bandit/sim.js';

const bumps = (b, order) => order.map(i => bump(b, i));

describe('the three coin blocks', () => {
  it('are all tried once every block has been bumped', () => {
    const b = createBlocks();
    bump(b, 0); bump(b, 2);
    expect(triedAll(b)).toBe(false);
    bump(b, 1);
    expect(triedAll(b)).toBe(true);
  });
  it('pay the same n-th payout whatever order they are bumped in', () => {
    const b = createBlocks();
    expect(bumps(b, [0, 1, 2])).toEqual([7, 2, 1]);
    const c = createBlocks();
    expect(bumps(c, [2, 1, 0])).toEqual([1, 2, 7]);
    const d = createBlocks();
    expect([0, 0, 0, 0, 0, 0].map(() => bump(d, 0))).toEqual([7, 3, 3, 7, 6, 5]);
    const e = createBlocks();
    expect([1, 1, 1, 1, 1, 1].map(() => bump(e, 1))).toEqual([2, 13, 12, 6, 7, 8]);
    const f = createBlocks();
    expect([2, 2, 2, 2, 2, 2].map(() => bump(f, 2))).toEqual([1, 5, 3, 4, 2, 2]);
  });

  it("block B's value is 2, 7.5, 9 after one, two and three bumps", () => {
    const b = createBlocks();
    const v = [1, 1, 1].map(() => (bump(b, 1), b.value[1]));
    expect(v).toEqual([2, 7.5, 9]);
    expect(b.n[1]).toBe(3);
    expect(b.last[1]).toBe(12);
  });

  it('after 20 bumps each the estimates are 5.2, 8.85 and 2.95 and the total is 340', () => {
    const b = createBlocks();
    for (let k = 0; k < 20; k++) bumps(b, [0, 1, 2]);
    expect(b.value.map(v => v.toFixed(2))).toEqual(['5.20', '8.85', '2.95']);
    expect(b.value.map(oneDecimal)).toEqual(['5.2', '8.9', '3.0']);
    expect(b.total).toBe(340);
    expect(b.bumps).toBe(60);
  });

  it('pay only whole numbers inside each block’s range', () => {
    const b = createBlocks();
    BLOCKS.forEach(({ lo, hi }, i) => {
      for (let k = 0; k < 20; k++) { const p = bump(b, i); expect(Number.isInteger(p) && p >= lo && p <= hi).toBe(true); }
    });
  });
});

describe('the line under the stage', () => {
  it('tells the story of A, B, C, B again, then 20 each, and drops the 20-each line after one more bump', () => {
    const b = createBlocks(), say = i => sayAfter(b, i, bump(b, i));
    expect(say(0)).toBe('Block A paid 7 coins. Its estimate is the average of everything it has paid so far: 7.0.');
    say(1);
    expect(say(2)).toMatch(/^After one bump each, block A looks best with 7 coins\. Block B paid only 2/);
    expect(say(1)).toMatch(/^Block B paid 13 this time\. Its estimate is now the average of 2 and 13, which is 7\.5\./);
    let last;
    while (!b.n.every(k => k >= 20)) last = say(b.n.indexOf(Math.min(...b.n)));
    expect(last).toMatch(/^After 20 bumps each, the estimates are 5\.2, 8\.9 and 3\.0\./);
    expect(say(0)).toMatch(/^Block A paid \d+ coins\./);
  });
});
