import { describe, it, expect } from 'vitest';
import { mountLessonPage } from '../assets/lesson-page.js';

// A tiny stand-in for the document: just the elements the runtime touches.
function fakeDoc() {
  const attrs = { 'aria-pressed': 'false' };
  const markDone = {
    textContent: 'Mark as done', handler: null,
    setAttribute: (k, v) => { attrs[k] = v; }, getAttribute: k => attrs[k],
    addEventListener(type, fn) { if (type === 'click') this.handler = fn; },
    click() { this.handler(); },
  };
  const watch = { querySelectorAll: () => [] };
  const els = { markDone, watch };
  return { markDone, doc: { getElementById: id => els[id] ?? null } };
}
const store = initial => {
  let v = initial;
  return { getItem: () => v, setItem: (_, x) => { v = x; }, get: () => v };
};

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
  it('does nothing and does not throw for an unknown or soon lesson', () => {
    const { doc, markDone } = fakeDoc();
    for (const id of ['sarsa', 'nope', undefined]) {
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
});
