import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

afterEach(() => vi.restoreAllMocks());

vi.mock('../worlds/temple/room-view.js', () => ({
  arrowSvg: () => '', makeRoomView: () => () => ({ set() {}, reset() {}, resize() {}, setFlat() {}, setPad() {}, wait: async () => {}, walk: async () => {} }),
}));

vi.mock('../worlds/temple/corridor-view.js', () => ({
  makeCorridor: () => ({ scene: {}, place() {}, tween: async () => {}, wait: async () => {}, walk: async () => {}, reset() {}, resize() {}, setFlat() {}, setPad() {} }),
}));

vi.mock('../worlds/temple/map-view.js', () => ({ makeMapView: () => ({ set() {}, reset() {}, resize() {}, setFlat() {}, setPad() {}, wait: async () => {} }) }));

vi.mock('../worlds/temple/chest-view.js', () => ({
  makeChestRoom: () => ({ walkTo: async () => {}, open: async () => {}, flick() {}, at() {}, lit() {}, stats() {}, reset() {}, resize() {}, setFlat() {}, setPad() {}, wait: async () => {} }),
}));

const makeEl = () => ({ innerHTML: '', textContent: '', hidden: false, dataset: {}, offsetHeight: 0, offsetWidth: 0, scrollTop: 0, style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {} }, setAttribute() {}, focus() {}, addEventListener() {}, querySelector: () => null });
const flush = () => new Promise(r => setTimeout(r, 0));

async function open(lesson) {
  const els = {}, events = [];
  const root = { ...makeEl(), addEventListener() {}, querySelector: sel => { const k = /data-st="(\w+)"/.exec(sel)?.[1]; return k ? (els[k] ??= makeEl()) : null; }, dispatchEvent: e => events.push(e.type) };
  const enabled = () => { const m = [...els.ctl.innerHTML.matchAll(/<button[^>]*data-act="([^"]+)"([^>]*)>/g)].find(b => !/disabled/.test(b[2])); return m && { dataset: { act: m[1] }, focus() {} }; };
  let clock = 0;
  vi.spyOn(Date, 'now').mockImplementation(() => (clock += 500));
  globalThis.document = { querySelector: () => root, body: { dataset: {} } };
  vi.resetModules();
  await import(`../concepts/${lesson}/page.js`);
  els.ctl.querySelector = enabled;
  const press = (name, key, value) => els[name].onclick({ target: { closest: () => ({ dataset: { [key]: value }, disabled: false }) } });
  const finish = async () => {
    for (let i = 0; i < 40 && !/data-go="(next|again)"/.test(els.nav.innerHTML); i++) {
      const main = /st-go"[^>]*data-act="([^"]+)"/.exec(els.nav.innerHTML);
      if (main) press('nav', 'act', main[1]); else press('nav', 'go', 'watch');
      await flush();
    }
  };
  return { els, events, press, finish };
}

beforeEach(() => {
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.requestAnimationFrame = fn => setTimeout(fn, 0);
});

describe.each([['learning-by-reward', 4], ['return', 5], ['loop', 4], ['bandit', 4], ['exploration', 4], ['value', 5], ['mdp', 4], ['bellman-equation', 4], ['value-iteration', 5], ['policy-iteration', 5], ['monte-carlo', 4], ['td-learning', 4], ['action-values', 4], ['q-learning', 4], ['sarsa', 4], ['function-approximation', 4], ['dqn', 4], ['policy-gradient', 5], ['actor-critic', 4], ['ppo', 4], ['model-based', 4], ['search', 4], ['reward-design', 3], ['map-of-rl', 3]])('Watch instead on lesson %s', (lesson, scenes) => {
  it(`finishes all ${scenes} scenes without a tap`, async () => {
    const t = await open(lesson);
    t.els.start.onclick();
    for (let i = 1; i <= scenes; i++) {
      await t.finish();
      expect(t.els.nav.innerHTML, `scene ${i}`).not.toContain('Watch instead');
      if (i < scenes) { t.press('nav', 'go', 'next'); await flush(); }
    }
    expect(t.events).toEqual(['lesson-finish']);
    expect(t.els.res.innerHTML).toContain('st-sum');
  });
});

describe('the line after a scene', () => {
  it('ends a done scene with what to press next, and the last scene has none', async () => {
    const t = await open('learning-by-reward');
    t.els.start.onclick();
    await t.finish();
    expect(t.els.res.innerHTML).toMatch(/<p class="st-next">Can the explorer find the door when nobody shows it the way\?<\/p>$/);
    for (let i = 2; i <= 4; i++) { t.press('nav', 'go', 'next'); await flush(); await t.finish(); }
    expect(t.els.res.innerHTML).not.toContain('st-next');
  });
});
