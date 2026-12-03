import { describe, it, expect } from 'vitest';
import { BUMPS, pick, createRun, say, resultRow } from '../concepts/exploration/sim.js';
import { createBlocks, bump } from '../concepts/bandit/sim.js';

function play(run, n = BUMPS) {
  const log = [];
  while (run.b.bumps < n) { const c = run.choose(); log.push({ ...c, pay: run.hit(c), value: run.b.value[c.i] }); }
  return log;
}

describe('the hero chooses', () => {
  it('tries A, B, C once, then stays greedy: 198, 1, 1 and 1,001 coins', () => {
    const run = createRun(false), log = play(run);
    expect(log.slice(0, 3).map(l => [l.i, l.pay, l.kind])).toEqual([[0, 7, 'try'], [1, 2, 'try'], [2, 1, 'try']]);
    expect(log.slice(3).every(l => l.i === 0 && l.kind === 'best')).toBe(true);
    expect(run.b.n).toEqual([198, 1, 1]);
    expect(run.b.total).toBe(1001);
  });

  it('with explore on: random bump 9 is C and pays 5, random bump 31 is B and pays 13 (value 7.5); ends 32, 158, 10 and 1,434 coins', () => {
    const run = createRun(true), log = play(run);
    expect(log[8]).toMatchObject({ i: 2, pay: 5, kind: 'random' });
    expect(log[30]).toMatchObject({ i: 1, pay: 13, kind: 'random', value: 7.5 });
    expect(run.b.n).toEqual([32, 158, 10]);
    expect(run.b.total).toBe(1434);
  });

  it('never draws from the choice stream when explore is off', () => {
    const b = createBlocks();
    [0, 1, 2].forEach(i => bump(b, i));
    const boom = () => { throw new Error('drawn'); };
    expect(pick(b, 0, boom)).toMatchObject({ i: 0, kind: 'best' });
  });

  it('breaks a tie for the first block', () => {
    const b = createBlocks();
    b.n = [1, 1, 1]; b.value = [4, 4, 4];
    expect(pick(b, 0, () => 0.5).i).toBe(0);
  });
});

describe('the line under the controls and the result rows', () => {
  const upTo = (explore, n) => { const run = createRun(explore); let c; play(run, n - 1); c = run.choose(); const pay = run.hit(c); return say(run, c, pay); };

  it('has a start line, an after-three line, a random line and the two end lines', () => {
    expect(say(createRun(false))).toBe('The hero has never bumped these blocks. It will try each one once, then be greedy.');
    expect(upTo(false, 3)).toBe('It tried each block once. A paid 7, B paid 2 and C paid 1. A has the highest estimate, so the greedy hero bumps A from now on.');
    expect(upTo(true, 3)).toBe('It tried each block once. A paid 7, B paid 2 and C paid 1. A has the highest estimate.');
    expect(upTo(true, 9)).toBe('This bump was a random one. The hero tried block C.');
    expect(upTo(false, 200)).toBe('200 bumps, and 198 of them went to block A. It collected 1,001 coins, which is 5.0 per bump. It never found out that block B pays 8 on average, because it never tried B again.');
    expect(upTo(true, 200)).toBe('This time it collected 1,434 coins, which is 7.2 per bump. Bump 31 was a random try of block B, and B paid 13. Its estimate jumped to 7.5, above A\u2019s, so the hero switched to B.');
  });

  it('writes a result row for each mode', () => {
    const g = createRun(false), e = createRun(true);
    play(g); play(e);
    expect(resultRow(g)).toBe('The greedy hero collected 5.0 coins per bump.');
    expect(resultRow(e)).toBe('The hero that explores 1 bump in 10 collected 7.2 coins per bump.');
  });
});
