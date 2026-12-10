import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim, makeLab } from '../worlds/outpost/index.js';
import runs from '../concepts/reality-gap/runs.js';
import { recordRuns } from '../concepts/reality-gap/record.js';
import { N, YARD, LAG, trial, episode, setting, WORDS } from '../concepts/reality-gap/sim.js';

let mj;
beforeAll(async () => { mj = await loadMujoco(); });

describe('lesson 22, the recorded runs', () => {
  it('runs.js matches a fresh recording made in under 6 seconds (re-run node concepts/reality-gap/record.js if the training changed)', async () => {
    const t0 = performance.now(), fresh = await recordRuns();
    expect(performance.now() - t0).toBeLessThan(6000);
    expect(fresh).toEqual(runs);
  });

  it('the watched push ends each run the way the record says, live: up when all 20 stayed up, down or shaking when not', () => {
    const rigs = { lab: [makeLab(), 0], yard: [makeSim(mj, YARD), LAG] };
    for (const n of ['friction', 'weight', 'delay']) { const { make, delay } = setting(n); rigs[n] = [make(), delay]; }
    for (const [key, [sim, delay]] of Object.entries(rigs)) {
      expect(trial(sim, runs.p, { delay, push: runs[key].push }).ok, key).toBe(runs[key].n === N);
    }
  });
});

describe('lesson 22, the gap', () => {
  it('the lab stays up at least 18 of 20 and the yard is at least 8 lower', () => {
    expect(runs.lab.n).toBeGreaterThanOrEqual(18);
    expect(runs.lab.n - runs.yard.n).toBeGreaterThanOrEqual(8);
  });

  it('the trained lean setting is stronger than the hand-built 60 the sentence compares it to', () => {
    expect(runs.p[0]).toBeGreaterThan(60);
  });

  it('exactly one of the three tests drops below 17 of 20, and the sentence names that one', () => {
    const low = ['friction', 'weight', 'delay'].filter(n => runs[n].n < 17);
    expect(low).toEqual(['delay']);
    expect(WORDS.threeTale(runs)).toContain('Only delay made it fall.');
    expect(WORDS.fourTale(runs)).toContain('was delay.');
  });

  it('the sentences print the recorded counts', () => {
    expect(WORDS.oneTale(runs)).toContain(`stayed up in ${runs.lab.n} of 20 pushes`);
    expect(WORDS.twoTale(runs)).toContain(`stayed up in ${runs.yard.n} of 20 pushes`);
    expect(WORDS.threeTale(runs)).toContain(`friction the lab robot stayed up in ${runs.friction.n} of 20 pushes, with the yard's weight in ${runs.weight.n} of 20`);
  });
});

describe('lesson 22, the delay test', () => {
  it('holds the command back 3 ticks once, in the episode, and not again in the lab', () => {
    const { make, delay } = setting('delay'), idle = make(), strong = make();
    expect(delay).toBe(3);
    idle.reset(.03); strong.reset(.03);
    const a = episode(idle, [0, 0, 0, 0], { delay }), b = episode(strong, [500, 0, 0, 0], { delay });
    for (let k = 1; k <= 4; k++) {
      a.step(); b.step();
      if (k <= 3) expect(strong.s.v).toBe(idle.s.v);
    }
    expect(strong.s.v).not.toBe(idle.s.v);
  });
});
