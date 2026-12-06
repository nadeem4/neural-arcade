import { describe, it, expect, vi, afterEach } from 'vitest';

vi.hoisted(() => vi.stubGlobal('matchMedia', () => ({ matches: false })));
afterEach(() => vi.unstubAllGlobals());

import runs from '../concepts/model-based/runs.js';
import { recordRuns } from '../concepts/model-based/record.js';
import { mulberry32 } from '../engine/rng.js';
import { ALPHA } from '../games/maze/sampling.js';
import { GAMMA } from '../games/maze/lesson-room.js';
import { ROOM, X } from '../concepts/mdp/sim.js';
import { SEEDS, makeLearner, record, walk, practise, argmax, imagine, tries, numbered, oneTale, makeExplorer, goWalk, found, practiceLive } from '../concepts/model-based/sim.js';

const lines = L => Object.values(L.M);
const counts = L => lines(L).reduce((t, m) => t + m.n, 0);
const firstFind = () => { const x = makeExplorer(); while (!found(x)) goWalk(x); return x; };

describe('lesson 23: the rulebook', () => {
  it('a real step adds one to exactly one count and writes the gold of that landing on the same line', () => {
    const L = makeLearner(), e = { s2: 7, r: -0.1, done: false, outcome: null };
    record(L, 3, 1, e);
    record(L, 3, 1, e);
    record(L, 3, 1, { s2: 4, r: -0.1, done: false, outcome: null });
    expect(L.M[3 * 4 + 1]).toMatchObject({ n: 3, to: { 7: 2, 4: 1 }, out: { 7: { r: -0.1 }, 4: { r: -0.1 } } });
    expect(Object.keys(L.M)).toEqual([String(3 * 4 + 1)]);
  });

  it('a walk writes one line entry per real step, with the gold the step got', () => {
    const L = makeLearner(), w = walk(L, mulberry32(5));
    expect(counts(L)).toBe(w.steps.length);
    for (const c of w.steps) expect(L.M[c.s * 4 + c.a].out[c.s2].r).toBe(c.r);
  });

  it('a practice step changes a number and no count, and takes its landing and gold from the rulebook, not the floor', () => {
    const L = makeLearner();
    L.M[0] = { n: 1, to: { 5: 1 }, out: { 5: { s2: 5, r: 7, done: false, outcome: null } } };
    L.keys.push(0);
    L.Q[5][2] = 2;
    const before = structuredClone(L.M);
    practise(L, mulberry32(1));
    expect(L.M).toEqual(before);
    expect(L.Q[0][0]).toBeCloseTo(ALPHA * (7 + GAMMA * 2));
  });

  it('an imagined landing is drawn in proportion to the counts on its line', () => {
    const L = makeLearner(), rnd = mulberry32(3);
    for (const s2 of [7, 7, 7, 4]) record(L, 3, 1, { s2, r: -0.1, done: false, outcome: null });
    let sevens = 0;
    for (let i = 0; i < 4000; i++) if (imagine(L, 3, 1, rnd).s2 === 7) sevens++;
    expect(Math.abs(sevens / 4000 - 0.75)).toBeLessThan(0.03);
  });

  it('a tied best move is chosen at random, so no direction is favoured, and a clear best is always chosen', () => {
    const rnd = mulberry32(9), hits = [0, 0, 0, 0];
    for (let i = 0; i < 4000; i++) hits[argmax([0, 0, 0, 0], rnd)]++;
    for (const h of hits) expect(Math.abs(h - 1000)).toBeLessThan(120);
    expect([1, 2]).toContain(argmax([0, 1, 1, 0], rnd));
    expect(argmax([0, 0, 3, 0], rnd)).toBe(2);
  });

  it('on the lesson seed the first three walks end as scene 1 says and the first walk that finds the chest comes after walk 3', () => {
    const L = makeLearner(), rnd = mulberry32(SEEDS.walks), walks = Array.from({ length: 3 }, () => walk(L, rnd));
    expect(walks.map(w => w.out)).toEqual(['pit', 'pit', 'cap']);
    expect(oneTale(L, walks)).toContain(`${2} of the three walks ended in a pit`);
    const x = firstFind();
    expect(x.walks.length).toBe(5);
    expect(practiceLive(x, 0)).toContain('Walk 5 reached the chest.');
  });

  it('the first try of Right from tile 26 lands on tile 27 and 100 tries give counts within 3 of 80, 10 and 10', () => {
    const t = tries();
    expect(t[0].s2).toBe(X + 1);
    const n = s2 => t.filter(c => c.s2 === s2).length;
    expect(Math.abs(n(X + 1) - 80)).toBeLessThanOrEqual(3);
    expect(Math.abs(n(X - 6) - 10)).toBeLessThanOrEqual(3);
    expect(Math.abs(n(X + 6) - 10)).toBeLessThanOrEqual(3);
    expect(ROOM.cells[X + 6]).toBe('P');
  });

  it('500 practice steps with no real step raise the count of tiles with a number above zero', () => {
    const L = makeLearner(), rnd = mulberry32(SEEDS.walks);
    for (let i = 0; i < firstFind().walks.length; i++) walk(L, rnd);
    const before = numbered(L), c = counts(L);
    for (let i = 0; i < 500; i++) practise(L, rnd);
    expect(numbered(L)).toBeGreaterThan(before);
    expect(counts(L)).toBe(c);
  });

  it('runs.js matches a fresh recording (re-run node concepts/model-based/record.js if the learner changed)', () => {
    expect(recordRuns()).toEqual(runs);
  }, 60000);

  it('in the recorded race practice earns more gold over the first 100 walks and the two end within 1 gold a walk', () => {
    const first100 = a => a.slice(0, 100 / runs.group).reduce((t, v) => t + v, 0);
    expect(runs.walks).toBeGreaterThanOrEqual(100);
    expect(first100(runs.ten)).toBeGreaterThan(first100(runs.none));
    expect(Math.abs(runs.ten.at(-1) - runs.none.at(-1))).toBeLessThan(1);
  });
});
