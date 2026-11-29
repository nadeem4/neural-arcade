// Lesson 3: three coin blocks that pay a random number of coins. One seeded stream per block, so a block's n-th payout never depends on the bump order. No DOM.
import { mulberry32 } from '../../engine/rng.js';

export const BLOCKS = [
  { name: 'A', lo: 3, hi: 7, mean: 5 },
  { name: 'B', lo: 2, hi: 14, mean: 8 },
  { name: 'C', lo: 1, hi: 5, mean: 3 },
];

export function createBlocks(seed = 44) {
  return { rngs: BLOCKS.map((_, i) => mulberry32(seed + i)), n: [0, 0, 0], value: [0, 0, 0], last: [null, null, null], total: 0, bumps: 0 };
}

export function bump(b, i) {
  const { lo, hi } = BLOCKS[i], pay = lo + Math.floor(b.rngs[i]() * (hi - lo + 1));
  b.n[i]++;
  b.value[i] += (pay - b.value[i]) / b.n[i];
  b.last[i] = pay; b.total += pay; b.bumps++;
  return pay;
}

// Rounds half up on the two-decimal value, so 8.85 shows as 8.9 and 2.95 as 3.0; toFixed(1) on the raw double gives 8.8 and 2.9.
export const oneDecimal = v => (Math.round(Math.round(v * 100) / 10) / 10).toFixed(1);
