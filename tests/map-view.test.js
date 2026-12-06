import { describe, it, expect, afterEach, vi } from 'vitest';
import { makeMapView } from '../worlds/temple/map-view.js';

afterEach(() => vi.unstubAllGlobals());

describe('the map view', () => {
  it('sends the act of a pressed chip to onTap', () => {
    let click;
    const el = { style: {}, setAttribute() {}, addEventListener: (_, fn) => { click = fn; } };
    vi.stubGlobal('document', { createElement: () => el });
    const view = makeMapView({ after() {} });
    const taps = [];
    view.onTap = a => taps.push(a);
    view.set({ label: 'x', tap: true, rooms: [{ part: 'p', name: 'n', chips: [{ act: 'l12', label: '12 Policy iteration', on: true, pressed: false }] }] });
    expect(el.innerHTML).toContain('data-act="l12"');
    click({ target: { closest: sel => (sel === '[data-act]' ? { dataset: { act: 'l12' } } : null) } });
    expect(taps).toEqual(['l12']);
  });
});
