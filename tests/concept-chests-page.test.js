import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

afterEach(() => vi.restoreAllMocks());

const h = vi.hoisted(() => ({ gate: null, opens: 0, lab: [], stats: [] }));
vi.mock('../worlds/temple/chest-view.js', () => ({
  makeChestRoom: () => ({
    walkTo: async () => { await h.gate; }, open: async () => { h.opens++; }, flick() {}, at() {}, lit() {}, stats(a) { h.stats.push(a); }, reset() {}, resize() {}, setFlat() {}, setPad() {},
    wait: async () => { await h.gate; },
  }),
}));

const makeEl = () => ({ innerHTML: '', textContent: '', hidden: false, dataset: {}, offsetHeight: 0, offsetWidth: 0, scrollTop: 0, style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {} }, setAttribute() {}, focus() {}, addEventListener() {}, querySelector: () => null });
const flush = () => new Promise(r => setTimeout(r, 0));

async function open(lesson) {
  const els = {}, lab = { set outerHTML(html) { h.lab.push(html); } };
  const root = { ...makeEl(), addEventListener() {}, querySelector: sel => { const k = /data-st="(\w+)"/.exec(sel)?.[1]; return k ? (els[k] ??= makeEl()) : sel === '.st-lab' ? lab : null; }, dispatchEvent() {} };
  const enabled = () => { const m = [...els.ctl.innerHTML.matchAll(/<button[^>]*data-act="([^"]+)"([^>]*)>/g)].find(b => !/disabled/.test(b[2])); return m && { dataset: { act: m[1] }, focus() {} }; };
  globalThis.document = { querySelector: () => root, body: { dataset: {} } };
  vi.resetModules();
  await import(`../concepts/${lesson}/page.js`);
  els.ctl.querySelector = enabled;
  const tap = (name, key, value) => els[name].onclick({ target: { closest: () => ({ dataset: { [key]: value }, disabled: false }) } });
  return { els, tap };
}

let clock = 0;
beforeEach(() => {
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.requestAnimationFrame = fn => setTimeout(fn, 0);
  Object.assign(h, { gate: null, opens: 0, lab: [], stats: [] });
  vi.spyOn(Date, 'now').mockImplementation(() => (clock += 500));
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
    expect(h.stats.at(-1)).toEqual(['', '', '']);
  });

  it('Watch instead on the last scene of lesson 4 shows every way of choosing random keys in the lab', async () => {
    const t = await open('exploration');
    t.els.start.onclick();
    const settle = async () => {
      for (let i = 0; i < 40 && !/data-go="(next|again)"/.test(t.els.nav.innerHTML); i++) {
        const main = /st-go"[^>]*data-act="([^"]+)"/.exec(t.els.nav.innerHTML);
        if (main) t.tap('nav', 'act', main[1]); else t.tap('nav', 'go', 'watch');
        await flush();
      }
    };
    for (let k = 0; k < 3; k++) { await settle(); t.tap('nav', 'go', 'next'); await flush(); }
    t.tap('nav', 'go', 'watch'); await flush();
    const pressed = new Set(h.lab.map(html => [...html.matchAll(/data-act="m(\d)" aria-pressed="true"/g)][0]?.[1]));
    expect([...pressed].sort()).toEqual(['0', '1', '2', '3']);
  });
});
