import { describe, it, expect, afterEach, vi } from 'vitest';
import { makeMapView } from '../worlds/temple/map-view.js';

afterEach(() => vi.unstubAllGlobals());

describe('the map view', () => {
  it('sends the act of a pressed chip to onTap', () => {
    let click;
    const el = { style: {}, setAttribute() {}, querySelector: () => null, addEventListener: (_, fn) => { click = fn; } };
    vi.stubGlobal('document', { createElement: () => el });
    const view = makeMapView({ after() {} });
    const taps = [];
    view.onTap = a => taps.push(a);
    view.set({ label: 'x', tap: true, rooms: [{ part: 'p', name: 'n', chips: [{ act: 'l12', label: '12 Policy iteration', on: true, pressed: false }] }] });
    expect(el.innerHTML).toContain('data-act="l12"');
    click({ target: { closest: sel => (sel === '[data-act]' ? { dataset: { act: 'l12' } } : null) } });
    expect(taps).toEqual(['l12']);
  });
  it('scrolls the first lit room past the first rooms into view while nothing is tapped', () => {
    const el = { style: { paddingTop: '20px' }, scrollTop: 0, setAttribute() {}, addEventListener() {}, querySelector: sel => (sel === '.st-room.st-lit:not(.st-first)' ? { offsetTop: 500 } : null) };
    vi.stubGlobal('document', { createElement: () => el });
    makeMapView({ after() {} }).set({ label: 'x', tap: false, rooms: [] });
    expect(el.scrollTop).toBe(480);
  });
});
