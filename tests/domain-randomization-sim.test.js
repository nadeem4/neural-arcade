import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim } from '../worlds/outpost/index.js';
import { mulberry32 } from '../engine/rng.js';
import runs from '../concepts/domain-randomization/runs.js';
import { recordRuns } from '../concepts/domain-randomization/record.js';
import { YARD, LAG, trial } from '../concepts/reality-gap/sim.js';
import { WIDTHS, draw, best, WORDS } from '../concepts/domain-randomization/sim.js';

let mj;
beforeAll(async () => { mj = await loadMujoco(); });
const at = w => runs.find(r => r.width === w);

describe('draw', () => {
  it('width 0 is the same lab every time', () => {
    const r = mulberry32(3);
    for (let i = 0; i < 50; i++) expect(draw(0, r)).toEqual({ load: 0, drag: .01, delay: 0 });
  });

  it('width 1 stays inside 8 kg, drag .31 and 30 ticks, and does reach beyond the middle', () => {
    const r = mulberry32(4), ds = Array.from({ length: 500 }, () => draw(1, r));
    for (const d of ds) {
      expect(d.load).toBeLessThan(8); expect(d.drag).toBeLessThan(.31); expect(d.delay).toBeLessThanOrEqual(30);
      expect(Number.isInteger(d.delay)).toBe(true);
    }
    expect(Math.max(...ds.map(d => d.delay))).toBeGreaterThan(25);
  });
});

describe('lesson 23, the recorded runs', () => {
  it('runs.js matches a fresh recording made in under 12 seconds (re-run node concepts/domain-randomization/record.js if the training changed)', async () => {
    const t0 = performance.now(), fresh = await recordRuns();
    expect(performance.now() - t0).toBeLessThan(12000);
    expect(fresh).toEqual(runs);
    expect(runs.map(r => r.width)).toEqual([0, .1, .2, .3, .5, .6, .8, 1]);
  }, 20000);

  it('the watched push ends each yard run the way the record says, live, for no variety and for the best width', () => {
    for (const w of [0, best(runs)]) {
      const r = at(w), e = trial(makeSim(mj, YARD), r.p, { delay: LAG, push: r.push });
      expect(e.ok, `width ${w}`).toBe(r.yard === 20);
    }
  });
});

describe('lesson 23, the story', () => {
  it('no variety passes the lab and fails the yard', () => {
    expect(at(0).lab).toBeGreaterThanOrEqual(18);
    expect(at(0).yard).toBeLessThanOrEqual(12);
  });

  it('some small variety passes the yard in 18 of 20 or more, and best() picks the one with the most lab passes among them', () => {
    const small = [.1, .2, .3].map(at).filter(r => r.yard >= 18);
    expect(small.length).toBeGreaterThan(0);
    expect([.1, .2, .3]).toContain(best(runs));
    expect(at(best(runs)).lab).toBe(Math.max(...small.map(r => r.lab)));
  });

  it('best() looks only at the widths tried', () => {
    expect(best(runs, [0])).toBeUndefined();
    expect(best(runs, [0, best(runs), 1])).toBe(best(runs));
  });

  it('every width of 50 percent or more fails at least 4 more labs than the best width', () => {
    for (const w of WIDTHS.filter(w => w >= .5)) expect(at(w).lab, `width ${w}`).toBeLessThanOrEqual(at(best(runs)).lab - 4);
  });

  it('the sentences print the recorded counts and the best width', () => {
    const b = at(best(runs)), wide = at(.5), tried = WIDTHS;
    expect(WORDS.oneTale(runs)).toContain(`${at(0).lab} of 20 lab tests and ${at(0).yard} of 20 yard tests`);
    expect(WORDS.twoTale(runs, tried)).toContain(`With ${Math.round(best(runs) * 100)} percent variety the robot passed ${b.yard} of 20 yard tests, and ${b.lab} of 20 lab`);
    expect(WORDS.threeTale(runs, tried, .5)).toContain(`With 50 percent variety the robot passed ${wide.lab} of 20 lab tests and ${wide.yard} of 20 yard tests. With ${Math.round(best(runs) * 100)} percent it had passed ${b.lab} of 20 lab tests.`);
    expect(WORDS.fourTale(runs, [0, best(runs)])).toContain(`You tried 2 widths. The best was ${Math.round(best(runs) * 100)} percent: the yard passed ${b.yard} of 20 and the lab ${b.lab} of 20.`);
  });
});
