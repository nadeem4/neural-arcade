import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim } from '../worlds/outpost/index.js';
import runs from '../concepts/reward-for-a-body/runs.js';
import { recordRuns } from '../concepts/reward-for-a-body/record.js';
import { index, SETTINGS, YARD_LEAN, yardTrial, isCalm, best, WORDS } from '../concepts/reward-for-a-body/sim.js';

const pick = (up, e, s) => ({ up, e, s, ...runs[index({ up, e, s })] });
const fell = r => r.sec < 4.5;
let mj;

beforeAll(async () => { mj = await loadMujoco(); });

describe('lesson 19, the recorded runs', () => {
  it('runs.js matches a fresh recording (re-run node concepts/reward-for-a-body/record.js if the training changed)', async () => {
    expect(await recordRuns()).toEqual(runs);
  });

  it('each of the 8 settings of the three switches has its own recorded run', () => {
    const settings = [];
    for (const up of [0, 1]) for (const e of [0, 1]) for (const s of [0, 1]) settings.push({ up, e, s });
    expect(SETTINGS).toEqual(settings);
    expect(new Set(settings.map(index))).toEqual(new Set([0, 1, 2, 3, 4, 5, 6, 7]));
    expect(runs).toHaveLength(8);
  });

  it('the yard replays a recorded policy live to the recorded numbers, on a robot that has already run another policy', () => {
    const sim = makeSim(mj);
    for (const [i, run] of [[1, runs[1]], [4, runs[4]], [7, runs[7]]]) {
      sim.reset(YARD_LEAN);
      const t = yardTrial(sim, run.w);
      let r;
      while (!(r = t.step()));
      expect(r, `setting ${i}`).toEqual({ sec: run.sec, avg: expect.closeTo(run.avg, 2), rev: run.rev });
    }
  });
});

describe('lesson 19, scene 1: pay for standing up', () => {
  it('upright alone stays up and shakes: more than 12 wheel direction changes', () => {
    const r = pick(1, 0, 0);
    expect(r.sec).toBeGreaterThanOrEqual(4.5);
    expect(r.rev).toBeGreaterThan(12);
    expect(WORDS.oneTale(r)).toBe(`The policy stays up, but with ${r.sec.toFixed(1)} seconds upright of 5, an average torque of ${r.avg.toFixed(2)} newton metres and ${r.rev} changes of wheel direction.`);
  });
});

describe('lesson 19, scene 2: a price on force and on jerks', () => {
  it('every setting that charges energy, jerks or both and pays upright stays up calmly, with less torque than upright alone', () => {
    const calm = [], other = pick(1, 0, 0);
    for (const e of [0, 1]) for (const s of [0, 1]) {
      const r = pick(1, e, s);
      if (!(e || s)) continue;
      expect(r.sec, `energy ${e} smooth ${s}`).toBeGreaterThanOrEqual(4.5);
      expect(r.rev).toBeLessThanOrEqual(12);
      expect(r.avg).toBeLessThan(other.avg);
      calm.push([e, s]);
    }
    expect(calm).toEqual([[0, 1], [1, 0], [1, 1]]);
  });

  it('the sentence quotes the calm run and the upright-alone run', () => {
    const c = pick(1, 1, 1), o = pick(1, 0, 0);
    const tale = WORDS.twoTale(c, o);
    expect(tale).toContain(`With energy and jerks charged the policy had ${c.sec.toFixed(1)} seconds upright of 5, an average torque of ${c.avg.toFixed(2)}`);
    expect(tale).toContain(`With upright alone it had ${o.sec.toFixed(1)} seconds upright of 5, an average torque of ${o.avg.toFixed(2)} newton metres and ${o.rev} changes`);
  });

  it('isCalm accepts a charged run that stands 4.5 seconds with 12 changes and refuses the shaking and the fallen', () => {
    const run = { up: 1, e: 1, s: 0, sec: 4.5, avg: 1, rev: 12 };
    expect(isCalm(run)).toBeTruthy();
    expect(isCalm({ ...run, rev: 13 })).toBeFalsy();
    expect(isCalm({ ...run, sec: 4.4 })).toBeFalsy();
    expect(isCalm({ ...run, e: 0 })).toBeFalsy();
  });
});

describe('lesson 19, scene 3: no payment for standing', () => {
  it('with both charges and no upright payment the robot falls before 4.5 seconds', () => {
    expect(fell(pick(0, 1, 1))).toBe(true);
  });

  it('each of the four unpaid settings gets a sentence that is true of its run', () => {
    const says = [];
    for (const e of [0, 1]) for (const s of [0, 1]) {
      const r = pick(0, e, s), means = WORDS.threeMeans(r);
      says.push([e, s, fell(r), means.includes('Lying down was the cheapest way to score') ? 'lying down' : means.includes('is chance') ? 'chance' : 'neither']);
    }
    expect(says).toEqual([[0, 0, false, 'chance'], [0, 1, true, 'lying down'], [1, 0, true, 'lying down'], [1, 1, true, 'lying down']]);
  });
});

describe('lesson 19, scene 4: every setting you tried', () => {
  it('the winning row is the calmest run that stays up, fewest changes first and then least torque', () => {
    const shaking = { up: 1, e: 0, s: 0, sec: 5, avg: 7, rev: 131 };
    const fallen = { up: 0, e: 1, s: 1, sec: .3, avg: 7, rev: 0 };
    const gentle = { up: 1, e: 1, s: 0, sec: 5, avg: .2, rev: 0 };
    const steady = { up: 1, e: 1, s: 1, sec: 5, avg: .3, rev: 0 };
    expect(best([shaking, fallen, steady, gentle])).toBe(gentle);
    expect(best([fallen])).toBeUndefined();
  });

  it('a table row names the setting and prints the recorded numbers', () => {
    expect(WORDS.row(pick(1, 1, 0))).toEqual(['Upright, energy', runs[6].sec.toFixed(1), runs[6].avg.toFixed(2), runs[6].rev]);
    expect(WORDS.row(pick(0, 1, 1))[0]).toBe('No upright payment, energy, smooth motion');
  });
});
