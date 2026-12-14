import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

afterEach(() => vi.restoreAllMocks());

const h = vi.hoisted(() => ({ scene: {}, gate: null }));
vi.mock('../worlds/temple/corridor-view.js', () => ({
  makeCorridor: () => ({ scene: h.scene, place() {}, tween: async () => {}, wait: async () => {}, walk: async () => { await h.gate; }, reset() {}, resize() {}, setFlat() {}, setPad() {} }),
}));

const makeEl = () => ({ innerHTML: '', textContent: '', hidden: false, dataset: {}, offsetHeight: 0, offsetWidth: 0, scrollTop: 0, style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {} }, setAttribute() {}, focus() {}, addEventListener() {}, querySelector: () => null });
const flush = () => new Promise(r => setTimeout(r, 0));

async function open() {
  const els = {}, root = { ...makeEl(), addEventListener() {}, querySelector: sel => { const m = /data-st="(\w+)"/.exec(sel); return m ? (els[m[1]] ??= makeEl()) : null; }, dispatchEvent() {} };
  const enabled = () => { const m = [...els.ctl.innerHTML.matchAll(/<button[^>]*data-act="([^"]+)"([^>]*)>/g)].find(b => !/disabled/.test(b[2])); return m && { dataset: { act: m[1] }, focus() {} }; };
  globalThis.document = { querySelector: () => root, body: { dataset: {} } };
  vi.resetModules();
  await import('../concepts/loop/page.js');
  els.ctl.querySelector = enabled;
  const tap = (name, key, value) => els[name].onclick({ target: { closest: () => ({ dataset: { [key]: value }, disabled: false }) } });
  return { els, tap };
}

let clock = 0;
beforeEach(() => {
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.requestAnimationFrame = fn => setTimeout(fn, 0);
  h.gate = null; h.scene = {};
  vi.spyOn(Date, 'now').mockImplementation(() => (clock += 500));
});

const reach = async (t, scene) => {
  t.els.start.onclick();
  for (let i = 1; i < scene; i++) {
    for (let k = 0; k < 40 && !/data-go="next"/.test(t.els.nav.innerHTML); k++) {
      const main = /st-go"[^>]*data-act="([^"]+)"/.exec(t.els.nav.innerHTML);
      if (main) t.tap('nav', 'act', main[1]); else t.tap('nav', 'go', 'watch');
      await flush();
    }
    t.tap('nav', 'go', 'next'); await flush();
  }
};

describe('the loop lesson page', () => {
  it('a turn still running when the learner goes Back does not touch the scene they land on', async () => {
    const t = await open();
    await reach(t, 3);
    t.tap('nav', 'go', 'watch'); await flush();
    let release;
    h.gate = new Promise(r => { release = r; });
    t.tap('nav', 'go', 'next');
    await new Promise(r => setTimeout(r, 20));
    t.tap('nav', 'go', 'back');
    const before = h.scene.path.length;
    release(); await flush();
    expect(h.scene.path.length).toBe(before);
  });

  it('the cut-turn slider is locked while the walk runs, and the door scene offers Again to choose an earlier turn', async () => {
    const t = await open();
    await reach(t, 3);
    let release;
    h.gate = new Promise(r => { release = r; });
    t.tap('ctl', 'act', 'out');
    await flush();
    expect(t.els.res.innerHTML).toMatch(/<input type="range"[^>]*disabled/);
    release(); await flush();
    expect(t.els.nav.innerHTML).toMatch(/data-act="again"[^>]*aria-label="Again"/);
    t.tap('nav', 'act', 'again');
    await flush();
    expect(t.els.res.innerHTML).toMatch(/<input type="range"(?![^>]*disabled)/);
  });
});
