import { describe, it, expect } from 'vitest';
import { demo, trainTwo, trials, twoPolicy, oddsOf, averageTry, needs, isGood, keepRow, WORDS } from '../concepts/multimodal-actions/sim.js';

const passes = (l, r) => ({ left: Array.from({ length: l }, (_, k) => demo(1, k)), right: Array.from({ length: r }, (_, k) => demo(-1, k)) });
const two = trainTwo(passes(4, 4));

describe('lesson 14, two right answers', () => {
  it('a pass on the left bends up the board and a pass on the right bends down, and both end at the bench', () => {
    const [l, r] = [demo(1, 0), demo(-1, 0)];
    expect(Math.max(...l.path.map(p => p[1]))).toBeGreaterThan(.65);
    expect(Math.min(...r.path.map(p => p[1]))).toBeLessThan(.35);
    for (const d of [l, r]) {
      expect(d.path.at(-1)[0]).toBeGreaterThanOrEqual(.9);
      expect(d.pairs).toHaveLength(d.path.length - 1);
    }
  });

  it('the average of 4 left and 4 right passes hits the post in at least 5 of 20 runs, and the sentence reports the counts', () => {
    const t = averageTry(passes(4, 4));
    expect(t.hits).toBeGreaterThanOrEqual(5);
    expect(WORDS.avgTale({ hits: 12, ok: 8 })).toBe('The copy that predicts the average action hit the post in 12 of 20 runs and reached the bench in 8.');
  });

  it('choosing again at every step hits the post in at least 10 of 20 runs', () => {
    expect(trials(twoPolicy(two, 1)).hits).toBeGreaterThanOrEqual(10);
  });

  it('keeping each choice for 30 steps hits the post in at most 2 of 20 runs and keeping it for 5 steps in more than 2', () => {
    expect(isGood({ keep: 30, ...trials(twoPolicy(two, 30)) })).toBe(true);
    expect(trials(twoPolicy(two, 5)).hits).toBeGreaterThan(2);
  });

  it('uneven passes keep the ordering: 8 left and 3 right hit at least 10 when choosing every step and at most 2 when keeping 30 steps', () => {
    const uneven = trainTwo(passes(8, 3));
    expect(trials(twoPolicy(uneven, 1)).hits).toBeGreaterThanOrEqual(10);
    expect(trials(twoPolicy(uneven, 30)).hits).toBeLessThanOrEqual(2);
  });

  it('the chance net is near one half along the way when the passes are balanced', () => {
    for (const x of [.15, .3, .45]) expect(Math.abs(oddsOf(two, [x, .5]) - .5)).toBeLessThan(.1);
  });

  it('the same passes and seeds give the same 20 runs', () => {
    expect(trials(twoPolicy(two, 10)).rs.map(r => r.path.length)).toEqual(trials(twoPolicy(two, 10)).rs.map(r => r.path.length));
  });

  it('the first task names the passes still to show, only after a try', () => {
    expect(needs(passes(1, 3))).toEqual(['2 more passes on the left']);
    expect(needs(passes(2, 0))).toEqual(['1 more pass on the left', '3 more passes on the right']);
    expect(needs(passes(3, 3))).toEqual([]);
    expect(WORDS.avgTask(passes(0, 3), true)).toContain('Still to show: 3 more passes on the left.');
    expect(WORDS.avgTask(passes(0, 3), false)).not.toContain('Still to show');
    expect(WORDS.avgTask(passes(3, 3), true)).not.toContain('Still to show');
  });

  it('the keep task says to move the dial up when the last try kept the choice for fewer than 30 steps', () => {
    expect(WORDS.keepTask({ keep: 1 })).toContain('Keeping for 1 step is not enough yet, so move the dial up to 30 or more.');
    expect(WORDS.keepTask({ keep: 29 })).toContain('Keeping for 29 steps is not enough yet');
    expect(WORDS.keepTask({ keep: 40 })).not.toContain('not enough');
    expect(WORDS.keepTask(null)).not.toContain('not enough');
  });

  it('the scenes print the counts from the trials they were made from', () => {
    expect(WORDS.freshTale({ hits: 20 })).toContain('hit the post in 20 of 20 runs.');
    expect(WORDS.keepTale({ keep: 30, hits: 0, ok: 20 })).toBe('Keeping each choice for 30 steps, the copy hit the post in 0 of 20 runs and reached the bench in 20.');
    expect(keepRow({ keep: 1, hits: 11, ok: 9 })).toEqual(['Keep each choice 1 step', '11 of 20', '9 of 20']);
    expect(WORDS.endRows({ hits: 20, ok: 0 }, { hits: 15, ok: 5 }, { keep: 30, hits: 0, ok: 20 })).toEqual([
      ['Average', '20 of 20', '0 of 20'], ['Choose again every step', '15 of 20', '5 of 20'], ['Keep each choice 30 steps', '0 of 20', '20 of 20'],
    ]);
    expect(WORDS.chipPasses(3, 4)).toBe('3 left, 4 right');
    expect(WORDS.chipHits({ hits: 7 })).toBe('7 of 20 hit the post');
  });
});
