import { describe, it, expect, vi, afterEach } from 'vitest';
import { mountLessonPage } from '../assets/lesson-page.js';
import { flatLessons } from '../assets/tracks/model.js';

const SOON = flatLessons().find(l => l.status === 'soon').id;

// A tiny stand-in for the document: just the elements the runtime touches.
function fakeDoc() {
  const attrs = { 'aria-pressed': 'false' };
  const markDone = {
    textContent: 'Mark as done', handler: null,
    setAttribute: (k, v) => { attrs[k] = v; }, getAttribute: k => attrs[k],
    addEventListener(type, fn) { if (type === 'click') this.handler = fn; },
    click() { this.handler(); },
  };
  const cls = new Set();
  const foot = { classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), has: c => cls.has(c) } };
  const finish = { hidden: true };
  const play = { handler: null, addEventListener(type, fn) { if (type === 'lesson-finish') this.handler = fn; } };
  const segs = ['policy', 'value', 'mdp'].map(id => {
    const on = new Set();
    return { dataset: { id }, classList: { toggle: (c, v) => (v ? on.add(c) : on.delete(c)), has: c => on.has(c) } };
  });
  const share = { handler: null, addEventListener(type, fn) { if (type === 'click') this.handler = fn; }, click() { return this.handler(); } };
  const said = { textContent: '' };
  const els = { markDone, foot, finish, play, share, shareSaid: said };
  return { markDone, foot, finish, play, share, said, segs, doc: { title: 'Value', getElementById: id => els[id] ?? null, querySelectorAll: () => segs } };
}
const store = initial => {
  let v = initial;
  return { getItem: () => v, setItem: (_, x) => { v = x; }, get: () => v };
};

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('mountLessonPage', () => {
  it('shows saved progress and toggles Mark as done', () => {
    const { doc, markDone } = fakeDoc();
    const storage = store('["value"]');
    mountLessonPage({ id: 'value', base: '../../', doc, storage });
    expect(markDone.getAttribute('aria-pressed')).toBe('true');
    markDone.click();
    expect(storage.get()).toBe('[]');
    expect(markDone.getAttribute('aria-pressed')).toBe('false');
    markDone.click();
    expect(storage.get()).toBe('["value"]');
  });
  it('a finish event saves the lesson as done, shows the finish block and presses Done', () => {
    const { doc, markDone, finish, play, foot } = fakeDoc();
    const storage = store('[]');
    mountLessonPage({ id: 'value', base: '../../', doc, storage });
    expect(finish.hidden).toBe(true);
    play.handler();
    expect(storage.get()).toBe('["value"]');
    expect(finish.hidden).toBe(false);
    expect(markDone.getAttribute('aria-pressed')).toBe('true');
    expect(foot.classList.has('is-done')).toBe(true);
  });
  it('a finish event on an already-done lesson shows the block and keeps it done', () => {
    const { doc, finish, play } = fakeDoc();
    const storage = store('["value"]');
    mountLessonPage({ id: 'value', base: '../../', doc, storage });
    expect(finish.hidden).toBe(true);
    play.handler();
    expect(storage.get()).toBe('["value"]');
    expect(finish.hidden).toBe(false);
  });
  it('marks the done lessons of the part on the way line', () => {
    const { doc, segs } = fakeDoc();
    mountLessonPage({ id: 'value', base: '../../', doc, storage: store('["policy"]') });
    expect(segs.map(x => x.classList.has('done'))).toEqual([true, false, false]);
  });
  it('does nothing and does not throw for an unknown or soon lesson', () => {
    const { doc, markDone } = fakeDoc();
    for (const id of [SOON, 'nope', undefined]) {
      expect(() => mountLessonPage({ id, base: '../../', doc, storage: store(null) })).not.toThrow();
    }
    expect(markDone.handler).toBeNull();
  });
  it('still toggles for the visit when storage is blocked', () => {
    const { doc, markDone } = fakeDoc();
    const blocked = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
    mountLessonPage({ id: 'value', base: '../../', doc, storage: blocked });
    expect(markDone.getAttribute('aria-pressed')).toBe('false');
    expect(() => markDone.click()).not.toThrow();
    expect(markDone.getAttribute('aria-pressed')).toBe('true');
    markDone.click();
    expect(markDone.getAttribute('aria-pressed')).toBe('false');
  });
  it('ignores garbage saved progress', () => {
    const { doc, markDone } = fakeDoc();
    mountLessonPage({ id: 'value', base: '../../', doc, storage: store('{"x"') });
    expect(markDone.getAttribute('aria-pressed')).toBe('false');
  });
  it('Share opens the phone share menu with the page title and link when there is one', async () => {
    const { doc, share } = fakeDoc();
    const send = vi.fn(async () => {});
    vi.stubGlobal('navigator', { share: send });
    vi.stubGlobal('location', { href: 'https://x.test/concepts/value/' });
    mountLessonPage({ id: 'value', doc, storage: store(null) });
    await share.click();
    expect(send).toHaveBeenCalledWith({ title: 'Value', url: 'https://x.test/concepts/value/' });
  });
  it('without a share menu, Share copies the link, says so for 2 seconds, and a closed menu says nothing', async () => {
    vi.useFakeTimers();
    const { doc, share, said } = fakeDoc();
    const copy = vi.fn(async () => {});
    vi.stubGlobal('navigator', { clipboard: { writeText: copy } });
    vi.stubGlobal('location', { href: 'https://x.test/concepts/value/' });
    mountLessonPage({ id: 'value', doc, storage: store(null) });
    await share.click();
    expect(copy).toHaveBeenCalledWith('https://x.test/concepts/value/');
    expect(said.textContent).toBe('Link copied.');
    vi.advanceTimersByTime(2000);
    expect(said.textContent).toBe('');
    vi.stubGlobal('navigator', { share: async () => { throw new Error('AbortError'); } });
    await expect(share.click()).resolves.toBeUndefined();
    expect(said.textContent).toBe('');
  });
  it('a page with no Mark as done button still gets Share', () => {
    const { doc, share } = fakeDoc();
    const bare = { ...doc, getElementById: id => (id === 'markDone' ? null : doc.getElementById(id)) };
    mountLessonPage({ id: 'value', doc: bare, storage: store(null) });
    expect(share.handler).toBeTypeOf('function');
  });
});
