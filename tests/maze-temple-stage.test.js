import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { mountStage, float } from '../assets/stage/stage.js';

const CREAK_BANK = { base: 'http://x/', cues: { creak: 'creak.mp3' } };

const unmarked = [];
let clock = 1e6;
const actBtn = (label, act) => `<button class="st-b st-act" type="button" data-act="${act}">${label}</button>`;
const makeEl = () => ({ innerHTML: '', textContent: '', hidden: false, dataset: {}, attrs: {}, offsetHeight: 0, offsetWidth: 0, scrollTop: 0, style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove(c) { unmarked.push(c); } }, append(n) { this.appended = n; }, setAttribute(k, v) { this.attrs[k] = v; }, focus() {}, on: {}, addEventListener(type, fn) { (this.on[type] ??= []).push(fn); }, removeEventListener(type, fn) { this.on[type] = (this.on[type] ?? []).filter(f => f !== fn); }, setPointerCapture() {}, querySelector: () => null });
function setup(buildSteps, extra = {}, link, world = {}) {
  const els = {}, events = [], doc = { on: {}, addEventListener(type, fn) { this.on[type] = fn; } };
  const root = { ...makeEl(), addEventListener() {}, ownerDocument: doc, contains: n => !!n.inside, querySelector(sel) { const name = /data-st="(\w+)"/.exec(sel)?.[1]; return name ? (els[name] ??= makeEl()) : world.loader ?? null; }, dispatchEvent(e) { events.push(e.type); } };
  const calls = { sync: [], reset: 0, viewReset: 0 };
  const makeView = () => (calls.view = { reset() { calls.viewReset++; }, resize() {}, setFlat(on) { (calls.flat ??= []).push(on); }, setPad() {}, wait: async () => {}, turn: rad => rad });
  mountStage(root, api => ({
    place: 2, map: null, reset() { calls.reset++; },
    OPEN: { story: 'Behind the chest room', title: 'A door', body: () => 'Step through.', rules: [['coin', 'Chests pay gold.']], sync() { calls.sync.push('open'); } },
    STEPS: buildSteps(calls, api), ...extra,
  }), { where: 'the temple', stops: ['One', 'Two', 'Three'], makeView, link, loaded: world.loaded, sound: world.sound });
  const quick = (name, key, value) => els[name].onclick({ target: { closest: () => ({ dataset: { [key]: value }, disabled: false }) } });
  const tap = (...a) => { clock += 500; quick(...a); };
  return { els, events, calls, doc, quick, press: v => tap('nav', 'act', v), start: () => els.start.onclick(), next: () => tap('nav', 'go', 'next'), back: () => tap('nav', 'go', 'back'), watch: () => tap('nav', 'go', 'watch'), again: () => tap('nav', 'go', 'again') };
}
const flush = () => new Promise(r => setTimeout(r, 0));
const scenes = (n, gates = []) => calls => Array.from({ length: n }, (_, i) => ({ title: `T${i + 1}`, task: gates[i] ? 'Do it.' : undefined, done: gates[i] ? () => gates[i].ok : undefined, tale: `Tale ${i + 1}`, means: `Means ${i + 1}`, sync() { calls.sync.push(i + 1); } }));

beforeEach(() => {
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.requestAnimationFrame = fn => setTimeout(fn, 0);
  vi.spyOn(Date, 'now').mockImplementation(() => clock);
});

describe('mountStage', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  it('takes the loader and the wait mark away only when the view is ready', async () => {
    unmarked.length = 0;
    const added = [], bar = { style: {} }, say = {};
    const loader = { ...makeEl(), querySelector: s => (s.includes('track') ? bar : say), classList: { add: c => added.push(c) } };
    let ready, paint;
    const loaded = p => { paint = p; return new Promise(r => { ready = r; }); };
    const t = setup(scenes(1), {}, undefined, { loader, loaded });
    paint(3, 12);
    await flush();
    expect([bar.style.width, added]).toEqual(['25%', []]);
    expect(unmarked).not.toContain('st-wait');
    ready();
    await flush();
    await flush();
    expect(added).toEqual(['st-out']);
    expect(unmarked).toContain('st-wait');
  });

  it('a click right after a drag is swallowed, but a tap after the next press is not', () => {
    const t = setup(scenes(1)), cv = t.els.cv, swallowed = [];
    const click = () => { let stopped = false; cv.on.click.forEach(fn => fn({ stopImmediatePropagation() { stopped = true; } })); return stopped; };
    const press = (x, y = 0) => { cv.on.pointerdown.forEach(fn => fn({ clientX: 0, clientY: 0, pointerId: 1 })); cv.on.pointermove.forEach(fn => fn({ clientX: x, clientY: y })); cv.on.pointerup.forEach(fn => fn({})); };
    press(60);
    swallowed.push(click());
    press(2);
    swallowed.push(click());
    expect(swallowed).toEqual([true, false]);
  });

  it('a landing with no gain floats nothing, but a pit landing with none floats a 0', () => {
    const t = setup(scenes(1));
    t.calls.view.onLand({ outcome: null }, { x: 1, y: 2, gain: 0 });
    expect(t.els.floats?.innerHTML ?? '').toBe('');
    t.calls.view.onLand({ outcome: 'pit' }, { x: 1, y: 2, gain: 0 });
    expect(t.els.floats.innerHTML).toMatch(/st-pit[^>]*>[^<]*0</);
    t.calls.view.onLand({ outcome: 'coins' }, { x: 1, y: 2, gain: 5 });
    expect(t.els.floats.innerHTML).toContain('+5');
  });

  it('plays the creak when a chest lid starts to open', async () => {
    const started = [];
    vi.stubGlobal('AudioContext', class {
      constructor() { this.destination = {}; }
      createGain() { return { gain: {}, connect: o => o }; }
      createBufferSource() { const s = { connect: o => o, start() { started.push(s.buffer.file); } }; return s; }
      decodeAudioData(b) { return Promise.resolve({ file: b.file }); }
    });
    vi.stubGlobal('fetch', url => Promise.resolve({ arrayBuffer: () => Promise.resolve({ file: url.split('/').pop() }) }));
    vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
    const t = setup(scenes(1), {}, undefined, { sound: CREAK_BANK });
    t.start();
    await flush();
    t.calls.view.onOpen();
    expect(started).toEqual(['creak.mp3']);
  });

  it('the view buttons and the sound button are icons with a name and a tip, and the sound tip and state follow mute', () => {
    const t = setup(scenes(1));
    for (const [name, label] of [['room', 'Room view'], ['map', 'Map view']]) {
      expect(t.els.viewSeg.innerHTML).toContain(`data-view="${name}" aria-label="${label}" aria-pressed="${name === 'room'}" data-tip="${label}"`);
    }
    expect(t.els.viewSeg.innerHTML).not.toContain('st-lb');
    expect(t.els.snd.innerHTML).not.toContain('st-lb');
    expect(t.els.snd.attrs).toMatchObject({ 'aria-label': 'Sound', 'aria-pressed': true });
    expect(t.els.snd.dataset.tip).toBe('Sound is on');
    t.els.snd.onclick();
    expect(t.els.snd.attrs['aria-pressed']).toBe(false);
    expect(t.els.snd.dataset.tip).toBe('Sound is off');
    t.els.snd.onclick();
    expect(t.els.snd.dataset.tip).toBe('Sound is on');
  });

  it('shows the opening card first, and Start leads to scene 1', () => {
    const t = setup(scenes(2));
    expect(t.els.intro.hidden).toBe(false);
    expect(t.els.bot.hidden).toBe(true);
    expect(t.els.ik.textContent).toBe('Behind the chest room');
    expect(t.els.ih.textContent).toBe('A door');
    t.start();
    expect(t.els.intro.hidden).toBe(true);
    expect(t.els.cap.innerHTML).toContain('Scene 1 of 2');
    expect(t.els.res.innerHTML).toContain('Tale 1');
  });

  it('runs the opening card text and a scene tale and means through link, and leaves the task alone', () => {
    const link = html => html.replaceAll('lesson 3', '<a>lesson 3</a>');
    const gate = { ok: false };
    const t = setup(() => [{ title: 'T', task: 'Do lesson 3.', done: () => gate.ok, tale: 'Tale of lesson 3.', means: 'Means lesson 3.', sync() {} }],
      { OPEN: { story: 'S', title: 'T', body: 'Body of lesson 3.', rules: [['coin', 'Rule of lesson 3.']], sync() {} } }, link);
    expect(t.els.ip.innerHTML).toBe('Body of <a>lesson 3</a>.');
    expect(t.els.how.innerHTML).toContain('Rule of <a>lesson 3</a>.');
    t.start();
    expect(t.els.cap.innerHTML).toContain('Do lesson 3.');
    gate.ok = true;
    t.back(); t.next();
    expect(t.els.res.innerHTML).toContain('Tale of <a>lesson 3</a>.');
    expect(t.els.res.innerHTML).toContain('Means <a>lesson 3</a>.');
  });

  it('a scene with flat opens the map view, and leaving it returns to the last choice of the learner', () => {
    const t = setup(calls => [{ title: 'A', tale: 'a', means: 'a', sync() {} }, { title: 'B', flat: true, tale: 'b', means: 'b', sync() {} }, { title: 'C', tale: 'c', means: 'c', sync() {} }]);
    t.start();
    t.next();
    expect(t.calls.flat).toEqual([true]);
    t.next();
    expect(t.calls.flat).toEqual([true, false]);
    t.els.viewSeg.onclick({ target: { closest: () => ({ dataset: { view: 'map' } }) } });
    expect(t.calls.flat).toEqual([true, false, true]);
    t.back();
    t.next();
    expect(t.calls.flat).toEqual([true, false, true]);
  });

  it('holds Next back while a scene is not done, and offers it once done()', () => {
    const gate = { ok: false };
    const t = setup(scenes(2, [gate]));
    t.start();
    expect(t.els.nav.innerHTML).not.toContain('data-go="next"');
    gate.ok = true;
    t.back(); t.next();
    expect(t.els.nav.innerHTML).toContain('data-go="next"');
  });

  it('offers Watch instead only on a scene that asks for a choice: taps, keys, two buttons or a routine of its own', () => {
    const shows = (scene, extra = {}) => {
      const t = setup(calls => [{ ...scenes(1, [{ ok: false }])(calls)[0], ...scene }], extra);
      t.start();
      return t.els.nav.innerHTML.includes('Watch instead');
    };
    const one = '<button data-act="play">Play</button>';
    expect(shows({ controls: one })).toBe(false);
    expect(shows({ controls: one + '<button data-act="stop">Stop</button>' })).toBe(true);
    expect(shows({ controls: one, live: '<button data-act="c1">Chest</button>' })).toBe(true);
    expect(shows({ controls: one, live: '<button data-act="c1" disabled>Chest</button>' })).toBe(false);
    expect(shows({ controls: one, tap() {} })).toBe(true);
    expect(shows({ controls: one, keys: { ArrowUp: 'm0' } })).toBe(true);
    expect(shows({ controls: one }, { auto: { 1: async () => {} } })).toBe(true);
  });

  describe('the main button', () => {
    const lone = (label, act, g, extra = {}) => ({ title: label, task: 'Do it.', done: () => g.ok, controls: actBtn(label, act), act: async () => { g.ok = true; }, tale: 't', means: 'm', sync() {}, ...extra });

    it('a scene with one action has it as the main button, once, and Step inside presses nothing', () => {
      const g = { ok: false }, pressed = [];
      const t = setup(() => [lone('Play 4 tries', 'p', g, { act: async v => { pressed.push(v); } })]);
      t.start();
      expect(t.els.nav.innerHTML).toMatch(/class="st-b st-go"[^>]*data-act="p"/);
      expect(t.els.nav.innerHTML).toContain('Play 4 tries');
      expect(t.els.ctl.innerHTML).toBe('');
      expect(t.els.nav.innerHTML).not.toContain('Watch instead');
      expect(pressed).toEqual([]);
    });

    it('a button in the sheet that cannot be pressed is not a choice: the one action stays the main button', () => {
      const t = setup(() => [lone('Watch 25 keys', 'w', { ok: false }, { live: '<button data-act="0" disabled>Chest</button>' })]);
      t.start();
      expect(t.els.nav.innerHTML).toMatch(/class="st-b st-go"[^>]*data-act="w"/);
    });

    it('a scene that asks for a choice keeps its controls and has no main button', () => {
      const g = { ok: false };
      const t = setup(() => [lone('Left', 'l', g, { controls: actBtn('Left', 'l') + actBtn('Right', 'r') })]);
      t.start();
      expect(t.els.nav.innerHTML).not.toContain('st-go');
      expect(t.els.ctl.innerHTML).toContain('data-act="r"');
    });

    it('a done scene names the next scene\'s one action, and pressing it opens that scene and presses it once', async () => {
      const a = { ok: false }, b = { ok: false }, pressed = [];
      const t = setup(() => [lone('Play 4 tries', 'a', a), lone('Play 200 tries', 'b', b, { act: async v => { pressed.push(v); } })]);
      t.start();
      t.press('a');
      await flush();
      expect(t.els.nav.innerHTML).toMatch(/data-go="next"[^>]*>[^<]*(<svg[\s\S]*?<\/svg>)?Play 200 tries/);
      t.next();
      expect(t.els.cap.innerHTML).toContain('Scene 2 of 2');
      expect(pressed).toEqual(['b']);
    });

    it('a press on Next is followed by nothing for 400 ms, so a double tap cannot land on the new scene', async () => {
      const a = { ok: false }, b = { ok: false }, pressed = [];
      const t = setup(() => [lone('Go', 'a', a), lone('Run', 'b', b, { act: async v => { pressed.push(v); } }), lone('End', 'c', { ok: false })]);
      t.start();
      t.press('a');
      await flush();
      t.next();
      await flush();
      t.quick('nav', 'act', 'b');
      expect(pressed).toEqual(['b']);
    });

    it('a next scene that asks for a choice gives Next and presses nothing', () => {
      const a = { ok: true }, pressed = [];
      const t = setup(() => [lone('Go', 'a', a), lone('Left', 'l', { ok: false }, { controls: actBtn('Left', 'l') + actBtn('Right', 'r'), act: async v => { pressed.push(v); } })]);
      t.start();
      expect(t.els.nav.innerHTML).toMatch(/data-go="next"[^>]*>Next/);
      t.next();
      expect(pressed).toEqual([]);
    });

    it('a scene that needs several presses keeps its action on the main button after the first', async () => {
      const a = { ok: true }, b = { n: 0 }, pressed = [];
      const t = setup(() => [lone('Go', 'a', a), lone('Allow finer leans', 'f', {}, { done: () => b.n >= 2, act: async v => { b.n++; pressed.push(v); } })]);
      t.start();
      t.next();
      await flush();
      expect(pressed).toEqual(['f']);
      expect(t.els.nav.innerHTML).toMatch(/st-go[^>]*data-act="f"/);
    });

    it('the one control left on a done scene moves into the bar as a square replay button', () => {
      const t = setup(() => [{ title: 'A', tale: 't', means: 'm', controls: actBtn('Let go', 'again'), sync() {} }, { title: 'B', tale: 't', means: 'm', sync() {} }]);
      t.start();
      expect(t.els.nav.innerHTML).toMatch(/class="st-b st-sq"[^>]*data-act="again"[^>]*aria-label="Let go"/);
      expect(t.els.nav.innerHTML.match(/data-act="again"[^>]*>[^<]*<svg/)).not.toBeNull();
      expect(t.els.ctl.innerHTML).toBe('');
    });

    it('the last scene ends with Start again as an icon and the main button as the link to the next lesson', () => {
      const t = setup(() => [{ title: 'A', tale: 't', means: 'm', sync() {} }]);
      t.doc.querySelector = sel => (sel === '.fnext' ? { getAttribute: () => '../loop/', querySelector: () => ({ textContent: 'Next: Lesson 2: The loop' }), textContent: 'x' } : null);
      t.start();
      expect(t.els.nav.innerHTML).toMatch(/<a class="st-b st-go" href="\.\.\/loop\/">Lesson 2: The loop/);
      expect(t.els.nav.innerHTML).toContain('aria-label="Start again"');
    });

    it('the last scene shows Start again as its only replay, never a second look-alike icon', () => {
      const t = setup(() => [{ title: 'A', tale: 't', means: 'm', controls: actBtn('Again', 'again'), sync() {} }]);
      t.start();
      expect(t.els.nav.innerHTML).toContain('Start again');
      expect(t.els.nav.innerHTML).not.toContain('data-act="again"');
      expect(t.els.ctl.innerHTML).toBe('');
    });

    it('a last scene that still offers a choice keeps its controls once done', () => {
      const t = setup(() => [{ title: 'A', tale: 't', means: 'm', controls: actBtn('Low', 'lo') + actBtn('High', 'hi'), sync() {} }]);
      t.els.ctl.querySelector = () => ({ dataset: { act: 'lo' } });
      t.start();
      expect(t.els.ctl.innerHTML).toContain('data-act="lo"');
      expect(t.els.ctl.innerHTML).toContain('data-act="hi"');
    });
  });

  it('the opening card offers only Step inside', async () => {
    const { stageHtml } = await import('../assets/stage/skeleton.js');
    const html = stageHtml({ where: 'the temple', stops: ['One'], place: 0 });
    expect(html).toContain('data-st="start"');
    expect(html).not.toContain('Watch instead');
  });

  it('Watch instead presses the first enabled control until the scene is done', async () => {
    const gate = { ok: false }, pressed = [];
    const t = setup((calls) => [{ ...scenes(1, [gate])(calls)[0], controls: '<button data-act="m3">Right</button><button data-act="m2">Left</button>', act: async v => { pressed.push(v); gate.ok = true; } }]);
    t.els.ctl.querySelector = () => ({ dataset: { act: 'm3' } });
    t.start();
    t.watch();
    await flush();
    expect(pressed).toEqual(['m3']);
    expect(t.els.nav.innerHTML).not.toContain('Watch instead');
  });

  it('Watch instead runs the lesson\'s own routine for a scene that needs one', async () => {
    const gate = { ok: false };
    const t = setup(scenes(1, [gate]), { auto: { 1: async () => { gate.ok = true; } } });
    t.start();
    t.watch();
    await flush();
    expect(gate.ok).toBe(true);
    expect(t.els.nav.innerHTML).toContain('data-go="again"');
  });

  it('calls finish on the last scene and not before', () => {
    const t = setup(scenes(2));
    t.start();
    expect(t.events).toEqual([]);
    t.next();
    expect(t.events).toEqual(['lesson-finish']);
    expect(t.els.nav.innerHTML).toContain('Start again');
  });

  it('Back returns to the scene before and runs its sync', () => {
    const t = setup(scenes(3));
    t.start(); t.next();
    t.calls.sync.length = 0;
    t.back();
    expect(t.els.cap.innerHTML).toContain('Scene 1 of 3');
    expect(t.calls.sync).toEqual([1]);
  });

  it('Start again resets the lesson and returns to the opening card', () => {
    const t = setup(scenes(2));
    t.start(); t.next();
    t.again();
    expect(t.calls.reset).toBe(1);
    expect(t.els.intro.hidden).toBe(false);
  });

  it('a scene with a play shows its during line, then its result, once', async () => {
    let plays = 0;
    const t = setup(calls => [{ title: 'Tour', during: 'Lighting tiles.', play: async () => { plays++; }, tale: 'Done tour', means: 'M', sync() { calls.sync.push('tour'); } }, ...scenes(1)(calls)]);
    t.start();
    expect(t.els.cap.innerHTML).toContain('Lighting tiles.');
    await flush();
    expect(t.els.res.innerHTML).toContain('Done tour');
    t.next(); t.back();
    expect(plays).toBe(1);
  });
  it('a key a scene names presses its enabled control, and is ignored while typing, outside the stage, or when the control is off', () => {
    const pressed = [];
    const t = setup(() => [{ title: 'Go', task: 'Walk.', done: () => false, keys: { ArrowUp: 'm0' }, sync() {}, act: async v => { pressed.push(v); } }]);
    t.start();
    const key = (k, target = {}) => t.doc.on.keydown({ key: k, target: { closest: () => null, inside: true, ...target }, preventDefault() {} });
    t.els.ctl.querySelector = () => null;
    key('ArrowUp');
    t.els.ctl.querySelector = () => ({});
    key('ArrowDown');
    key('ArrowUp', { closest: () => ({}) });
    key('ArrowUp', { inside: false });
    key('ArrowUp');
    expect(pressed).toEqual(['m0']);
  });

  it('an input in the sheet reaches the input handler of the scene', () => {
    const seen = [];
    const t = setup(() => [{ title: 'Drag', input: el => seen.push(el.value), sync() {} }]);
    t.start();
    t.els.res.oninput({ target: { value: '7' } });
    expect(seen).toEqual(['7']);
  });

  it('a btn with on set is a pressed switch without a play icon', () => {
    let html = '';
    setup((_, api) => { html = api.btn('Discount 1', '1', { on: true }); return [{ title: 'S', task: 't', controls: () => html }]; });
    expect(html).toContain('aria-pressed="true"');
    expect(html).not.toContain('<svg');
  });
});

describe('float', () => {
  afterEach(() => vi.useRealTimers());

  it('puts one word at a place in the box and clears it after 950 ms', () => {
    vi.useFakeTimers();
    const el = { innerHTML: '' };
    float({ querySelector: sel => (sel === '[data-st="floats"]' ? el : null) }, 'Pushed', 'st-pit', 12, 30, ';white-space:nowrap');
    expect(el.innerHTML).toBe('<span class="st-fl st-pit" style="left:12px;top:30px;white-space:nowrap">Pushed</span>');
    vi.advanceTimersByTime(950);
    expect(el.innerHTML).toBe('');
  });
});

describe('lesson text', () => {
  it('no live lesson tells the learner to press Next, since the main button already says what to press', () => {
    const told = [];
    const dir = new URL('../concepts/', import.meta.url);
    for (const id of readdirSync(dir)) {
      for (const file of ['sim.js', 'page.js']) {
        const at = new URL(`${id}/${file}`, dir);
        if (existsSync(at) && /Press (<b>Next<\/b>|Next\b)/.test(readFileSync(at, 'utf8'))) told.push(`${id}/${file}`);
      }
    }
    expect(told).toEqual([]);
  });
});
