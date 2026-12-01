import { describe, it, expect } from 'vitest';
import saved from '../games/balance/lesson-runs.js';
import { recordLessons } from '../games/balance/lesson-data.js';

const R = saved.runs, f3 = v => +v.toFixed(3);

describe('the recorded runs behind lessons 18 and 19', () => {
  it('lesson-runs.js matches a fresh recording (re-run node games/balance/lesson-data.js if the learners changed)', () => {
    expect(JSON.parse(JSON.stringify(recordLessons()))).toEqual(saved);
  }, 120000);

  it('records seven settings of 100 curve points each, 1,500 tries, 58 numbers', () => {
    expect(Object.keys(R)).toEqual(['plain', 'mem', 'frz', 'both', 't3', 't10', 't100']);
    for (const r of Object.values(R)) expect(r.curve).toHaveLength(100);
    expect([saved.episodes, saved.bucket, saved.weights]).toEqual([1500, 15, 58]);
  });
  it('averages the last 150 tries: only the memory and the frozen copy together hold the pole', () => {
    expect(Object.fromEntries(Object.entries(R).map(([k, r]) => [k, r.end]))).toEqual({ plain: 0.3, mem: 0.3, frz: 2.2, both: 19.8, t3: 1.8, t10: 4.0, t100: 0.7 });
  });
  it('keeps each best try with its try number', () => {
    expect(Object.fromEntries(Object.entries(R).map(([k, r]) => [k, [r.best.len, r.best.ep]])))
      .toEqual({ plain: [179, 279], mem: [167, 51], frz: [1200, 805], both: [1200, 421], t3: [667, 1037], t10: [932, 1069], t100: [185, 1381] });
  });
  it('counts the cells of the table of 100 slices', () => {
    expect([R.t100.cells, R.t100.visited, R.t100.once]).toEqual([100_000_000, 6034, 4401]);
  });
  it('trims a stored try to its first 360 frames of cart and pole', () => {
    expect(R.both.best.tr).toHaveLength(720);
    expect(R.t100.best.tr.length).toBeLessThanOrEqual(720);
  });
  it('lesson 18: 20 updates of one moment move the moment next to it too', () => {
    const { before, after } = saved.gen;
    expect([before.a, after.a, before.b, after.b].map(f3)).toEqual([-0.82, -0.893, -0.819, -0.893]);
  });
  it('lesson 19: the frozen copy holds the target still', () => {
    const { plain, frozen } = saved.sum;
    expect([plain.start.q, plain.start.target, plain.end.q, plain.end.target].map(f3)).toEqual([-0.82, -0.725, -0.712, -0.699]);
    expect([frozen.end.q, frozen.end.target].map(f3)).toEqual([-0.728, -0.725]);
  });
});
