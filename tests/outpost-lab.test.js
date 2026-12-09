import { describe, it, expect } from 'vitest';
import { loadMujoco, makeSim, makeLab, hold, FELL } from '../worlds/outpost/index.js';

const fallTime = sim => { for (let k = 1; k <= 300; k++) { sim.tick(0); if (Math.abs(sim.s.th) > FELL) return k * .01; } return Infinity; };

describe('the lab', () => {
  it('works one 10 ms step out by hand: gravity pull, then lean acceleration, then speed, then lean', () => {
    const lab = makeLab({ dt: .01 });
    lab.reset(.1, 0);
    const { before, after, alpha } = lab.explain(0);
    expect(before).toMatchObject({ th: .1, w: 0 });
    expect(alpha).toBeCloseTo(1.7037, 3);
    expect(after.w).toBeCloseTo(.017037, 5);
    expect(after.th).toBeCloseTo(.10017037, 7);
  });

  it('a tick is 10 ms whatever the step of the rule', () => {
    const [a, b] = [.002, .01].map(dt => { const l = makeLab({ dt }); l.reset(.03, 0); for (let i = 0; i < 50; i++) l.tick(0); return l.s.th; });
    expect(Math.abs(a - b)).toBeLessThan(.002);
  });

  it('falls as the yard does from the same lean, and the controller holds it up', async () => {
    const yard = makeSim(await loadMujoco()), lab = makeLab();
    yard.reset(.05, 0); lab.reset(.05, 0);
    expect(Math.abs(fallTime(lab) - fallTime(yard))).toBeLessThan(.3);
    lab.reset(.05, 0);
    for (let k = 0; k < 500; k++) lab.tick(hold(lab.s));
    expect(Math.abs(lab.s.th)).toBeLessThan(.01);
  });
});
