import { describe, it, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({ gate: null, opens: 0, flicks: 0 }));
vi.mock('../games/maze/chest-view.js', () => ({
  makeChestRoom: () => ({
    walkTo: async () => { await h.gate; }, open: async () => { h.opens++; }, flick() { h.flicks++; }, at() {}, lit() {}, reset() {}, resize() {}, setFlat() {}, setPad() {},
    wait: async () => { await h.gate; },
  }),
}));

const makeEl = () => ({ innerHTML: '', textContent: '', hidden: false, dataset: {}, offsetHeight: 0, offsetWidth: 0, scrollTop: 0, style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {} }, setAttribute() {}, focus() {}, querySelector: () => null });
const flush = () => new Promise(r => setTimeout(r, 0));

async function open(lesson) {
  const els = {}, root = { ...makeEl(), querySelector: sel => { const k = /data-st="(\w+)"/.exec(sel)?.[1]; return k ? (els[k] ??= makeEl()) : null; }, dispatchEvent() {} };
  const enabled = () => { const m = [...els.ctl.innerHTML.matchAll(/<button[^>]*data-act="([^"]+)"([^>]*)>/g)].find(b => !/disabled/.test(b[2])); return m && { dataset: { act: m[1] }, focus() {} }; };
  globalThis.document = { querySelector: () => root };
  vi.resetModules();
  await import(`../concepts/${lesson}/page.js`);
  els.ctl.querySelector = enabled;
  const tap = (name, key, value) => els[name].onclick({ target: { closest: () => ({ dataset: { [key]: value }, disabled: false }) } });
  return { els, tap };
}

beforeEach(() => {
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.requestAnimationFrame = fn => setTimeout(fn, 0);
  Object.assign(h, { gate: null, opens: 0, flicks: 0 });
});

describe('the chest lessons', () => {
  it('a chest still being walked to when the learner goes Back is never opened', async () => {
    const t = await open('bandit');
    t.els.start.onclick();
    let release;
    h.gate = new Promise(r => { release = r; });
    t.tap('sheet', 'act', '0');
    await flush();
    t.tap('nav', 'go', 'back');
    release(); await flush();
    expect(h.opens).toBe(0);
  });

  it('a replay still running when the learner goes Back stops showing keys', async () => {
    const t = await open('exploration');
    t.els.start.onclick();
    t.tap('nav', 'go', 'watch'); await flush();
    t.tap('nav', 'go', 'next'); await flush();
    let release;
    h.gate = new Promise(r => { release = r; });
    t.tap('ctl', 'act', 'watch');
    await flush();
    t.tap('nav', 'go', 'back');
    const before = h.flicks;
    release(); await flush();
    expect(h.flicks).toBe(before);
  });
});
