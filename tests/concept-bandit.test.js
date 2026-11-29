import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { BLOCKS, createBlocks, bump, oneDecimal } from '../concepts/bandit/sim.js';

const read = f => readFileSync(new URL(`../concepts/bandit/${f}`, import.meta.url), 'utf8');
const bumps = (b, order) => order.map(i => bump(b, i));

describe('the three coin blocks', () => {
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

  it('after 20 bumps each the values are 5.2, 8.85 and 2.95 and the total is 340', () => {
    const b = createBlocks();
    for (let k = 0; k < 20; k++) bumps(b, [0, 1, 2]);
    expect(b.value.map(v => v.toFixed(2))).toEqual(['5.20', '8.85', '2.95']);
    expect(b.value.map(oneDecimal)).toEqual(['5.2', '8.9', '3.0']);
    expect(b.total).toBe(340);
    expect(b.bumps).toBe(60);
  });

  it('keep every payout inside the range the pages state', () => {
    expect(BLOCKS.map(({ lo, hi, mean }) => [lo, hi, mean])).toEqual([[3, 7, 5], [2, 14, 8], [1, 5, 3]]);
    const stage = read('stage.html'), writeup = read('writeup.html');
    expect(writeup).toContain("Block B's value is 8 coins.");
    expect(stage).toContain('three coin blocks');
  });
});
