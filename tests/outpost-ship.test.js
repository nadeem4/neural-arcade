import { describe, it, expect } from 'vitest';
import { ship } from '../worlds/outpost/index.js';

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
