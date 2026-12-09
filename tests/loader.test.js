import { describe, it, expect, vi, afterEach } from 'vitest';
import { counter, percent, sayAt, loaderHtml, makeLoader } from '../assets/stage/loader.js';

afterEach(() => vi.useRealTimers());

describe('the loader', () => {
  it('reaches 100% only when every counted file is in', () => {
    const seen = [];
    const tick = counter(3, (d, t) => seen.push(percent(d, t)));
    tick(); tick();
    expect(seen).toEqual([33, 67]);
    tick();
    expect(seen).toEqual([33, 67, 100]);
  });

  it('changes its line as the files arrive', () => {
    expect([0, 4, 11].map(d => sayAt(d, 12))).toEqual(['Lighting the torches.', 'Laying the floor.', 'Waking the explorer.']);
  });

  it('carries the lines of a world in the markup and keeps the temple lines when it has none', () => {
    const says = ['Unpacking the crate.', 'Laying the ground.', 'Starting the simulator.'];
    const mine = loaderHtml({ label: 'Lesson 1', name: 'The drop pad', sub: 'x', says });
    expect(mine).toContain('<p class="st-ld-say">Unpacking the crate.</p>');
    const dataset = { says: /data-says="([^"]*)"/.exec(mine)[1].replaceAll('&quot;', '"') };
    const say = {};
    makeLoader({ dataset, querySelector: s => (s.includes('track') ? { style: {} } : say) }).progress(11, 12);
    expect(say.textContent).toBe('Starting the simulator.');
    const plain = loaderHtml({ label: 'Lesson 1', name: 'n', sub: 'x' });
    expect(plain).toContain('<p class="st-ld-say">Lighting the torches.</p>');
    expect(plain).not.toContain('data-says');
  });

  it('writes the words it is given, escaped', () => {
    const html = loaderHtml({ label: 'Lesson 3', name: 'The chest room', sub: 'Bandit & co' });
    expect(html).toContain('<p class="st-ld-k">Lesson 3</p><h2>The chest room</h2><p class="st-ld-sub">Bandit &amp; co</p>');
  });

  it('fades out when done and leaves the page a moment later', () => {
    vi.useFakeTimers();
    const cls = new Set(); let removed = false;
    const bar = { style: {} }, say = {};
    const el = { dataset: {}, querySelector: s => (s.includes('track') ? bar : say), classList: { add: c => cls.add(c) }, remove: () => { removed = true; } };
    const l = makeLoader(el);
    l.progress(6, 12);
    expect([bar.style.width, say.textContent]).toEqual(['50%', 'Laying the floor.']);
    l.done();
    expect(cls.has('st-out')).toBe(true);
    expect(removed).toBe(false);
    vi.advanceTimersByTime(700);
    expect(removed).toBe(true);
  });
});
