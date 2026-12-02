import { describe, it, expect } from 'vitest';
import { mathHtml } from '../assets/tracks/math.js';
import { ROOM, SWEEPS, moved, FIRST_POSITIVE, CONVERGED, ARROWS_FINAL, CARDS } from '../concepts/value-iteration/sim.js';
const full = c => c.body() + (c.sums?.() ?? '');

const start = n => SWEEPS[n][ROOM.start];

describe('sweeping the slippery room', () => {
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

describe('the five step cards', () => {
  it('show the sums of the sweeps', () => {
    expect(CARDS).toHaveLength(5);
    expect(full(CARDS[2])).toContain(mathHtml('-0.14'));
    expect(full(CARDS[2])).toContain('1.31');
    expect(full(CARDS[3])).toContain('0.95');
    expect(full(CARDS[3])).toContain('0.07');
    expect(full(CARDS[3])).toContain('on 3 tiles');
  });
});
