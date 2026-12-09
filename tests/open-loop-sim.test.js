import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim } from '../worlds/outpost/index.js';
import { drive, replay, told, WORDS } from '../concepts/open-loop/sim.js';

const FLAG = 2;
let clean, dusty, rec, cleanRun, dustRun, ctlRun;

beforeAll(async () => {
  const mj = await loadMujoco();
  clean = makeSim(mj); dusty = makeSim(mj, { drag: .015 });
  rec = drive(clean);
  cleanRun = replay(clean, rec.script);
  dustRun = replay(dusty, rec.script);
  ctlRun = drive(dusty).result;
});

describe('lesson 2, open loop', () => {
  it('records 450 commands from a drive that stops within 5 cm of the flag', () => {
    expect(rec.script).toHaveLength(450);
    expect(rec.result.fell).toBeUndefined();
    expect(Math.abs(FLAG - rec.result.x)).toBeLessThan(0.05);
  });

  it('replays the script on the clean floor to the same place without falling', () => {
    expect(cleanRun.fell).toBeUndefined();
    expect(Math.abs(cleanRun.x - rec.result.x)).toBeLessThan(0.05);
  });

  it('falls when the same script runs on the dusty floor, short of the flag', () => {
    expect(dustRun.fell).toBeGreaterThan(0);
    expect(Math.abs(FLAG - dustRun.x)).toBeGreaterThan(0.2);
  });

  it('stops within 5 cm of the flag with the controller on the dusty floor', () => {
    expect(ctlRun.fell).toBeUndefined();
    expect(Math.abs(FLAG - ctlRun.x)).toBeLessThan(0.05);
  });
});

describe('lesson 2, sentences', () => {
  it('says what happened in each outcome', () => {
    const cm = Math.round(Math.abs(FLAG - rec.result.x) * 100);
    expect(WORDS.recTale(rec.result)).toContain(`stopped ${cm} centimetres from the flag`);
    expect(WORDS.dustTale(dustRun)).toBe(`On the dusty floor the robot fell after ${dustRun.fell.toFixed(1)} seconds, ${Math.abs(FLAG - dustRun.x).toFixed(1)} metres short of the flag.`);
    expect(told(ctlRun)).toMatch(/^stopped \d+ centimetres from the flag$/);
  });
});
