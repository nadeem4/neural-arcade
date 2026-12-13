import { describe, it, expect, vi, afterEach } from 'vitest';
import { embedUrl, iframeAttrs, openVideo } from '../assets/video.js';

function fakeEl(tag) {
  const on = {};
  const el = {
    tag, attrs: {}, children: [], className: '', textContent: '', parent: null,
    setAttribute(k, v) { el.attrs[k] = v; },
    append(...kids) { for (const k of kids) { k.parent = el; el.children.push(k); } },
    addEventListener(type, fn) { on[type] = fn; },
    remove() { el.parent.children.splice(el.parent.children.indexOf(el), 1); },
    showModal() { el.opened = true; },
    close() { el.opened = false; on.close?.(); },
    find: t => (el.tag === t ? el : el.children.map(c => c.find(t)).find(Boolean)),
    text: () => el.textContent + el.children.map(c => c.text()).join(''),
  };
  return el;
}

afterEach(() => vi.unstubAllGlobals());

describe('video facade', () => {
  it('builds the privacy-friendly embed url with autoplay', () => {
    expect(embedUrl('K1I7QxfrgIk')).toBe('https://www.youtube-nocookie.com/embed/K1I7QxfrgIk?autoplay=1&rel=0');
  });
  it('starts at a chapter time only when start is above 0', () => {
    expect(embedUrl('K1I7QxfrgIk', 95)).toBe('https://www.youtube-nocookie.com/embed/K1I7QxfrgIk?autoplay=1&rel=0&start=95');
    expect(embedUrl('K1I7QxfrgIk', 0)).not.toContain('start');
  });
  it('rejects ids that are not plain YouTube ids', () => {
    expect(() => embedUrl('a/b?x=1')).toThrow();
    expect(() => embedUrl('')).toThrow();
  });
  it('describes the iframe: title, permissions, fullscreen', () => {
    const a = iframeAttrs('K1I7QxfrgIk', 'Coin Runner explainer');
    expect(a.src).toBe(embedUrl('K1I7QxfrgIk'));
    expect(a.title).toBe('Coin Runner explainer');
    expect(a.allow).toBe('autoplay; encrypted-media; picture-in-picture; fullscreen');
    expect(a.allowfullscreen).toBe(true);
  });
  it('openVideo shows the title and the player in a modal dialog over the page, and closing removes it', () => {
    const body = fakeEl('body');
    vi.stubGlobal('document', { body, createElement: fakeEl, activeElement: null });
    openVideo('K1I7QxfrgIk', 'Lesson 5: State');
    const [dlg] = body.children;
    expect(dlg.opened).toBe(true);
    expect(dlg.text()).toContain('Lesson 5: State');
    expect(dlg.find('iframe').attrs.src).toBe(embedUrl('K1I7QxfrgIk'));
    dlg.close();
    expect(body.children).toHaveLength(0);
  });

  it('openVideo starts the player at the given second', () => {
    const body = fakeEl('body');
    vi.stubGlobal('document', { body, createElement: fakeEl, activeElement: null });
    openVideo('K1I7QxfrgIk', 't', 95);
    expect(body.children[0].find('iframe').attrs.src).toMatch(/&start=95$/);
  });
});
