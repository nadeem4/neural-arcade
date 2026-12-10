import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadMujoco } from '../worlds/outpost/mujoco.js';
import { makeSim, FELL } from '../worlds/outpost/index.js';
import { robotXml } from '../worlds/outpost/robot.js';

let mj;
beforeAll(async () => { mj = await loadMujoco(); });

describe('the robot', () => {
  it('falls past FELL when left alone with a 0.02 radian lean', () => {
    const { s, reset, tick } = makeSim(mj);
    reset(0.02);
    let n = 0;
    while (Math.abs(s.th) <= FELL && n < 1000) { tick(0); n++; }
    expect(Math.abs(s.th)).toBeGreaterThan(FELL);
    expect(n).toBeLessThan(600);
  });

  it('ticks 10 ms of MuJoCo time under gravity 9.81', () => {
    const model = mj.MjModel.from_xml_string(robotXml());
    expect(model.opt.timestep * 5).toBeCloseTo(0.01, 12);
    expect(model.opt.gravity[2]).toBeCloseTo(-9.81, 12);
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
  it('holds no static import of three or the stage shell', () => {
    for (const f of ['index.js', 'robot.js', 'mujoco.js', 'stops.js']) {
      const src = readFileSync(new URL('../worlds/outpost/' + f, import.meta.url), 'utf8');
      expect(src, f).not.toMatch(/^\s*import[^(]*from\s+['"][^'"]*(three|assets\/stage)/m);
    }
  });
});

describe('the robot on a slope', () => {
  const settle = sim => { sim.reset(0); for (let i = 0; i < 300; i++) sim.tick(0); return { ...sim.s }; };

  it('measures x along the floor, and starts the robot standing on it', () => {
    const sim = makeSim(mj, { slope: 3 });
    sim.reset(0, 1);
    expect(sim.s.x).toBeCloseTo(1, 9);
    expect(sim.pose(1).p[2]).toBeCloseTo(0.26 * Math.cos(3 * Math.PI / 180) + Math.sin(3 * Math.PI / 180), 9);
  });

  it('rises toward +x, so a free robot is pulled toward -x', () => {
    const sim = makeSim(mj, { slope: 3 });
    expect(settle(sim).x).toBeLessThan(-0.01);
  });
});

describe('the robot with a load on its torso', () => {
  const fallAt = sim => { sim.reset(0.02); for (let k = 1; k <= 300; k++) { sim.tick(0); if (Math.abs(sim.s.th) > FELL) return k; } return Infinity; };

  it('a heavier torso falls sooner from the same lean', () => {
    expect(fallAt(makeSim(mj, { load: 2 }))).toBeLessThan(fallAt(makeSim(mj)));
  });
});
