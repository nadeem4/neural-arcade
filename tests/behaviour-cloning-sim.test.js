import { describe, it, expect } from 'vitest';
import { STARTS, TEST, VMAX, follow, keyTarget, script, teach, tick, seen, train, plotOf, tryRow, WORDS } from '../concepts/behaviour-cloning/sim.js';

const demo = k => {
  let d = { hand: STARTS[k], rec: [], done: false }, n = 0;
  const s = script(k);
  while (!d.done && n < 1000) { d = tick(d, teach(d.hand, s)); n++; }
  return { ...d, n };
};
const demos = k => Array.from({ length: k }, (_, i) => demo(i).rec);
const miss = p => Math.hypot(.86 - p[0], .22 - p[1]);

describe('lesson 12, copy the teacher', () => {
  it('follow heads for a pointer or an arrow key at the hand speed, each part held to -1 and 1', () => {
    const hand = [.5, .5];
    const [x, y] = follow(hand, [.9, .5 + VMAX / 2]);
    expect(x).toBe(1);
    expect(y).toBeCloseTo(.5, 9);
    expect(follow(hand, [0, 1])).toEqual([-1, 1]);
    for (const [dir, want] of [[[1, 0], [1, 0]], [[-1, 0], [-1, 0]], [[0, 1], [0, 1]], [[0, -1], [0, -1]]]) {
      follow(hand, keyTarget(hand, dir)).forEach((v, i) => expect(v).toBeCloseTo(want[i], 9));
    }
  });

  it('a scripted demonstration ends within 0.03 of the shelf and records one pair a tick', () => {
    for (let k = 0; k < STARTS.length; k++) {
      const d = demo(k);
      expect(d.done).toBe(true);
      expect(miss(d.hand)).toBeLessThan(.03);
      expect(d.rec).toHaveLength(d.n);
      expect(d.rec[0].input).toEqual(seen(STARTS[k]));
      expect(d.rec.every(p => p.target.every(v => Math.abs(v) <= 1))).toBe(true);
    }
  });

  it('a copy of one demonstration misses the shelf from the test starts that five demonstrations reach', () => {
    const one = train(demos(1), 120), five = train(demos(5), 120);
    expect(one.ok).toBeLessThanOrEqual(3);
    expect(five.miss).toBeLessThan(one.miss);
  });

  it('five demonstrations at 120 rounds reach 5 of 6 or more, and at 4 rounds fewer than 5', () => {
    expect(train(demos(5), 120).ok).toBeGreaterThanOrEqual(5);
    expect(train(demos(5), 4).ok).toBeLessThan(5);
  });

  it('a tick holds the hand inside the 1 by 1 board', () => {
    expect(tick({ hand: [.999, .001], rec: [] }, [1, -1]).hand).toEqual([1, 0]);
  });

  it('the reached count and the average miss are those of the test runs, in whole centimetres on the 4 metre board', () => {
    const r = train(demos(5), 40), ends = r.paths.map(p => miss(p.at(-1)));
    expect(r.paths).toHaveLength(TEST.length);
    expect(r.ok).toBe(ends.filter(d => Math.round(d * 400) <= 20).length);
    expect(r.miss).toBe(Math.round(ends.reduce((a, b) => a + b, 0) / ends.length * 400));
  });

  it('the scenes print the counts, centimetres and errors they were made from', () => {
    const one = { demos: 1, rounds: 120, ok: 2, miss: 137, loss: [.039, .011] };
    const five = { demos: 5, rounds: 120, ok: 6, miss: 7, loss: [.039, .011] };
    expect(WORDS.oneTale(one)).toBe('The copy learned from one demonstration. Started from 6 new places, it finished within 20 centimetres of the shelf 2 times out of 6, and it finished 137 centimetres from the shelf on average.');
    expect(WORDS.fiveTale(five, one)).toBe('With 5 demonstrations the copy finished within 20 centimetres of the shelf 6 times out of 6, and 7 centimetres away on average. With 1 demonstration it was 137 centimetres away.');
    expect(WORDS.practiceTale({ ...five, rounds: 1, ok: 1 })).toBe('After 1 round the copy reached the shelf 1 time out of 6. The error between its actions and yours fell from 0.039 to 0.011.');
    expect(WORDS.learnedRows(one, five)).toEqual([['1 demonstration', '2 of 6', '137 cm'], ['5 demonstrations', '6 of 6', '7 cm']]);
    expect(tryRow({ ...five, rounds: 40 })).toEqual(['40 rounds', '6 of 6', '7 cm', '0.011']);
  });

  it('a try that falls short names its reason, and a try that succeeds does not', () => {
    const short = { rounds: 4, ok: 0, loss: [.039, .036] };
    expect(WORDS.practiceTask(short)).toContain('After 4 rounds it reached the shelf 0 times, because its error was still 0.036. It has not practised enough yet, so try more rounds.');
    expect(WORDS.practiceTask({ ...short, ok: 5 })).not.toContain('After');
    expect(WORDS.practiceTask(null)).not.toContain('After');
    const full = WORDS.practiceTask({ ...short, rounds: 120 });
    expect(full).toContain('After 120 rounds');
    expect(full).toContain('did not cover enough places');
    expect(full).not.toContain('try more rounds');
  });

  it('the plot has one point for each round, on an error axis that holds the first error', () => {
    const p = plotOf({ rounds: 3, loss: [.039, .02, .011] });
    expect(p.lines[0].pts).toEqual([[0, .039], [1, .02], [2, .011]]);
    expect([p.x, p.y]).toEqual([[0, 3], [0, .04]]);
  });
});
