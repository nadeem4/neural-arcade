import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim } from '../worlds/outpost/index.js';
import runs from '../concepts/system-identification/runs.js';
import { recordRuns } from '../concepts/system-identification/record.js';
import { YARD, LAG, trial } from '../concepts/reality-gap/sim.js';
import { LIMIT, PASS, labCurves, curves, gapOf, labs, key, chartLines, WORDS } from '../concepts/system-identification/sim.js';

let mj;
beforeAll(async () => { mj = await loadMujoco(); });
const gap = (d, l) => gapOf(labCurves(d, l), runs.yard);
const recorded = () => Object.entries(runs.labs);

describe('the push test', () => {
  it('a bigger push leans the yard robot more, for both controllers', () => {
    for (const row of runs.yard) expect(row.at(-1)).toBeGreaterThan(row[0]);
  });

  it('the recorded yard curve is what the yard gives now', () => {
    const live = curves(makeSim(mj, YARD), LAG);
    live.flat().forEach((v, i) => expect(runs.yard.flat()[i]).toBeCloseTo(v, 2));
  });

  it('the lab as it was is at least a degree from the yard', () => {
    expect(gap(0, 0)).toBeGreaterThanOrEqual(1);
  });

  it('the gap is the mean absolute difference in degrees', () => {
    expect(gapOf([[1, 2], [3, 4]], [[2, 2], [1, 8]])).toBe((1 + 0 + 2 + 4) / 4);
  });
});

describe('lesson 24, the 49 labs', () => {
  it('only the lab with the same delay and weight as the yard is under the limit, with a clear margin to the next', () => {
    const gaps = labs().map(([d, l]) => [key(d, l), gap(d, l)]).sort((a, b) => a[1] - b[1]);
    expect(labs()).toHaveLength(49);
    expect(gaps[0][0]).toBe('3,2');
    expect(gaps[0][1]).toBeLessThanOrEqual(LIMIT);
    expect(gaps[1][1]).toBeGreaterThan(LIMIT * 1.3);
    expect(Object.keys(runs.labs)).toEqual(['3,2']);
  });
});

describe('lesson 24, the recorded runs', () => {
  it('runs.js matches a fresh recording (re-run node concepts/system-identification/record.js if the training changed)', async () => {
    expect(await recordRuns()).toEqual(runs);
  }, 60000);

  it('the watched push ends each yard run the way the record says, live', () => {
    const all = [['default', runs.default], ...recorded().flatMap(([k, r]) => [[`${k} matched`, r.matched], [`${k} around`, r.around]])];
    for (const [name, r] of all) expect(trial(makeSim(mj, YARD), r.p, { delay: LAG, push: r.push }).ok, name).toBe(r.n === 20);
  });
});

describe('lesson 24, the story', () => {
  it('the robot from the lab as it was passes 12 yard pushes or fewer; the lab with delay 3 and weight 2, matched or with variety, 18 or more', () => {
    expect(runs.default.n).toBeLessThanOrEqual(12);
    expect(runs.labs['3,2'].matched.n).toBeGreaterThanOrEqual(PASS);
    expect(runs.labs['3,2'].around.n).toBeGreaterThanOrEqual(PASS);
  });

  it('chart lines are the controller B curves, named Lab and Yard, the yard in gold', () => {
    const lab = labCurves(0, 0), [a, b] = chartLines(lab, runs.yard);
    expect([a.label, b.label]).toEqual(['Lab', 'Yard']);
    expect(a.gold).toBeFalsy(); expect(b.gold).toBe(true);
  });

  it('the first tale quotes the yard curve, the second the gap and the dials', () => {
    const y = runs.yard[1];
    expect(WORDS.oneTale(runs.yard)).toContain(`${y[0].toFixed(1)} degrees and a 60 newton push ${y.at(-1).toFixed(1)} degrees`);
    expect(WORDS.twoTale(3, 2, .18)).toBe(`With a delay of 30 ms and 2 kg of extra weight the gap fell to 0.2 degrees, under the limit of 0.15.`);
  });

  it('the third tale quotes the three counts', () => {
    const run = n => ({ n });
    const tale = WORDS.threeTale({ default: run(0), matched: run(20), around: run(19) });
    expect(tale).toContain('passed 0 of 20');
    expect(tale).toContain('your matched lab 20 of 20');
    expect(tale).toContain('a little variety 19 of 20');
  });

  it('the last tale and rows quote the recorded counts and the gap', () => {
    const d = { default: { n: 0 }, matched: { n: 20 }, around: { n: 18 } };
    expect(WORDS.fourTale(d)).toContain('passed 0 of 20 yard pushes. A lab matched to measurements passed 20 of 20');
    expect(WORDS.fourRows(d, .18).map(r => r[1])).toEqual(['Pushed the yard and read 24 lean numbers', 'Gap went to 0.2 degrees', 'Around your numbers: 18 of 20']);
  });
});
