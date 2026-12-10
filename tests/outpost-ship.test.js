import { describe, it, expect, vi, afterEach } from 'vitest';
import { ship, keepBest } from '../worlds/outpost/index.js';

describe('ship', () => {
  it('shows the sim, stands the robot up, begins after 300 ms, waits for the run to end, then stands it up again after 900 ms', async () => {
    const log = [], sim = {}, until = { left: 2 };
    const kit = { show: s => log.push(['show', s === sim]), reset: (s, th) => log.push(['reset', s === sim, th]) };
    const view = { wait: ms => { log.push(['wait', ms]); until.left--; return Promise.resolve(); } };
    await ship(kit, view, sim, { begin: () => log.push(['begin']), running: () => until.left > 0 });
    expect(log.filter(l => l[0] !== 'wait' || l[1] !== 50)).toEqual([
      ['show', true], ['reset', true, .03], ['wait', 300], ['begin'], ['wait', 900], ['reset', true, .03],
    ]);
  });

  it('does not wait on a run that is already over', async () => {
    const waits = [];
    await ship({ show() {}, reset() {} }, { wait: ms => { waits.push(ms); return Promise.resolve(); } }, {}, { begin() {}, running: () => false });
    expect(waits).toEqual([300, 900]);
  });
});

describe('keepBest', () => {
  afterEach(() => vi.unstubAllGlobals());
  const store = () => { const m = new Map(); vi.stubGlobal('localStorage', { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }); return m; };

  it('keeps the larger of the stored and the new count, under the lesson id', () => {
    const m = store();
    expect(keepBest('x', 12)).toBe(12);
    expect(keepBest('x', 9)).toBe(12);
    expect(keepBest('x', 15)).toBe(15);
    expect(m.get('na-pa-best-x')).toBe('15');
  });

  it('returns the new count and does not throw when storage does', () => {
    vi.stubGlobal('localStorage', { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } });
    expect(keepBest('x', 7)).toBe(7);
  });
});
