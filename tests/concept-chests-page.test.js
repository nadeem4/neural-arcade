import { describe, it, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({ gate: null, opens: 0, flicks: 0, lab: [] }));
vi.mock('../games/maze/chest-view.js', () => ({
  makeChestRoom: () => ({
    walkTo: async () => { await h.gate; }, open: async () => { h.opens++; }, flick() { h.flicks++; }, at() {}, lit() {}, reset() {}, resize() {}, setFlat() {}, setPad() {},
    wait: async () => { await h.gate; },
  }),
}));

const makeEl = () => ({ innerHTML: '', textContent: '', hidden: false, dataset: {}, offsetHeight: 0, offsetWidth: 0, scrollTop: 0, style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {} }, setAttribute() {}, focus() {}, querySelector: () => null });
const flush = () => new Promise(r => setTimeout(r, 0));

async function open(lesson) {
  const els = {}, lab = { set outerHTML(html) { h.lab.push(html); } };
  const root = { ...makeEl(), querySelector: sel => { const k = /data-st="(\w+)"/.exec(sel)?.[1]; return k ? (els[k] ??= makeEl()) : sel === '.st-lab' ? lab : null; }, dispatchEvent() {} };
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
  Object.assign(h, { gate: null, opens: 0, flicks: 0, lab: [] });
});

describe('the chest lessons', () => {
  it('while a chest is being opened the cards and Back are off, and the open lands once it is released', async () => {
    const t = await open('bandit');
    t.els.start.onclick();
    let release;
    h.gate = new Promise(r => { release = r; });
    t.tap('sheet', 'act', '0');
    await flush();
    expect(t.els.nav.innerHTML).toMatch(/data-go="back"[^>]*disabled/);
    expect(t.els.ctl.innerHTML).not.toMatch(/data-act="\d"(?![^>]*disabled)/);
    release(); await flush();
    expect(h.opens).toBe(1);
  });

  it('a chest still being walked to when the stage restarts is never opened', async () => {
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

  it('a replay still running when the stage restarts stops showing keys', async () => {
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

  it('Watch instead on the last scene of lesson 4 shows every way of choosing random keys in the lab', async () => {
    const t = await open('exploration');
    t.els.start.onclick();
    for (let k = 0; k < 3; k++) { t.tap('nav', 'go', 'watch'); await flush(); t.tap('nav', 'go', 'next'); await flush(); }
    t.tap('nav', 'go', 'watch'); await flush();
    const pressed = new Set(h.lab.map(html => [...html.matchAll(/data-act="m(\d)" aria-pressed="true"/g)][0]?.[1]));
    expect([...pressed].sort()).toEqual(['0', '1', '2', '3']);
  });
});
