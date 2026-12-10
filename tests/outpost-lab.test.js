import { describe, it, expect } from 'vitest';
import { loadMujoco, makeSim, makeLab, hold, FELL } from '../worlds/outpost/index.js';

const fallTime = sim => { for (let k = 1; k <= 300; k++) { sim.tick(0); if (Math.abs(sim.s.th) > FELL) return k * .01; } return Infinity; };

describe('the lab', () => {
  it('works one 10 ms step out by hand: gravity pull, then lean acceleration, then speed, then lean', () => {
    const lab = makeLab({ dt: .01 });
    lab.reset(.1, 0);
    const { before, after, alpha } = lab.explain(0);
    expect(before).toMatchObject({ th: .1, w: 0 });
    expect(alpha).toBeCloseTo(1.4891, 3);
    expect(after.w).toBeCloseTo(.014891, 5);
    expect(after.th).toBeCloseTo(.10014891, 7);
  });

  it('explain leaves the state equal to one step of its dt', () => {
    const [a, b] = [0, 1].map(() => { const l = makeLab({ dt: .01 }); l.reset(.1, 0); return l; });
    a.explain(0); b.step(0, .01);
    expect(a.s).toEqual(b.s);
  });

  it('a tick is 10 ms whatever the step of the rule', () => {
    const a = makeLab({ dt: .002 }), b = makeLab();
    a.reset(.1, 0); b.reset(.1, 0);
    a.tick(0); for (let i = 0; i < 5; i++) b.step(0, .002);
    expect(a.s.th).toBeCloseTo(b.s.th, 12);
    expect(a.s.w).toBeCloseTo(b.s.w, 12);
  });

  it('falls as the yard does from the same lean, and the controller holds it up', async () => {
    const yard = makeSim(await loadMujoco()), lab = makeLab();
    yard.reset(.05, 0); lab.reset(.05, 0);
    expect(Math.abs(fallTime(lab) - fallTime(yard))).toBeLessThan(.3);
    lab.reset(.05, 0);
    for (let k = 0; k < 500; k++) lab.tick(hold(lab.s));
    expect(Math.abs(lab.s.th)).toBeLessThan(.01);
  });

  it('the controller holds the lab through two 40 N pushes', () => {
    const lab = makeLab();
    lab.reset(0, 0);
    for (let k = 0; k < 600; k++) { if (k === 100) lab.push(1); if (k === 300) lab.push(-1); lab.tick(hold(lab.s)); }
    expect(Math.abs(lab.s.th)).toBeLessThan(.05);
  });
});

describe('the lab with a load and a delay', () => {
  const holdTorque = lab => {
    let lo = -8, hi = 8;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      lab.reset(.05, 0);
      if (lab.explain(mid).alpha > 0) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  };

  it('needs more torque to hold the same lean with a load on the torso', () => {
    expect(Math.abs(holdTorque(makeLab({ load: 2 })))).toBeGreaterThan(Math.abs(holdTorque(makeLab())));
  });

  it('a delay of 3 ticks lets the first command act at tick 3, not before', () => {
    const late = makeLab({ delay: 3 }), now = makeLab();
    late.reset(0, 0); now.reset(0, 0);
    for (let k = 1; k <= 4; k++) {
      late.tick(5); now.tick(0);
      if (k <= 3) expect(late.s.v).toBeCloseTo(now.s.v, 12);
    }
    expect(Math.abs(late.s.v - now.s.v)).toBeGreaterThan(1e-4);
  });

  it('with no delay the first command acts at once', () => {
    const a = makeLab(), b = makeLab();
    a.reset(0, 0); b.reset(0, 0);
    a.tick(5); b.tick(0);
    expect(Math.abs(a.s.v - b.s.v)).toBeGreaterThan(1e-4);
  });
});
