import { describe, it, expect } from 'vitest';
import runs from '../concepts/camera-to-action/runs.js';
import { recordRuns } from '../concepts/camera-to-action/record.js';
import { G, LEVELS, START, scene, pic, expert, go, runExpert, metres, shelfAt, chart, WORDS } from '../concepts/camera-to-action/sim.js';

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const subsets = LEVELS.reduce((all, n) => all.concat(all.map(s => new Set([...s, n]))), [new Set()]);

describe('lesson 27, the recorded runs', () => {
  it('runs.js matches a fresh recording (re-run node concepts/camera-to-action/record.js if the training changed)', async () => {
    expect(await recordRuns()).toEqual(runs);
  });

  it('each recorded test path starts inside the workshop, moves at most 0.1 a step, and ends at the shelf exactly when it says it reached it', () => {
    for (const r of runs.flat()) {
      r.path[0].forEach(v => { expect(v).toBeGreaterThanOrEqual(.1); expect(v).toBeLessThanOrEqual(.9); });
      r.path.slice(1).forEach((p, i) => expect(dist(p, r.path[i])).toBeLessThanOrEqual(.1 + 1e-2));
      expect(dist(r.path.at(-1), r.shelf) < .08 + 1e-2, `${r.n}`).toBe(r.ok);
    }
  });
});

describe('lesson 27, what the numbers show', () => {
  it('the picture needs more demonstrations than the coordinates: lower at every amount of data it lacks, and it climbs with more', () => {
    const [picture, coords] = runs.map(k => k.map(r => r.pct));
    expect(picture).toEqual([...picture].sort((a, b) => a - b));
    expect(picture.at(-1)).toBeGreaterThanOrEqual(90);
    expect(picture[0]).toBeLessThanOrEqual(10);
    picture.forEach((p, i) => expect(coords[i]).toBeGreaterThanOrEqual(p));
    expect(coords[1]).toBeGreaterThan(picture[1] + 50);
  });

  it('the expert reaches the shelf from the start in a few steps in every workshop', () => {
    for (let s = 1; s <= 40; s++) {
      const g = runExpert(scene(s).shelf);
      expect(g.ok, `${s}`).toBe(true);
      expect(g.path.length - 1).toBeLessThanOrEqual(25);
    }
  });

  it('a workshop is the same for the same seed and different for another', () => {
    expect(scene(3)).toEqual(scene(3));
    expect(scene(3)).not.toEqual(scene(4));
  });
});

describe('lesson 27, the picture and the board', () => {
  it('the picture is two grids whose brightest square is where the hand and the shelf are', () => {
    const w = { hand: [.3, .6], shelf: [.8, .2] }, o = pic(w);
    expect(o).toHaveLength(2 * G * G);
    const peak = c => { let best = 0; for (let k = 1; k < G * G; k++) if (o[c * G * G + k] > o[c * G * G + best]) best = k; return [Math.floor(best / G), best % G]; };
    expect(peak(0)).toEqual([Math.floor(.3 * G), Math.floor(.6 * G)]);
    expect(peak(1)).toEqual([Math.floor(.8 * G), Math.floor(.2 * G)]);
  });

  it('a tap on the board puts the shelf there, held off the workshop edge, and the start sits where the board says', () => {
    expect(shelfAt({ x: 2, y: 3 })).toEqual([.5, .25]);
    expect(shelfAt({ x: 0, y: 0 })).toEqual([.1, .9]);
    expect(metres([.25, .75])).toEqual([1, 1]);
  });

  it('a hand that is told to stay still never arrives and a bad policy is cut off after 25 steps', () => {
    const g = go({ hand: START, shelf: [.9, .1] }, () => [0, 0]);
    expect(g.ok).toBe(false);
    expect(g.path).toHaveLength(26);
    expect(expert({ hand: [.5, .5], shelf: [.5, .1] })).toEqual([0, -1]);
  });
});

describe('lesson 27, the sentences', () => {
  it('quote the recorded success rates', () => {
    const pc = (k, n) => `${runs[k][LEVELS.indexOf(n)].pct}%`;
    expect(WORDS.twoTale(runs)).toContain(`${pc(0, 80)} with 80`);
    expect(WORDS.threeTale(runs)).toContain(`${pc(1, 20)} and the picture gives ${pc(0, 20)}`);
    expect(WORDS.fourTale(runs)).toContain(`${pc(0, 320)} after 320`);
    expect(WORDS.rows(runs)[2]).toEqual([80, pc(0, 80), pc(1, 80)]);
  });

  it('never print undefined or NaN for any choice of demonstrations tried', () => {
    for (const set of subsets) {
      const texts = [WORDS.twoLive(runs, set), WORDS.threeLive(runs, set), JSON.stringify(chart(runs, [0, 1], [set, set]))];
      for (const t of texts) expect(t).not.toMatch(/undefined|NaN/);
    }
  });

  it('draw only the amounts the learner has tried', () => {
    const c = chart(runs, [0, 1], [new Set([20]), new Set()]);
    expect(c.lines).toHaveLength(1);
    expect(c.lines[0].pts).toEqual([[20, runs[0][1].pct]]);
  });
});
