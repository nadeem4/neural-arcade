import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim } from '../worlds/outpost/index.js';
import runs from '../concepts/teacher-student/runs.js';
import { recordRuns } from '../concepts/teacher-student/record.js';
import { YARD, trial } from '../concepts/reality-gap/sim.js';
import { ridge, yardTests, studentPick, DEMO, DELAYS, GATE, KINDS, WORDS } from '../concepts/teacher-student/sim.js';

let yard;
beforeAll(async () => { yard = makeSim(await loadMujoco(), YARD); });
const student = w => runs.students.find(s => s.wiggle === w);

describe('ridge', () => {
  it('finds the line through three points that lie on one', () => {
    const [m, c] = ridge([[0], [1], [2]], [1, 3, 5], 1e-9);
    expect(m).toBeCloseTo(2, 3);
    expect(c).toBeCloseTo(1, 3);
  });
});

describe('the teachers', () => {
  it('the later the motor, the gentler the lean setting', () => {
    const lean = runs.teachers.map(p => p[0]);
    expect(lean).toHaveLength(KINDS);
    for (let i = 1; i < KINDS; i++) expect(lean[i]).toBeLessThan(lean[i - 1]);
  });

  it('a teacher told the delay stays up in at least 17 of the 20 yard tests, and a robot not told in at least 5 fewer', () => {
    expect(runs.teacher.n).toBeGreaterThanOrEqual(17);
    expect(runs.blind.n).toBeLessThanOrEqual(runs.teacher.n - 5);
  });

  it('the recorded counts are what the yard gives now', () => {
    expect(yardTests(yard, () => runs.teachers[0]).n).toBe(runs.blind.n);
    expect(yardTests(yard, d => runs.teachers[d]).n).toBe(runs.teacher.n);
  });

  it('the 20 hidden delays include every kind', () => {
    expect(DELAYS).toHaveLength(20);
    for (let d = 0; d < KINDS; d++) expect(DELAYS).toContain(d);
  });
});

describe('the student', () => {
  it('a student that wiggles passes the gate and one that never wiggles does not', () => {
    expect(student(.6).acc).toBeGreaterThanOrEqual(GATE);
    expect(student(0).acc).toBeLessThan(GATE);
  });

  it('the student at a wiggle of .6 stays up at least 5 more often than the robot not told, and within 3 of the teacher', () => {
    expect(student(.6).yard).toBeGreaterThanOrEqual(runs.blind.n + 5);
    expect(student(.6).yard).toBeGreaterThanOrEqual(runs.teacher.n - 3);
  });

  it('in the watched test the last guess is within 1 tick of the true delay', () => {
    const last = student(.6).demo.at(-1)[1];
    expect(Math.abs(last - DEMO.delay)).toBeLessThanOrEqual(1);
  });

  it('the recorded watched guesses are what the yard gives now', () => {
    const s = student(.6), heard = [];
    trial(yard, studentPick(s.w, runs.teachers, heard), { ...DEMO, wiggle: .6 });
    expect(heard.map(([k, e]) => [k, +e.toFixed(2)])).toEqual(s.demo);
  });
});

describe('re-recording', () => {
  it('gives the runs.js the page reads', async () => {
    expect(JSON.parse(JSON.stringify(await recordRuns()))).toEqual(JSON.parse(JSON.stringify(runs)));
  }, 60000);
});

describe('the words', () => {
  it('quote the recorded counts', () => {
    expect(WORDS.twoTale(runs)).toContain(`${runs.blind.n} of 20`);
    expect(WORDS.twoTale(runs)).toContain(`${runs.teacher.n} of 20`);
    const s = student(.6);
    expect(WORDS.fourTale(s)).toContain(`${s.yard} of 20`);
    expect(WORDS.fiveRows(runs, s).map(r => r[1])).toEqual([`${runs.blind.n} of 20`, `${s.yard} of 20`, `${runs.teacher.n} of 20`, `${student(0).yard} of 20`]);
    expect(WORDS.fiveTale(runs, s)).toContain(`${Math.round(student(0).acc * 100)} percent`);
  });
});
