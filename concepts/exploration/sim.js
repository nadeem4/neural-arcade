// Lesson 4: a hero that picks the block itself, on lesson 3's coin blocks. No DOM.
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

export const EPSILON = 0.1;
export const BUMPS = 200;

export function pick(b, epsilon, rng) {
  const untried = b.n.indexOf(0);
  if (untried >= 0) return { i: untried, kind: 'try' };
  if (epsilon > 0 && rng() < epsilon) return { i: Math.floor(rng() * BLOCKS.length), kind: 'random' };
  return { i: b.value.indexOf(Math.max(...b.value)), kind: 'best' };
}

export function createRun(explore) {
  const b = createBlocks(), rng = mulberry32(4), epsilon = explore ? EPSILON : 0;
  return { b, explore, choose: () => pick(b, epsilon, rng), hit: c => bump(b, c.i) };
}

const perBump = b => oneDecimal(b.total / b.bumps);
const coins = n => n.toLocaleString('en-US');

// shortcut: the explore-on end line tells the story of seed 44 (bump 31), so it is only true while the seeds stay 44 and 4, rewrite it from the run if they change.
export function say(run, c, pay) {
  const { b } = run;
  if (!b.bumps) return `The hero has never bumped these blocks. It will try each one once, then ${run.explore ? 'take the best so far, with 1 bump in 10 at random' : 'be greedy'}.`;
  if (b.bumps === BUMPS) {
    if (run.explore) return `This time it collected ${coins(b.total)} coins, which is ${perBump(b)} per bump. Bump 31 was a random try of block B, and B paid 13. Its estimate jumped to 7.5, above A\u2019s, so the hero switched to B.`;
    const top = b.n.indexOf(Math.max(...b.n));
    return `${BUMPS} bumps, and ${b.n[top]} of them went to block ${BLOCKS[top].name}. It collected ${coins(b.total)} coins, which is ${perBump(b)} per bump. It never found out that block B pays 8 on average, because it never tried B again.`;
  }
  if (b.bumps === 3) return `It tried each block once. A paid ${b.last[0]}, B paid ${b.last[1]} and C paid ${b.last[2]}. A has the highest estimate${run.explore ? '' : ', so the greedy hero bumps A from now on'}.`;
  if (c.kind === 'random') return `This bump was a random one. The hero tried block ${BLOCKS[c.i].name}.`;
  return `Block ${BLOCKS[c.i].name} paid ${pay} coins. Its estimate is now ${oneDecimal(b.value[c.i])}.`;
}

export const resultRow = run => `${run.explore ? 'The hero that explores 1 bump in 10' : 'The greedy hero'} collected ${perBump(run.b)} coins per bump.`;
