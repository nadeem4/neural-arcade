import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim } from '../worlds/outpost/index.js';
import runs from '../concepts/system-identification/runs.js';
import { recordRuns } from '../concepts/system-identification/record.js';
import { YARD, LAG, trial } from '../concepts/reality-gap/sim.js';
import { PUSHES, LIMIT, PASS, labCurves, curves, gapOf, labs, key, chartLines, WORDS } from '../concepts/system-identification/sim.js';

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
  it('a lab has a recorded training exactly when its gap is at or under the limit, and at most 3 do', () => {
    const under = labs().filter(([d, l]) => gap(d, l) <= LIMIT).map(([d, l]) => key(d, l));
    expect(labs()).toHaveLength(49);
    expect(Object.keys(runs.labs).sort()).toEqual(under.sort());
    expect(under.length).toBeLessThanOrEqual(3);
  });

  it('the lab with delay 3 and weight 2 passes, and its curves end close to the yard but not on it', () => {
    expect(runs.labs['3,2']).toBeDefined();
    expect(gap(3, 2)).toBeGreaterThan(.05);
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
  it('the robot from the lab as it was passes 12 yard pushes or fewer; matched to delay 3 and weight 2, with or without variety, 18 or more', () => {
    expect(runs.default.n).toBeLessThanOrEqual(12);
    expect(runs.labs['3,2'].matched.n).toBeGreaterThanOrEqual(PASS);
    expect(runs.labs['3,2'].around.n).toBeGreaterThanOrEqual(PASS);
  });

  it('three labs fit the push test; only the one with the same delay and weight as the yard trains a robot that stays up with no variety', () => {
    expect(Object.keys(runs.labs)).toHaveLength(3);
    for (const [k, r] of recorded()) expect(r.matched.n >= PASS, k).toBe(k === '3,2');
  });

  it('chart lines are the controller B curves, named Lab and Yard, the yard in gold', () => {
    const lab = labCurves(0, 0), [a, b] = chartLines(lab, runs.yard);
    expect([a.label, b.label]).toEqual(['Lab', 'Yard']);
    expect(a.pts).toEqual(PUSHES.map((f, i) => [f, lab[1][i]]));
    expect(b.pts).toEqual(PUSHES.map((f, i) => [f, runs.yard[1][i]]));
    expect(a.gold).toBeFalsy(); expect(b.gold).toBe(true);
  });

  it('the first tale quotes the yard curve, the second the gap and the dials', () => {
    const y = runs.yard[1];
    expect(WORDS.oneTale(runs.yard)).toContain(`${y[0].toFixed(1)} degrees and a 60 newton push ${y.at(-1).toFixed(1)} degrees`);
    expect(WORDS.twoTale(3, 2, .18)).toBe(`With a delay of 30 ms and 2 kg of extra weight the gap fell to 0.2 degrees, under the limit of ${LIMIT}.`);
  });

  it('the third tale quotes the three counts, and what it means follows them', () => {
    const run = n => ({ n });
    const tale = WORDS.threeTale({ default: run(0), matched: run(20), around: run(19) });
    expect(tale).toContain('passed 0 of 20');
    expect(tale).toContain('your matched lab 20 of 20');
    expect(tale).toContain('a little variety 19 of 20');
    const means = (m, a) => WORDS.threeMeans({ default: run(0), matched: run(m), around: run(a) });
    expect(means(20, 20)).toContain('matched lab works in the yard');
    expect(means(20, 20)).not.toMatch(/fell|more than one/i);
    expect(means(0, 20)).toContain('matched lab fell in the yard');
    expect(means(0, 20)).toContain('little variety works there');
    expect(means(0, 0)).toContain('little variety fell there too');
    expect(means(0, 0)).toMatch(/more than one lab/i);
  });

  it('the last tale and rows quote the recorded counts and the gap', () => {
    const d = { default: { n: 0 }, matched: { n: 20 }, around: { n: 18 } };
    expect(WORDS.fourTale(d)).toContain('passed 0 of 20 yard pushes. A lab matched to measurements passed 20 of 20');
    expect(WORDS.fourRows(d, .18).map(r => r[1])).toEqual(['Pushed the yard and read 12 lean numbers', 'Gap went to 0.2 degrees', 'Around your numbers: 18 of 20']);
  });
});
