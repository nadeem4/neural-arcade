import { describe, it, expect } from 'vitest';
import { train, trainTable, SIZES } from '../games/balance/q-learners.js';

const avg = a => a.reduce((s, v) => s + v, 0) / a.length;

describe('the network learner', () => {
  it('has 58 numbers and the same seed gives the same tries', () => {
    expect(SIZES).toEqual([4, 8, 2]);
    const run = () => train({ seed: 1, episodes: 20, replay: true, freeze: true }).lens;
    expect(run()).toEqual(run());
  });
  it('hands each finished try to onEp with its cart and pole trace, two numbers per frame', () => {
    const seen = [];
    const { lens } = train({ seed: 1, episodes: 3, onEp: (ep, len, net, tr) => seen.push([ep, len, tr.length]) });
    expect(seen.map(s => s[0])).toEqual([0, 1, 2]);
    seen.forEach(([, len, n], i) => { expect(len).toBe(lens[i]); expect(n).toBeGreaterThanOrEqual(2 * len); });
  });
});

describe('the table learner', () => {
  it('counts the cells as slices to the fourth, and the cells it reached', () => {
    const r = trainTable({ seed: 1, episodes: 300, slices: 100 });
    expect(r.cells).toBe(100_000_000);
    expect(r.visited).toBeGreaterThan(0);
    expect(r.once).toBeLessThanOrEqual(r.visited);
  });
  it('with 100 slices a try seldom comes back to a cell, so learning stays short', () => {
    const r = trainTable({ seed: 1, episodes: 1500, slices: 100 });
    expect([r.visited, r.once]).toEqual([6034, 4401]);
    expect(+(avg(r.lens.slice(-150)) / 60).toFixed(1)).toBe(0.7);
  });
});
