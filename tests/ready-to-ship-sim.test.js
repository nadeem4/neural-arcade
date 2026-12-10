import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadMujoco, makeSim, makeLab } from '../worlds/outpost/index.js';
import { YARD, LAG, episode } from '../concepts/reality-gap/sim.js';
import runs from '../concepts/reality-gap/runs.js';
import { GUARD, OFF, PID, WATCH, guard, batch, easy, goodGuard, hardGate, WORDS } from '../concepts/ready-to-ship/sim.js';

const P = runs.p;
const positions = Array.from({ length: Math.round((GUARD.max - GUARD.min) / GUARD.step) + 1 }, (_, i) => GUARD.min + i * GUARD.step);

describe('the guard', () => {
  it('hands over to the hand-built controller on the first tick the lean passes the limit', () => {
    const lab = makeLab();
    lab.reset(.2);
    expect(guard(lab, P, 5).pick(0)).toBe(PID);
    expect(guard(lab, P, 20).pick(0)).toBe(P);
  });

  it('counts the share of control decisions after the push that the learned controller made', () => {
    const lab = makeLab(), g = guard(lab, P, 5);
    lab.reset(.2);
    g.pick(152);
    lab.reset(0);
    g.pick(154); g.pick(156); g.pick(158);
    expect(g.share()).toBe(.75);
  });
});

describe('the tests', () => {
  it('the robot passes at least 9 of 10 easy tests', () => {
    expect(easy(P)).toBeGreaterThanOrEqual(9);
  });

  it('with no guard it passes at most 90 of 100 mixed tests, and each one it did not pass had a motor 20 ms or more late', async () => {
    const r = await batch('mix', P, OFF);
    expect(r.ok).toBeLessThanOrEqual(90);
    expect(r.late).toBe(100 - r.ok);
  });

  it('a guard at the start of the dial does not pass the guard scene, and one at 3 degrees does', async () => {
    expect(goodGuard(await batch('mix', P, GUARD.start))).toBe(false);
    expect(goodGuard(await batch('mix', P, WATCH[0]))).toBe(true);
  });

  it('on the unseen floors the guard at the watched setting passes at least 90, with the learned controller driving under half the time', async () => {
    const r = await batch('hard', P, WATCH[1]);
    expect(hardGate(r)).toBe(true);
    expect(r.share).toBeLessThan(.5);
  });

  it('every guard setting that passes 90 of the unseen floors leaves the learned controller driving under half the time', async () => {
    let passing = 0;
    for (const at of positions) {
      const r = await batch('hard', P, at);
      if (hardGate(r)) { passing++; expect(r.share).toBeLessThan(.5); }
    }
    expect(passing).toBeGreaterThan(0);
  });

  it('every guard setting that passes all 100 mixed tests and keeps the learned controller driving 80 percent sits below the start of the dial', async () => {
    for (const at of positions) if (goodGuard(await batch('mix', P, at))) expect(at).toBeLessThan(GUARD.start);
  });
});

describe('the yard', () => {
  it('the guard at the watched setting stays up in the yard, and the end of the dial does not', async () => {
    const yard = makeSim(await loadMujoco(), YARD);
    const ride = at => { yard.reset(.03); const e = episode(yard, guard(yard, P, at).pick, { delay: LAG, push: 40 }); while (!e.done) e.step(); return e.ok; };
    expect(ride(WATCH[1])).toBe(true);
    expect(ride(GUARD.max)).toBe(false);
  });

  it('every guard setting that passes the unseen floors stays up in the yard', async () => {
    const yard = makeSim(await loadMujoco(), YARD);
    for (const at of positions) {
      if (!hardGate(await batch('hard', P, at))) continue;
      yard.reset(.03);
      const e = episode(yard, guard(yard, P, at).pick, { delay: LAG, push: 40 });
      while (!e.done) e.step();
      expect(e.ok).toBe(true);
    }
  });
});

describe('the words', () => {
  const mix = { ok: 84, share: .9, late: 16, at: 4 }, guarded = { ok: 100, share: .87, at: 3 }, hard = { ok: 92, share: .29, at: 2 };

  it('quote the counts they are given', () => {
    expect(WORDS.twoTale(10, mix)).toContain('84 of 100');
    expect(WORDS.twoTale(10, mix)).toContain('10 of 10');
    expect(WORDS.twoTale(10, mix)).toContain('16 of them had a motor');
    expect(WORDS.threeTale(guarded)).toContain('3 degrees');
    expect(WORDS.threeTale(guarded)).toContain('87 percent');
    expect(WORDS.fourTale(hard)).toContain('92 of 100');
    expect(WORDS.fourMeans(hard)).toContain('71 percent');
  });

  it('say did not stay up, never fell', () => {
    expect(WORDS.fiveTale(false)).toContain('did not stay up');
    for (const t of [WORDS.twoTale(10, mix), WORDS.threeTale(guarded), WORDS.fourTale(hard), WORDS.fiveTale(true), WORDS.fiveTale(false)]) expect(t).not.toContain('fell');
  });

  it('the last table lists the five results', () => {
    expect(WORDS.fiveRows({ easy: 10, mix, guard: guarded, hard, yard: true })).toEqual([
      ['10 easy tests', '10 of 10'],
      ['100 mixed tests, no guard', '84 of 100'],
      ['100 mixed tests, guard at 3 degrees', '100 of 100'],
      ['100 unseen floors, guard at 2 degrees', '92 of 100'],
      ['One yard run', 'Stayed up'],
    ]);
  });

  it('the write-up quotes the recorded counts', async () => {
    const w = readFileSync(new URL('../concepts/ready-to-ship/writeup.html', import.meta.url), 'utf8');
    const mix = await batch('mix', P, OFF), good = await batch('mix', P, WATCH[0]), hard = await batch('hard', P, WATCH[1]);
    for (const t of [`${mix.ok} of 100`, `${good.ok} of 100`, `${Math.round(good.share * 100)} percent`, `${hard.ok} of 100`, `${Math.round(hard.share * 100)} percent`, `${WATCH[0]} degrees`, `${WATCH[1]} degrees`]) expect(w).toContain(t);
  });
});
