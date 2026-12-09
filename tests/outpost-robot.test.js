import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadMujoco } from '../worlds/outpost/mujoco.js';
import { makeSim, robotXml, clamp, DT, FELL, PAD, STOPS } from '../worlds/outpost/index.js';

let mj;
beforeAll(async () => { mj = await loadMujoco(); });

const hold = s => clamp(60 * s.th + 14 * s.w + 6 * s.x + 9 * s.v);

describe('the robot', () => {
  it('falls past FELL when left alone with a 0.02 radian lean', () => {
    const { s, reset, tick } = makeSim(mj);
    reset(0.02);
    let n = 0;
    while (Math.abs(s.th) <= FELL && n < 1000) { tick(0); n++; }
    expect(Math.abs(s.th)).toBeGreaterThan(FELL);
    expect(n).toBeLessThan(600);
  });

  it('is held upright by the controller through two pushes of 40 N', () => {
    const { s, reset, tick, push } = makeSim(mj);
    reset(0);
    let worst = 0;
    for (let i = 0; i < 600; i++) {
      if (i === 100) push(1);
      if (i === 300) push(-1);
      if (i % 2 === 0) var u = hold(s);
      tick(u);
      worst = Math.max(worst, Math.abs(s.th));
    }
    expect(worst).toBeGreaterThan(0.05);
    expect(worst).toBeLessThan(FELL);
    expect(Math.abs(s.th)).toBeLessThan(0.05);
  });

  it('clamps a command to 8 by default', () => {
    expect(clamp(50)).toBe(8);
    expect(clamp(-50)).toBe(-8);
    expect(clamp(3)).toBe(3);
  });

  it('ticks 10 ms of MuJoCo time under gravity 9.81', () => {
    const model = mj.MjModel.from_xml_string(robotXml());
    expect(DT).toBe(0.01);
    expect(model.opt.timestep * 5).toBeCloseTo(0.01, 12);
    expect(model.opt.gravity[2]).toBeCloseTo(-9.81, 12);
    expect(PAD).toBe(3);
  });

  it('moves along one line and never turns', () => {
    const { s, reset, tick, pose } = makeSim(mj);
    reset(0);
    for (let i = 0; i < 50; i++) tick(1);
    expect(Math.abs(s.x)).toBeGreaterThan(0.01);
    expect(Math.abs(pose(1).p[1])).toBeLessThan(1e-6);
  });
});

describe('the outpost world file', () => {
  it('lists nine stations from the drop pad to the lookout', () => {
    expect(STOPS).toHaveLength(9);
    expect(STOPS[0]).toBe('The drop pad');
    expect(STOPS[8]).toBe('The lookout');
  });

  it('holds no static import of three or the stage shell', () => {
    for (const f of ['index.js', 'robot.js', 'mujoco.js', 'stops.js']) {
      const src = readFileSync(new URL('../worlds/outpost/' + f, import.meta.url), 'utf8');
      expect(src, f).not.toMatch(/^\s*import[^(]*from\s+['"][^'"]*(three|assets\/stage)/m);
    }
  });
});
