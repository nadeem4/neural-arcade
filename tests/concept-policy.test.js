import { describe, it, expect } from 'vitest';
import { READY, runPolicy, turn, sayRun } from '../concepts/policy/sim.js';

const ret = key => runPolicy(READY[key][1]);

describe('the three ready policies', () => {
  it('Always Right falls into the pit in 3 steps, returning -8.37', () => {
    const r = ret('right');
    expect([r.outcome, r.steps.length]).toEqual(['pit', 3]);
    expect(r.ret).toBeCloseTo(-8.37, 2);
  });
  it('the long way reaches the treasure in 8 steps, returning 4.21', () => {
    const r = ret('long');
    expect([r.outcome, r.steps.length]).toEqual(['big', 8]);
    expect(r.ret).toBeCloseTo(4.21, 2);
  });
  it('the short way reaches the treasure in 6 steps, returning 5.44', () => {
    const r = ret('short');
    expect([r.outcome, r.steps.length]).toEqual(['big', 6]);
    expect(r.ret).toBeCloseTo(5.44, 2);
  });
});

describe('turning an arrow', () => {
  it('goes Up, Right, Down, Left and back to Up', () => {
    let a = 0; const seen = [];
    for (let i = 0; i < 5; i++) { seen.push(a); a = turn(a); }
    expect(seen).toEqual([0, 3, 1, 2, 0]);
  });
  it('a turned policy that sends the explorer in a circle never arrives', () => {
    const p = READY.short[1].slice(); p[4] = 2;
    expect(runPolicy(p).outcome).toBe('loop');
  });
});

describe('what the page says', () => {
  it('says what each outcome teaches', () => {
    expect(sayRun('The short way', ret('short'))).toContain('Fewer steps would earn more.');
    expect(sayRun('Always Right', ret('right'))).toContain('A policy can be complete and still be bad.');
  });
});
