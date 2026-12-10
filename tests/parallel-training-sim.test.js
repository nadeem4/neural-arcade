import { describe, it, expect } from 'vitest';
import runs from '../concepts/parallel-training/runs.js';
import { recordRuns } from '../concepts/parallel-training/record.js';
import { measure, lines, rows, WORDS } from '../concepts/parallel-training/sim.js';

const SIZES = [1, 100, 1000];

describe('lesson 21, the recorded runs', () => {
  it('runs.js matches a fresh recording, except the waits this machine measured (re-run node concepts/parallel-training/record.js if the training changed)', () => {
    const fresh = recordRuns();
    for (const n of SIZES) {
      for (const r of [fresh[n], runs[n]]) expect(Number.isFinite(r.wall) && r.wall > 0).toBe(true);
      const { wall: _a, ...a } = fresh[n], { wall: _b, ...b } = runs[n];
      expect(a).toEqual(b);
    }
  }, 30000);

  it('all three runs reach the mark, and more robots need fewer updates but use more robot-seconds', () => {
    for (const n of SIZES) expect(runs[n].ok).toBe(true);
    expect(runs[1].upd).toBeGreaterThan(runs[100].upd);
    expect(runs[100].upd).toBeGreaterThan(runs[1000].upd);
    expect(runs[1].rs).toBeLessThan(runs[100].rs);
    expect(runs[100].rs).toBeLessThan(runs[1000].rs);
  });

  it('this lab runs robots one after another, so 1,000 robots wait longer than 1, but side by side they wait the least', () => {
    expect(runs[1000].wall).toBeGreaterThan(runs[1].wall);
    const side = n => runs[n].upd * 5;
    expect(side(1000)).toBeLessThan(side(100));
    expect(side(100)).toBeLessThan(side(1));
  });
});

describe('lesson 21, scene 1: timing the lab', () => {
  it('rolls the same robot-seconds every time and divides them by the clock it is given', async () => {
    const clock = secs => { let k = 0; return () => secs[k++] * 1000; };
    const a = await measure(60, clock([0, 2]));
    const b = await measure(60, clock([0, 4]));
    expect(a.rs).toBe(b.rs);
    expect(a.rs).toBeGreaterThan(60);
    expect(a.rate).toBeCloseTo(a.rs / 2, 9);
    expect(b.rate).toBeCloseTo(a.rs / 4, 9);
    const tale = WORDS.speedTale(a);
    expect(tale).toContain(`${a.rs.toFixed(0)} robot-seconds in 2.00 seconds of waiting`);
    expect(tale).toContain(`${(a.rs / 3600).toFixed(2)} hours`);
  });

  it('lets the page repaint every 50 robots', async () => {
    const seen = [];
    await measure(120, () => 0, n => { seen.push(n); });
    expect(seen).toEqual([50, 100]);
  });
});

describe('lesson 21, scenes 2 and 3: the recorded runs on screen', () => {
  it('the tale quotes the recorded updates and waits', () => {
    const tale = WORDS.moreTale(runs);
    expect(tale).toContain(`in ${runs[1].upd} updates, with 100 robots in ${runs[100].upd}, and with 1,000 robots in ${runs[1000].upd}`);
    expect(tale).toContain(`the waits would be ${runs[1000].upd * 5} seconds for 1,000 robots and ${runs[1].upd * 5} for 1`);
  });

  it('the last scene says how many hours one real robot would need for the 1,000-robot run', () => {
    expect(WORDS.costMeans(runs[1000])).toContain(`${(runs[1000].rs / 3600).toFixed(1)} hours`);
  });

  it('the table has a row per run in order, with hours equal to robot-seconds over 3,600', () => {
    const t = rows([runs[100], runs[1000]]);
    expect(t).toHaveLength(2);
    expect(t[0].slice(0, 2)).toEqual(['100', runs[100].upd]);
    expect(t[1][0]).toBe('1,000');
    expect(t[1][5]).toBe((runs[1000].rs / 3600).toFixed(1));
  });

  it('the chart has one named line per run, ending at the run\'s own wait, with the 1,000-robot line gold', () => {
    const l = lines([runs[1], runs[100], runs[1000]]);
    expect(l.map(x => x.label)).toEqual(['1 robot', '100 robots', '1,000 robots']);
    expect(l.map(x => x.gold)).toEqual([false, false, true]);
    expect(l[2].pts.at(-1)[0]).toBeCloseTo(runs[1000].wall, 9);
    expect(l[2].pts.at(-1)[1]).toBe(5);
  });
});
