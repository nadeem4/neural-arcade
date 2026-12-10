import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim } from '../worlds/outpost/index.js';
import { mulberry32 } from '../engine/rng.js';
import runs from '../concepts/domain-randomization/runs.js';
import { recordRuns } from '../concepts/domain-randomization/record.js';
import { YARD, LAG, trial } from '../concepts/reality-gap/sim.js';
import { WIDTHS, draw, best, narrow, WORDS } from '../concepts/domain-randomization/sim.js';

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
  it('runs.js matches a fresh recording (re-run node concepts/domain-randomization/record.js if the training changed)', async () => {
    expect(await recordRuns()).toEqual(runs);
    expect(runs.map(r => r.width)).toEqual([0, .1, .2, .3, .4, .5, .6, 1]);
  }, 20000);

  it('the watched push ends each yard run the way the record says, live, at every width', () => {
    for (const w of WIDTHS) {
      const r = at(w), e = trial(makeSim(mj, YARD), r.p, { delay: LAG, push: r.push });
      expect(e.ok, `width ${w}`).toBe(r.yard === 20);
    }
  });
});

describe('lesson 23, the story', () => {
  it('no variety fails the yard and passes fewer of the shared lab exam than the best width', () => {
    expect(at(0).yard).toBeLessThanOrEqual(12);
    expect(at(0).lab).toBeLessThanOrEqual(at(best(runs)).lab - 4);
  });

  it('some small variety passes the yard in 18 of 20 or more, and best() picks the one with the most lab passes among them', () => {
    const small = [.1, .2, .3].map(at).filter(r => r.yard >= 18);
    expect(small.length).toBeGreaterThan(0);
    expect([.1, .2, .3]).toContain(best(runs));
    expect(at(best(runs)).lab).toBe(Math.max(...small.map(r => r.lab)));
  });

  it('the best width passes the yard although the yard is heavier than any practice lab at that width', () => {
    expect(best(runs) * 8).toBeLessThan(YARD.load);
  });

  it('narrow() keeps the widths under 50 percent', () => {
    expect(narrow([0, .4, .5, 1])).toEqual([0, .4]);
  });

  it('best() looks only at the widths tried', () => {
    expect(best(runs, [0])).toBeUndefined();
    expect(best(runs, [0, best(runs), 1])).toBe(best(runs));
  });

  it('no width of 50 percent or more passes more of the shared lab exam than 10, 20 or 30 percent, nor more of the yard, and it passes at least 2 fewer than the best width', () => {
    const small = [.1, .2, .3].map(at);
    for (const w of WIDTHS.filter(w => w >= .5)) {
      expect(at(w).lab, `width ${w}`).toBeLessThanOrEqual(Math.min(...small.map(r => r.lab)));
      expect(at(w).lab, `width ${w}`).toBeLessThanOrEqual(at(best(runs)).lab - 2);
      expect(at(w).yard, `width ${w}`).toBeLessThanOrEqual(Math.max(...small.map(r => r.yard)));
    }
  });

  it('the sentences print the recorded counts and the best width', () => {
    const b = at(best(runs)), wide = at(.5), tried = WIDTHS;
    expect(WORDS.oneTale(runs)).toContain(`${at(0).lab} of 20 lab tests and ${at(0).yard} of 20 yard tests`);
    expect(WORDS.twoTale(runs, tried)).toContain(`With ${Math.round(best(runs) * 100)} percent variety the robot passed ${b.yard} of 20 yard tests, and ${b.lab} of 20 lab`);
    expect(WORDS.threeTale(runs, tried, .5)).toContain(`With 50 percent variety the robot passed ${wide.lab} of 20 lab tests and ${wide.yard} of 20 yard tests. With ${Math.round(best(runs) * 100)} percent it had passed ${b.lab} of 20 lab tests.`);
    expect(WORDS.fourTale(runs, [0, best(runs)])).toContain(`You tried 2 widths. The best was ${Math.round(best(runs) * 100)} percent: the yard passed ${b.yard} of 20 and the lab ${b.lab} of 20.`);
  });
});
