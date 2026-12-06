import { describe, it, expect, vi, afterEach } from 'vitest';

vi.hoisted(() => vi.stubGlobal('matchMedia', () => ({ matches: false })));
afterEach(() => vi.unstubAllGlobals());

import runs from '../concepts/search/runs.js';
import { recordRuns } from '../concepts/search/record.js';
import { mulberry32 } from '../engine/rng.js';
import { makeLearner, record } from '../concepts/model-based/sim.js';
import { GAMMA } from '../games/maze/lesson-room.js';
import { AT, LONG, SHORT, GHOSTS, trainedLearner, look, lookAt, top, choose, oneTale, shortTale, readTale, rowsTable } from '../concepts/search/sim.js';

const snapshot = L => JSON.stringify([L.Q, L.M, L.keys]);
const e = (s2, r = -0.1, done = false, outcome = null) => ({ s2, r, done, outcome });

describe('lesson 24: ghosts on the rulebook', () => {
  it('a ghost walks only on lines the rulebook has, stops where it has none, and changes no number and no count', () => {
    const L = makeLearner();
    record(L, AT, 3, e(AT + 1));
    const before = snapshot(L), rows = look(L, AT, 5, 0, mulberry32(1));
    expect(snapshot(L)).toBe(before);
    expect(rows[3].ends).toEqual({ [AT + 1]: GHOSTS });
    expect(rows[3].avg).toBeCloseTo(-0.1);
  });

  it('a first move with no line is never chosen while another move has one', () => {
    const L = makeLearner();
    record(L, AT, 2, e(AT - 1));
    const rows = look(L, AT, 3, 0, mulberry32(1));
    expect(rows.map(r => r.blank)).toEqual([true, true, false, true]);
    for (let i = 0; i < 20; i++) expect(choose(rows, mulberry32(i))).toBe(2);
  });

  it('first moves whose averages are exactly equal are chosen at random', () => {
    const rows = [0, 1, 2, 3].map(a => ({ a, avg: a < 2 ? 1 : 0, blank: false }));
    const hits = [0, 0];
    const rnd = mulberry32(4);
    for (let i = 0; i < 1000; i++) hits[choose(rows, rnd)]++;
    for (const h of hits) expect(Math.abs(h - 500)).toBeLessThan(70);
  });

  it('with the number read, a ghost that has not ended adds 0.9 to the power of its steps times the number of its last tile', () => {
    const L = makeLearner();
    record(L, AT, 3, e(AT + 1));
    L.Q[AT + 1][0] = 4;
    const [a, b] = [0, 1].map(leaf => look(L, AT, 1, leaf, mulberry32(1))[3].avg);
    expect(b - a).toBeCloseTo(GAMMA * 4);
  });

  it('the result table marks one move gold only when no other move is within 0.05 of it', () => {
    const rows = avgs => avgs.map((avg, a) => ({ a, avg, blank: false }));
    expect(top(rows([1, 0.5, 0, 0]))).toHaveLength(1);
    expect(top(rows([1, 0.97, 0, 0])).map(r => r.a)).toEqual([0, 1]);
  });

  describe('on the lesson seed and tile', () => {
    const L = trainedLearner(), long = lookAt(L, LONG, 0), short = lookAt(L, SHORT, 0), read = lookAt(L, SHORT, 1);

    it('the long look alone picks the move scene 1 names, and every count the scene prints equals the look rows', () => {
      const best = top(long)[0];
      expect(top(long).map(r => r.a)).toEqual([3]);
      expect(oneTale(long)).toContain(`Right did best: its ghosts earned ${best.avg.toFixed(1)} gold`);
      expect(oneTale(long)).toContain(`${best.chest} of the ${GHOSTS} reached the chest`);
    });

    it('the 2-step look alone ties at least two first moves within 0.05 gold and reaches no chest', () => {
      expect(short.every(r => r.chest === 0)).toBe(true);
      expect(short[1].pit).toBeGreaterThan(0);
      expect(shortTale(short)).toContain('Up, Left and Right tie at');
    });

    it('the 2-step look that reads the number picks the same move as the 12-step look', () => {
      expect(top(read).map(r => r.a)).toEqual(top(long).map(r => r.a));
      expect(readTale(SHORT, 1, read)).toContain('Right is the best first move');
    });

    it('the result table counts match the look rows, and the highlighted row is the move named', () => {
      const best = top(long)[0];
      const html = rowsTable(long);
      expect(html).toContain(`${best.chest} of ${GHOSTS}`);
      expect(html.match(/class="st-win"/g)).toHaveLength(1);
      expect(html).toMatch(/class="st-win"><th scope="row">Right/);
      expect(rowsTable(short)).not.toContain('st-win');
    });
  });

  it('runs.js matches a fresh recording (re-run node concepts/search/record.js if the sim changed)', () => {
    expect(recordRuns()).toEqual(runs);
  }, 60000);

  it('in the recorded test the short look that reads the number far beats the stored arrows and the same look alone, matches the long look alone, and a longer look alone helps', () => {
    const w = runs.ways;
    for (const k of ['arrows', 'alone2']) expect(w.read2.chest, k).toBeGreaterThan(w[k].chest + 10);
    expect(w.read2.chest).toBeGreaterThanOrEqual(w.alone16.chest - 3);
    expect(w.alone16.chest).toBeGreaterThan(w.alone2.chest);
  });

  it('once the numbers are well learned the look adds almost nothing', () => {
    expect(Math.abs(runs.settled.read2 - runs.settled.arrows)).toBeLessThan(0.5);
  });
});
