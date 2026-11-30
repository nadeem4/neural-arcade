import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { ROOM, SWEEPS, moved, FIRST_POSITIVE, CONVERGED, ARROWS_FINAL, bestWalk, CARDS } from '../concepts/value-iteration/sim.js';

const start = n => SWEEPS[n][ROOM.start];

describe('sweeping the slippery room', () => {
  it('tile 24 is 7.90 after sweep 1 and tile 18 is 5.57 after sweep 2', () => {
    expect(SWEEPS[1][23]).toBeCloseTo(7.9, 2);
    expect(SWEEPS[2][17]).toBeCloseTo(5.57, 2);
  });
  it('the start tile turns positive after sweep 7: -0.14 at sweep 6, 1.31 at sweep 7', () => {
    expect(FIRST_POSITIVE).toBe(7);
    expect(start(6)).toBeCloseTo(-0.14, 2);
    expect(start(7)).toBeCloseTo(1.31, 2);
  });
  it('each sweep corrects less: 0.95 in sweep 10, 0.07 in sweep 15, under 0.001 from sweep 23', () => {
    expect(moved(10)).toBeCloseTo(0.95, 2);
    expect(moved(15)).toBeCloseTo(0.07, 2);
    expect(moved(22)).toBeGreaterThanOrEqual(0.001);
    expect(CONVERGED).toBe(23);
    expect(start(CONVERGED)).toBeCloseTo(3.42, 2);
  });
  it('the best arrows stop changing after sweep 9', () => {
    expect(ARROWS_FINAL).toBe(9);
  });
});

describe('the best way read from the numbers', () => {
  it('reaches the treasure', () => {
    expect(bestWalk().outcome).toBe('big');
  });
});

describe('the five step cards', () => {
  it('show the sums of the sweeps', () => {
    expect(CARDS).toHaveLength(5);
    expect(CARDS[0].body()).toContain(mathHtml('0.8 x 9.9 - 0.2 x 0.1 = 7.90'));
    expect(CARDS[1].body()).toContain('5.57');
    expect(CARDS[2].body()).toContain(mathHtml('-0.14'));
    expect(CARDS[2].body()).toContain('1.31');
    expect(CARDS[3].body()).toContain('0.95');
    expect(CARDS[3].body()).toContain('0.07');
  });
});
