import { describe, it, expect } from 'vitest';
import { fk, ik, frame, unframe, L1, L2, REACH } from '../worlds/outpost/arm.js';

const off = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

describe('the arm maths', () => {
  it('ik returns two answers whose hand lands within a millimetre of the point, at five points inside the reach', () => {
    for (const p of [{ x: .4, y: .2 }, { x: .1, y: .3 }, { x: -.2, y: .35 }, { x: .5, y: -.1 }, { x: 0, y: .5 }]) {
      const r = ik(p);
      for (const q of [r.up, r.down]) expect(off(fk(q.a, q.b), p), JSON.stringify(p)).toBeLessThan(.001);
    }
  });

  it('a point farther than the reach has no answer, and one exactly at the reach has one', () => {
    expect([L1, L2]).toEqual([.3, .25]);
    expect(REACH).toBeCloseTo(.55, 12);
    expect(ik({ x: REACH + .001, y: 0 })).toBeNull();
    expect(ik({ x: 0, y: .6 })).toBeNull();
    expect(ik({ x: REACH, y: 0 })).not.toBeNull();
    expect(ik({ x: .02, y: 0 })).toBeNull();
  });

  it('the two answers differ inside the reach and meet at its edge', () => {
    const r = ik({ x: .4, y: .2 });
    expect(r.up.b).toBeLessThan(0);
    expect(r.down.b).toBeGreaterThan(0);
    const edge = ik({ x: REACH, y: 0 });
    expect(edge.up.b).toBeCloseTo(edge.down.b, 6);
  });

  it('frame puts the shoulder and the reach inside the area, and unframe reads back a point that was drawn', () => {
    const area = { x: 0, y: 40, w: 380, h: 300 }, f = frame(area);
    expect([f.k, f.ox, f.oy]).toEqual([300, 92.5, 235]);
    for (const p of [{ x: 0, y: 0 }, { x: .4, y: .2 }, { x: -.1, y: .5 }]) {
      const back = unframe(f, { x: f.ox + p.x * f.k, y: f.oy - p.y * f.k });
      expect([back.x, back.y]).toEqual([expect.closeTo(p.x, 9), expect.closeTo(p.y, 9)]);
    }
    expect(frame({ x: 0, y: 0, w: 20, h: 20 }).k).toBe(40);
  });
});
