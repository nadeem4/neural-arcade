import { describe, it, expect } from 'vitest';
import { drive, midMiss, passed, step, fresh, WORDS, MIN_AIM, MAX_AIM, AIM_STEP, NEAR, FAR } from '../concepts/path-following/sim.js';

const steps = [];
for (let i = Math.round(MIN_AIM / AIM_STEP); i <= Math.round(MAX_AIM / AIM_STEP); i++) steps.push(i / 10);
const from = f => steps.filter(f).map(L => drive(L));

describe('lesson 10, the follower', () => {
  it('at every dial step scene 1 accepts, the steering changes direction more than 3 times and the drive fails, so "It wobbled" is true', () => {
    const runs = from(L => L <= NEAR);
    expect(runs.map(q => q.L)).toEqual([.2, .3, .4, .5]);
    for (const q of runs) expect([q.ch > 3, passed(q)]).toEqual([true, false]);
  });

  it('at every dial step scene 2 accepts, the steering changes at most 3 times and the robot strays over 30 centimetres, so "It cut the corners" is true', () => {
    const runs = from(L => L >= FAR);
    expect(runs.map(q => q.L)).toEqual([2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3]);
    for (const q of runs) expect([q.ch <= 3, q.cm > 30]).toEqual([true, true]);
  });

  it('the farthest stray grows as the aim goes from 1.5 to 3 metres', () => {
    const cms = [1.5, 2, 2.5, 3].map(L => drive(L).cm);
    expect(cms).toEqual([...cms].sort((a, b) => a - b));
    expect(new Set(cms).size).toBe(4);
  });

  it('every dial step ends within 40 simulated seconds', () => {
    let t = 0;
    for (const L of steps) { let r = fresh(L); while (r.on) r = step(r); t = Math.max(t, r.t); }
    expect(t).toBeLessThan(40);
  });

  it('the sentences state the numbers the drive returned', () => {
    const q = drive(.3);
    expect(WORDS.closeTale(q)).toBe(`Aiming 0.3 metres ahead, the steering changed direction ${q.ch} times and the robot strayed up to ${q.cm} centimetres from the path. It wobbled.`);
    expect(WORDS.midRow(drive(1.5))).toEqual(['1.5 m', `25 cm`, 1, 'yes']);
  });

  it('scene 3 names why a failed drive failed: a wobble below 1.3 metres, a cut corner above 1.7', () => {
    const miss = [];
    for (let i = 6; i <= 12; i++) miss.push([i / 10, 'It wobbled.']);
    for (let i = 18; i <= 21; i++) miss.push([i / 10, 'It cut the corners.']);
    expect(miss).toHaveLength(11);
    for (const [L, words] of miss) expect([L, midMiss(drive(L))]).toEqual([L, words]);
  });
});
