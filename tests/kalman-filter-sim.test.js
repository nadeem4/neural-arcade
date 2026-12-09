import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim, FELL, PAD } from '../worlds/outpost/index.js';
import { mulberry32 } from '../engine/rng.js';
import { predict, measure, blend, drive, run, quiet, noisy, best, WORDS, START, TICKS, DEFAULT, MIN, MAX, QUIET, NOISY, AUTO_QUIET, AUTO_NOISY, EVERY } from '../concepts/kalman-filter/sim.js';

describe('lesson 7, one round of the filter', () => {
  const g = { est: 0.5, P: 0.01 };

  it('blend: the gain is P over P plus R, the guess lands between the guess and the reading, and the unsureness shrinks by one minus the gain', () => {
    const b = blend(g, 0.6, 0.1);
    expect(b.K).toBeCloseTo(0.5, 12);
    expect(b.est).toBeCloseTo(0.55, 12);
    expect(b.P).toBeCloseTo(0.005, 12);
  });

  it('predict moves the guess by what the wheels counted and makes the filter less sure', () => {
    const p = predict(g, 0.07);
    expect(p.est).toBeCloseTo(0.57, 12);
    expect(p.P).toBeGreaterThan(g.P);
  });

  it('measure reads the true place plus noise scaled by the sensor noise', () => {
    const quietReads = Array.from({ length: 200 }, (_, i) => measure(1, 0.01, mulberry32(i)));
    const noisyReads = Array.from({ length: 200 }, (_, i) => measure(1, 0.4, mulberry32(i)));
    const spread = a => Math.max(...a.map(v => Math.abs(v - 1)));
    expect(spread(quietReads)).toBeLessThan(0.05);
    expect(spread(noisyReads)).toBeGreaterThan(0.4);
  });
});

describe('lesson 7, the two recorded drives', () => {
  let sim, low, high, third;

  beforeAll(async () => {
    sim = makeSim(await loadMujoco());
    low = run(sim, AUTO_QUIET);
    high = run(sim, AUTO_NOISY);
    third = run(sim, DEFAULT);
  });

  it('the quiet sensor settles on a larger gain than the noisy one', () => {
    expect(low.K).toBeGreaterThan(high.K);
    expect(high.w).toBe(low.w);
  });

  it('the filter beats the better of wheels alone and sensor alone in both drives', () => {
    expect(low.f).toBeLessThan(best(low));
    expect(high.f).toBeLessThan(best(high));
  });

  it('the filter beats the better of the two on the default setting too, so the last scene has a count to print', () => {
    expect(third.f).toBeLessThan(best(third));
  });

  it('the robot stays up and on the strip through the whole drive', () => {
    sim.reset(0, START);
    const d = drive(sim, DEFAULT);
    let r, worst = 0, far = 0;
    while (!(r = d.step())) { worst = Math.max(worst, Math.abs(sim.s.th)); far = Math.max(far, Math.abs(sim.s.x)); }
    expect(d.k).toBe(TICKS);
    expect(worst).toBeLessThan(FELL);
    expect(far).toBeLessThan(PAD);
  });

  it('a reading comes every 20 ticks and a quiet sensor counts as quiet only up to its edge', () => {
    sim.reset(0, START);
    const d = drive(sim, DEFAULT);
    for (let i = 0; i < EVERY - 1; i++) d.step();
    expect(d.K).toBe(0);
    d.step();
    expect(d.K).toBeGreaterThan(0);
    expect(QUIET).toBeGreaterThanOrEqual(MIN);
    expect(NOISY).toBeLessThanOrEqual(MAX);
    expect([8, 9, 29, 30].map(cm => [quiet({ cm }), noisy({ cm })])).toEqual([[true, false], [false, false], [false, false], [false, true]]);
    expect(quiet({ cm: DEFAULT }) || noisy({ cm: DEFAULT })).toBe(false);
  });

  it('the sentences print the numbers the drive produced', () => {
    expect(WORDS.noiseTale(low, high)).toContain(`gain settled at ${low.K.toFixed(2)}`);
    expect(WORDS.noiseTale(low, high)).toContain(`settled at ${high.K.toFixed(2)}`);
    expect(WORDS.noiseTale(low, high)).toContain(`error was ${Math.round(low.f * 100)} centimetre`);
    expect(WORDS.endTale([low, high])).toContain('The filter beat the better of the two in 2 of them');
    expect(WORDS.tableRow(low)).toEqual([`${AUTO_QUIET} cm`, low.K.toFixed(2), `${Math.round(low.w * 100)} centimetre${Math.round(low.w * 100) === 1 ? '' : 's'}`, `${Math.round(low.s * 100)} centimetre${Math.round(low.s * 100) === 1 ? '' : 's'}`, `${Math.round(low.f * 100)} centimetre${Math.round(low.f * 100) === 1 ? '' : 's'}`]);
    expect(WORDS.endTale([low, high])).toContain('Over 2 drives');
    expect(WORDS.endTale([{ ...low, f: best(low) + 1 }, high])).toContain('in 1 of them');
  });

  it('the last round of the table prints the arithmetic of the blend', () => {
    const p = 0.5, z = 0.6, b = blend({ est: p, P: 0.01 }, z, 0.1), t = 0.55;
    const r = { p, z, K: b.K, b: b.est, t, u: Math.sqrt(b.P) };
    expect(WORDS.roundsRow(r, 0)).toEqual([1, '0.50', '0.60', '0.50', '0.55', '0.55', '7 cm']);
    expect(WORDS.roundsTale(r)).toContain('took 50 percent of the way');
    expect(WORDS.roundsTale(r)).toContain('The blend gave 0.55 metres, 0 centimetres from the truth');
  });
});
