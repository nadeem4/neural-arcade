import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeLab, makeSim } from '../worlds/outpost/index.js';
import runs from '../concepts/observations/runs.js';
import { recordRuns } from '../concepts/observations/record.js';
import { pass, yardDemo, table, WORDS } from '../concepts/observations/sim.js';

let mj;
beforeAll(async () => { mj = await loadMujoco(); });

describe('lesson 20, the recorded runs', () => {
  it('runs.js matches a fresh recording (re-run node concepts/observations/record.js if the training changed)', async () => {
    expect(await recordRuns()).toEqual(runs);
  }, 30000);
});

describe('lesson 20, scenes 1 and 2: what each policy saw', () => {
  it('four readings keep the robot on its mark on at most 30 percent of lab tries', () => {
    expect(runs.four.lab).toBeLessThanOrEqual(30);
  });

  it('the true-pull policy keeps it on its mark on at least 90 percent of lab tries and at least 50 points fewer in the yard', () => {
    expect(runs.pull.lab).toBeGreaterThanOrEqual(90);
    expect(runs.pull.lab - runs.pull.yard).toBeGreaterThanOrEqual(50);
  });

  it('the short memory keeps it on its mark on at least 60 percent of yard tries, more than either other policy', () => {
    expect(runs.memory.yard).toBeGreaterThanOrEqual(60);
    expect(runs.memory.yard).toBeGreaterThan(runs.four.yard);
    expect(runs.memory.yard).toBeGreaterThan(runs.pull.yard);
  });

  it('the lab test tells the true-pull policy the real pull and the yard test tells it there is none', () => {
    const W = runs.pull.w;
    expect(pass('pull', W, makeLab())).toBe(runs.pull.lab);
    expect(pass('pull', W, makeSim(mj), 0)).toBe(runs.pull.yard);
    expect(pass('pull', W, makeSim(mj))).toBeGreaterThan(runs.pull.yard);
  });

  it('the sentences quote the recorded percentages', () => {
    expect(WORDS.oneTale(runs)).toBe(`In the lab, the policy with four readings kept the robot on its mark on ${runs.four.lab} percent of tries. With the true pull added it did so on ${runs.pull.lab} percent. With a short memory added it did so on ${runs.memory.lab} percent.`);
    const two = WORDS.twoTale(runs);
    expect(two).toContain(`four readings kept the robot on its mark on ${runs.four.yard} percent of tries`);
    expect(two).toContain(`managed ${runs.pull.yard} percent, against ${runs.pull.lab} percent in the lab`);
    expect(two).toContain(`The short memory managed ${runs.memory.yard} percent`);
  });
});

describe('lesson 20, the yard demo', () => {
  const endOf = id => {
    const sim = makeSim(mj);
    sim.reset(0);
    const d = yardDemo(sim, id, runs[id].w);
    while (!d.step());
    return Math.abs(sim.s.x);
  };

  it('under a 5 newton pull the true-pull policy, told there is none, ends off its mark and the memory ends on it', () => {
    expect(endOf('pull')).toBeGreaterThan(.1);
    expect(endOf('memory')).toBeLessThan(.1);
  });
});

describe('lesson 20, the table', () => {
  it('has a row for each policy and place tried, in policy order, and marks the memory in the yard', () => {
    const tried = [{ id: 'memory', where: 'lab' }, { id: 'four', where: 'lab' }, { id: 'memory', where: 'yard' }];
    const t = table(tried, runs);
    expect(t.rows).toEqual([
      ['Four readings', 'lab', `${runs.four.lab} percent`],
      ['Four readings and a short memory', 'lab', `${runs.memory.lab} percent`],
      ['Four readings and a short memory', 'yard', `${runs.memory.yard} percent`],
    ]);
    expect(t.win).toBe(2);
    expect(table([], runs).win).toBe(-1);
  });
});
