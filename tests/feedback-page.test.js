import { describe, it, expect, vi, afterEach } from 'vitest';

let make;
vi.mock('../worlds/outpost/index.js', async importOriginal => ({ ...(await importOriginal()), mount: (_root, fn) => { make = fn; } }));

afterEach(() => vi.unstubAllGlobals());

describe('lesson 3 page', () => {
  it('shows the seconds upright on the chip while a try runs', async () => {
    vi.stubGlobal('document', { querySelector: () => ({}) });
    await import('../concepts/feedback/page.js');
    const sim = { s: { th: 0.05, x: 0, v: 0, w: 0 }, tick() {}, reset() {} };
    const kit = { makeSim: () => sim, show() {}, reset() {}, float() {}, dial: () => '' };
    const lesson = make(kit);
    lesson.ready();
    const { STEPS } = lesson.build({ view: { wait: () => new Promise(() => {}) }, btn: () => '' });
    STEPS[0].act();
    lesson.tick();
    lesson.tick();
    expect(lesson.chips()[0]).toBe('Upright <span class="st-pos">0.0 s</span>');
  });
});
