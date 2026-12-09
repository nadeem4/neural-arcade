import { describe, it, expect } from 'vitest';
import { play, trials, train, clean, copy, teacher, off, seen, strayStep, plotOf, pushRow, lowTry, highTry, WORDS } from '../concepts/compounding-error/sim.js';

const net = train(clean());
const fixesOf = seeds => seeds.map(s => { const run = play(copy(net), s, 1); return play(copy(net), s, 1, strayStep(run)).rec; });
const fixes = fixesOf([201, 202, 203]);

describe('lesson 13, why the copy drifts', () => {
  it('the teacher reaches the shelf in all 20 runs at the full push', () => {
    expect(trials(teacher, 1).ok).toBe(20);
  });

  it('the clean copy reaches the shelf at no push and fails at a push of 80 percent or more', () => {
    expect(trials(copy(net), 0).ok).toBeGreaterThanOrEqual(18);
    expect(trials(copy(net), .8).ok).toBeLessThanOrEqual(10);
    expect(trials(copy(net), 1).ok).toBeLessThanOrEqual(10);
  });

  it('the single run of scene 1 (seed 100) ends at the wall', () => {
    const run = play(copy(net), 100, 1);
    expect(run.crash).toBeGreaterThanOrEqual(0);
    expect(WORDS.cleanTale(run)).toContain(`hit the wall after ${run.crash + 1} steps`);
  });

  it('a run that reaches the shelf off the line says how far it strayed', () => {
    expect(WORDS.cleanTale({ crash: -1, worst: .0625 })).toContain('reached the shelf but strayed 25 centimetres from the line');
  });

  it('each take-over seed leaves the line by more than 0.04 before the copy crashes', () => {
    for (const s of [201, 202, 203]) {
      const run = play(copy(net), s, 1), k = strayStep(run);
      expect(k).toBeGreaterThan(0);
      expect(Math.abs(off(run.path[k]))).toBeGreaterThan(.04);
      expect(Math.abs(off(run.path[k - 1]))).toBeLessThanOrEqual(.04);
      expect(run.crash).toBeGreaterThan(k);
    }
  });

  it('a take-over records the teacher from the take-over step to the end of the run and nothing before it', () => {
    const run = play(copy(net), 201, 1), from = 16, taken = play(copy(net), 201, 1, from);
    expect(taken.path.slice(0, from + 1)).toEqual(run.path.slice(0, from + 1));
    expect(taken.rec).toHaveLength(taken.path.length - 1 - from);
    expect(taken.rec[0].input).toEqual(seen(taken.path[from]));
    expect(taken.rec[0].target).toEqual(teacher(taken.path[from]));
    expect(taken.rec.every(p => p.target.every(v => Math.abs(v) <= 1))).toBe(true);
  });

  it('a copy retrained with the three corrections reaches the shelf at least 5 runs more of 20 at the full push', () => {
    const better = train([...clean(), ...fixes.flat()]);
    expect(trials(copy(better), 1).ok - trials(copy(net), 1).ok).toBeGreaterThanOrEqual(5);
  });

  it('the 20 trials use the same 20 runs each time', () => {
    const a = trials(copy(net), .6), b = trials(copy(net), .6);
    expect(a.ok).toBe(b.ok);
    expect(a.curve).toEqual(b.curve);
    expect(a.rs).toHaveLength(20);
  });

  it('the scenes print the counts and centimetres they were made from', () => {
    const t = { w: 80, ok: 3, worst: 27 };
    expect(WORDS.growTale(t)).toBe('With the push at 80 percent, 3 of the 20 copies reached the shelf, and the average largest distance from the line was 27 centimetres.');
    expect(pushRow(t)).toEqual(['80 percent', '3 of 20', '27 cm']);
    expect(WORDS.takeTale(3, 171)).toContain('You made 3 corrections, which gave 171 new examples.');
    expect(WORDS.fixTale({ ok: 0 }, { ok: 20 })).toBe('Under the full push, the clean copy reached the shelf 0 times out of 20. After retraining with your corrections it reached the shelf 20 times out of 20.');
    expect(WORDS.wrongRows({ ok: 0, worst: 40 }, { ok: 20, worst: 19 }, { ok: 20, worst: 16 })).toEqual([
      ['Copy of clean demonstrations', '0 of 20', '40 cm'], ['Copy with your corrections', '20 of 20', '19 cm'], ['The teacher itself', '20 of 20', '16 cm'],
    ]);
    expect(plotOf({ curve: [[0, 1], [1, 5]] })).toMatchObject({ x: [0, 2], y: [0, 40], lines: [{ pts: [[0, 1], [1, 5]] }] });
  });

  it('the push task names the test still to run, also when the dial sits at its limits', () => {
    const none = WORDS.growTask([]), zero = { w: 0, ok: 20 }, hard = { w: 100, ok: 0 }, mild = { w: 40, ok: 9 };
    expect(none).not.toContain('Still to run');
    expect(WORDS.growTask([hard])).toContain('Still to run: a push of 0 percent.');
    expect(WORDS.growTask([zero])).toContain('Still to run: a push of 80 percent or more.');
    expect(WORDS.growTask([mild])).toContain('Still to run: a push of 0 percent and a push of 80 percent or more.');
    expect(WORDS.growTask([zero, hard])).not.toContain('Still to run');
    expect([zero, hard, mild].map(t => [lowTry(t), highTry(t)])).toEqual([[true, false], [false, true], [false, false]]);
  });

  it('a missed take-over says why nothing was recorded', () => {
    expect(WORDS.takeTask(true)).toContain('recorded nothing');
    expect(WORDS.takeTask(false)).not.toContain('recorded nothing');
  });
});
