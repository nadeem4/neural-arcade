import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import runs from '../concepts/teacher-student/runs.js';
import { recordRuns } from '../concepts/teacher-student/record.js';
import { ridge, clampD, named, DELAYS, GATE, KINDS, WORDS } from '../concepts/teacher-student/sim.js';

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

  it('the student that never wiggles leans at least 3 times more after the push than the one at .6', () => {
    expect(student(0).lean).toBeGreaterThanOrEqual(3 * student(.6).lean);
  });

  it('the student that never wiggles only ever names the two middle delays, and the one at .6 names more than 85 percent of the 20 tests', () => {
    const kinds = new Set(student(0).guesses.map(clampD));
    expect([...kinds].sort()).toEqual([1, 2]);
    expect(named(student(.6).guesses)).toBeGreaterThanOrEqual(17);
  });
});

describe('knowing the delay', () => {
  it('a teacher leans less after the push than the one gentlest setting used for every delay, which also stays up in all 20', () => {
    expect(runs.gentle.n).toBe(20);
    expect(runs.teacher.lean).toBeLessThan(runs.gentle.lean);
  });
});

describe('re-recording', () => {
  it('gives the runs.js the page reads', async () => {
    expect(JSON.parse(JSON.stringify(await recordRuns()))).toEqual(JSON.parse(JSON.stringify(runs)));
  }, 60000);
});

describe('the words', () => {
  it('quote the recorded counts and leans', () => {
    const s = student(.6), none = student(0);
    expect(WORDS.twoTale(runs)).toContain(`${runs.blind.n} of 20`);
    expect(WORDS.twoTale(runs)).toContain(`${runs.teacher.n} of 20`);
    expect(WORDS.twoTale(runs)).toContain(`did not stay up in ${20 - runs.blind.n}`);
    expect(WORDS.twoTale(runs)).not.toContain('fell');
    expect(WORDS.fourTale(s, none)).toContain(`${s.lean.toFixed(2)} degrees`);
    expect(WORDS.fiveRows(runs, s).map(r => r.slice(1))).toEqual([
      [`${runs.blind.n} of 20`, `${runs.blind.lean.toFixed(2)} degrees`],
      [`${runs.gentle.n} of 20`, `${runs.gentle.lean.toFixed(2)} degrees`],
      [`${none.yard} of 20`, `${none.lean.toFixed(2)} degrees`],
      [`${s.yard} of 20`, `${s.lean.toFixed(2)} degrees`],
      [`${runs.teacher.n} of 20`, `${runs.teacher.lean.toFixed(2)} degrees`],
    ]);
  });

  it('the write-up quotes the recorded numbers', () => {
    const w = readFileSync(new URL('../concepts/teacher-student/writeup.html', import.meta.url), 'utf8');
    const pc = a => `${Math.round(a * 100)} percent`;
    for (const t of [`${runs.blind.n} of 20`, `${runs.teacher.n} of 20`, pc(student(0).acc), pc(student(.6).acc), `${runs.gentle.lean.toFixed(2)} degrees`, `${runs.teacher.lean.toFixed(2)} degrees`, `${student(0).lean.toFixed(2)} degrees`, `${student(.6).lean.toFixed(2)} degrees`]) expect(w).toContain(t);
  });

  it('internals.md quotes the recorded lean settings', () => {
    const d = readFileSync(new URL('../docs/internals.md', import.meta.url), 'utf8');
    expect(d).toContain(runs.teachers.map(p => p[0]).join(', '));
  });
});
