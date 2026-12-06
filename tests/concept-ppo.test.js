import { describe, it, expect, vi, afterEach } from 'vitest';

vi.hoisted(() => vi.stubGlobal('matchMedia', () => ({ matches: false })));
afterEach(() => vi.unstubAllGlobals());

import runs from '../concepts/ppo/runs.js';
import { recordRuns } from '../concepts/ppo/record.js';
import { mulberry32 } from '../engine/rng.js';
import { BAND as B, blocked, learnOnce, makeLearner, use, startWorth, risers, RATES, STEP } from '../concepts/ppo/sim.js';
import { makeOdds, oddsAt, walk, worth } from '../concepts/policy-gradient/sim.js';
import { START } from '../concepts/state/sim.js';

const UP = 0;
const upAt = L => L.log[L.uses][UP];
const twoBands = () => {
  const free = makeLearner(), held = makeLearner();
  for (let i = 0; i < 4; i++) { use(free, 0); use(held, B); }
  return { free, held };
};

describe('lesson 22: ppo in the chamber', () => {
  it('runs.js matches a fresh recording (re-run node concepts/ppo/record.js if the learner changed)', () => {
    expect(recordRuns()).toEqual(runs);
  }, 60000);

  it('the band blocks a step above 1.2 pushing up or below 0.8 pushing down, and a blocked step changes no arrow', () => {
    expect([blocked({ better: 1 }, 1.21, B), blocked({ better: 1 }, 1.19, B), blocked({ better: 1 }, 0.5, B)]).toEqual([true, false, false]);
    expect([blocked({ better: -1 }, 0.79, B), blocked({ better: -1 }, 0.81, B), blocked({ better: -1 }, 2, B)]).toEqual([true, false, false]);
    expect(blocked({ better: 1 }, 5, 0)).toBe(false);
    for (const x of [{ s: START, a: UP, better: 1, was: 0.1 }, { s: START, a: UP, better: -1, was: 0.5 }]) {
      const inside = makeOdds(), free = makeOdds();
      learnOnce(inside, [x], 1, B);
      learnOnce(free, [x], 1, 0);
      expect(inside).toEqual(makeOdds());
      expect(free).not.toEqual(makeOdds());
    }
  });

  it('startWorth is the average worth of walks with the same arrows', () => {
    const theta = makeOdds(), rand = mulberry32(3);
    theta.forEach(row => { row[3] = 3; });
    const walks = Array.from({ length: 20000 }, () => worth(walk(theta, rand)));
    expect(startWorth(theta)).toBeCloseTo(walks.reduce((a, b) => a + b) / walks.length, 1);
  });

  it('on the lesson seed Up on the start tile is above the band after one use, and ends lower with the band than without it', () => {
    const { free, held } = twoBands();
    expect(free.log[1][UP] / 0.25).toBeGreaterThan(1 + B);
    expect(held.log[1]).toEqual(free.log[1]);
    expect(upAt(held)).toBeLessThan(held.log[1][UP]);
    expect(upAt(held)).toBeLessThan(upAt(free));
    expect(upAt(free)).toBeGreaterThan(0.8);
    expect(startWorth(free.theta)).toBeGreaterThan(startWorth(held.theta));
  });

  it('on seed 2 the start tile steps that chose Down and Right did better than expected and Left never moved', () => {
    expect(risers(makeLearner())).toEqual(['Down', 'Right']);
  });

  it('on the second use the band stops a step that chose Up on the start tile and did better than expected', () => {
    const L = makeLearner(); use(L, B);
    const ratio = x => oddsAt(L.theta, x.s)[x.a] / x.was;
    expect(L.steps.some(x => x.s === START && x.a === UP && x.better > 0 && blocked(x, ratio(x), B))).toBe(true);
  });

  it('the recorded runs say what scene 4 prints: the band costs gold at the two smaller steps, leaves fewer explorers stuck at the two larger and narrows the spread', () => {
    for (const i of [0, 1]) expect(runs[i][1].gold).toBeLessThan(runs[i][0].gold);
    for (const i of [2, 3]) expect(runs[i][1].stuck).toBeLessThan(runs[i][0].stuck);
    const spread = k => Math.max(...runs.map(r => r[k].gold)) - Math.min(...runs.map(r => r[k].gold));
    expect(spread(1)).toBeLessThan(spread(0));
    const at = runs[RATES.indexOf(STEP)];
    expect(at[1].gold).toBeGreaterThan(at[0].gold);
  });
});
