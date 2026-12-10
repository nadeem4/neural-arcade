import { describe, it, expect } from 'vitest';
import { START, round1, trainSpread, roll, act, demoTick, WORDS } from '../concepts/continuous-actions/sim.js';
import { makeLab, FELL } from '../worlds/outpost/index.js';

const rounds = n => { const out = []; for (let i = 0; i < n; i++) out.push(round1(out.at(-1) ?? START, i)); return out; };

describe('lesson 18, one number', () => {
  it('three rounds take the spread from 2 to under 0.2, and two do not', () => {
    const r = rounds(3);
    expect(rounds(2).at(-1).sd).toBeGreaterThan(.2);
    expect(r[2].sd).toBeLessThan(.2);
  });

  it('the first round has 1 of 20 forces within 0.4 of perfect and the third has at least 12, and the sentence quotes both', () => {
    const r = rounds(3), within = round => round.pts.filter(([, score]) => score > -.4).length;
    expect(within(r[0])).toBe(1);
    expect(within(r[2])).toBeGreaterThanOrEqual(12);
    const tale = WORDS.oneTale(r);
    expect(tale).toContain(`The first round had ${within(r[0])} of 20 forces within 0.4 of perfect. The last had ${within(r[2])}.`);
    expect(tale).toContain(`the preferred force is ${r[2].mu.toFixed(2)} newton metres and the spread has narrowed from 2.00 to ${r[2].sd.toFixed(2)}`);
  });
});

describe('lesson 18, every lean and speed', () => {
  it('a policy of four zero weights falls before 5 seconds, below the trained one', () => {
    for (let i = 1; i <= 8; i++) expect(roll([0, 0, 0, 0], 9000 + i), `test ${i}`).toBeLessThan(500);
    const run = trainSpread(3);
    expect(run.curve[0][1]).toBeLessThan(run.held);
  });

  it('a starting spread of 0.5 fails the tests and a spread of 3 passes all eight with 5 seconds upright', () => {
    const small = trainSpread(.5), good = trainSpread(3);
    expect(small.ok).toBe(false);
    expect(small.held).toBeLessThan(5);
    expect(good.ok).toBe(true);
    expect(good.held).toBe(5);
  });

  it('the trained policy takes the 40 newton push of the picture and stays up', () => {
    const lab = makeLab(), { w } = trainSpread(3);
    lab.reset(.05);
    let u = 0;
    for (let k = 0; k < 450; k++) { u = demoTick(lab, w, k, u); expect(Math.abs(lab.s.th), `tick ${k}`).toBeLessThan(FELL); }
  });

  it('only starting spreads from 1 to 3 pass, so the dial has a bad end at both sides', () => {
    const passed = [];
    for (let sd = .5; sd <= 20; sd += .5) if (trainSpread(sd).ok) passed.push(sd);
    expect(passed).toEqual([1, 1.5, 2, 2.5, 3]);
  });

  it('the sentence names the run that did not pass and its seconds, after the one that did', () => {
    const small = trainSpread(.5), good = trainSpread(3);
    expect(WORDS.allTale([small, good])).toBe(`With a starting spread of 3 the policy balanced for 5.0 seconds of the 5 on average over 8 tests, and every test took a push and stayed up. The other 1 run did not: spread 0.5 held ${small.held.toFixed(1)} seconds.`);
  });
});

describe('lesson 18, the policy', () => {
  it('a force is the weights times the lean, twice the lean speed, the position and one and a half times the speed, held to 8', () => {
    expect(act([1, 0, 0, 0], { th: .2, w: 0, x: 0, v: 0 })).toBeCloseTo(2);
    expect(act([0, 1, 0, 0], { th: 0, w: .5, x: 0, v: 0 })).toBeCloseTo(1);
    expect(act([0, 0, 1, 0], { th: 0, w: 0, x: 3, v: 0 })).toBeCloseTo(3);
    expect(act([0, 0, 0, 1], { th: 0, w: 0, x: 0, v: 2 })).toBeCloseTo(3);
    expect(act([100, 0, 0, 0], { th: 1, w: 0, x: 0, v: 0 })).toBe(8);
    expect(act([-100, 0, 0, 0], { th: 1, w: 0, x: 0, v: 0 })).toBe(-8);
  });
});
