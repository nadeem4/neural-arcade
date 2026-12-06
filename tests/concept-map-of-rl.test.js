import { describe, it, expect, vi, beforeEach } from 'vitest';
import { flatLessons } from '../assets/tracks/model.js';
import * as M from '../concepts/map-of-rl/sim.js';

const lessons = flatLessons().filter(l => l.trackId === 'reinforcement-learning');
const live = lessons.filter(l => l.status === 'live');
const byN = n => lessons.find(l => l.n === n);
const SETTINGS = M.SETTINGS;
const roomsOf = n => M.ROOMS.filter(r => r.ls.some(l => l[0] === n));

const mapView = vi.hoisted(() => ({ set() {}, reset() {}, resize() {}, setFlat() {}, setPad() {}, wait: async () => {} }));
vi.mock('../worlds/temple/map-view.js', () => ({ makeMapView: () => mapView }));

describe('the rooms', () => {
  it('every live lesson from 10 to 24 sits in exactly one room and the others but 26 are in the first rooms', () => {
    for (const l of live.filter(x => x.n >= 10 && x.n <= 24)) expect(roomsOf(l.n), `lesson ${l.n}`).toHaveLength(1);
    const rest = live.filter(l => (l.n < 10 || l.n > 24) && l.n !== 26).map(l => l.n);
    expect(M.FIRST).toEqual(rest);
  });
});

describe('scene 1, three switches', () => {
  it('lesson 23 lights when the explorer writes the rulebook and a table fits, and 24 when the table is too big', () => {
    expect(M.litLessons('WYV')).toContain(23);
    expect(M.litLessons('WNV')).toContain(24);
    expect(M.litLessons('WNV')).not.toContain(23);
  });
  it('no lesson that needs a table lights when the table is too big', () => {
    for (const s of SETTINGS.filter(x => x[1] === 'N')) {
      for (let n = 10; n <= 17; n++) expect(M.litLessons(s), s).not.toContain(n);
    }
  });
  it.each(SETTINGS)('setting %s prints one sentence naming its lit lessons by their config titles', s => {
    const lit = M.litLessons(s), text = M.lights(s);
    expect(M.WHY[s]).toBeTruthy();
    if (lit.length) for (const n of lit) expect(text).toContain(byN(n).title);
    else expect(text).toMatch(/no lesson of the track fits/i);
  });
  it('a switch turns one answer and leaves the others', () => {
    expect(M.flipped('YYV', 1, 1)).toBe('YNV');
    expect(M.flipped('YYV', 0, 2)).toBe('WYV');
  });
});

describe('scene 2, five problems', () => {
  it.each(M.PROBLEMS.map((p, i) => [p.name, i]))('%s has a setting that matches its facts and lights a lesson', (_, i) => {
    expect(SETTINGS.filter(s => M.fits(M.PROBLEMS[i], s)).length).toBeGreaterThan(0);
  });
  it('a setting whose rulebook or table answer differs from the problem is not confirmed', () => {
    for (const p of M.PROBLEMS) {
      for (const s of SETTINGS.filter(x => !p.r.includes(x[0]) || !p.t.includes(x[1]))) expect(M.fits(p, s), `${p.name} ${s}`).toBe(false);
    }
  });
  it('on the taxi the map goes dark on a match and the advice names a simulator and recorded drives', () => {
    const taxi = M.PROBLEMS.find(p => p.edge), s = SETTINGS.find(x => M.fits(taxi, x));
    expect(M.isDark(taxi, s)).toBe(true);
    expect(taxi.why).toMatch(/simulator/);
    expect(taxi.why).toMatch(/recorded/);
    expect(M.isDark(M.PROBLEMS[0], 'YYV')).toBe(false);
    expect(M.isDark(taxi, 'YYV')).toBe(false);
    const cards = M.mapCards({ sw: s, dark: true });
    expect(cards.rooms.some(r => r.on || r.chips.some(c => c.on))).toBe(false);
  });
});

describe('scene 3, the whole walk', () => {
  it('every lesson button shows that lesson\'s takeaway from the track config', () => {
    for (const l of live.filter(x => x.n <= 25)) expect(M.lessonLine(l.n)).toContain(l.takeaway);
  });
  it('lights every room, makes the chips buttons and adds the three doors', () => {
    const { rooms } = M.mapCards({ all: true, tap: true, pressed: 'l12' });
    const chips = rooms.flatMap(r => r.chips);
    expect(chips.filter(c => c.act.startsWith('l'))).toHaveLength(25);
    expect(chips.filter(c => c.act.startsWith('l')).every(c => c.on)).toBe(true);
    expect(chips.find(c => c.pressed).act).toBe('l12');
    expect(chips.filter(c => c.act.startsWith('e')).map(c => c.label)).toEqual(M.EDGES.map(e => e[0]));
  });
});

describe('the page', () => {
  const flush = () => new Promise(r => setTimeout(r, 0));
  const makeEl = () => ({ innerHTML: '', textContent: '', hidden: false, dataset: {}, offsetHeight: 0, offsetWidth: 0, scrollTop: 0, style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {} }, setAttribute() {}, focus() {}, querySelector: () => null });

  beforeEach(() => {
    globalThis.matchMedia = () => ({ matches: false });
    globalThis.ResizeObserver = class { observe() {} };
    globalThis.requestAnimationFrame = fn => setTimeout(fn, 0);
  });

  it('finishes only when the three doors have been opened', async () => {
    const els = {}, events = [];
    const root = { ...makeEl(), querySelector: sel => { const k = /data-st="(\w+)"/.exec(sel)?.[1]; return k ? (els[k] ??= makeEl()) : null; }, dispatchEvent: e => events.push(e.type) };
    globalThis.document = { querySelector: () => root };
    vi.resetModules();
    await import('../concepts/map-of-rl/page.js');
    const press = (key, value) => els.nav.onclick({ target: { closest: () => ({ dataset: { [key]: value }, disabled: false }) } });
    els.start.onclick();
    for (let i = 1; i <= 2; i++) { press('go', 'watch'); await flush(); press('go', 'next'); await flush(); }
    mapView.onTap('l3');
    await flush();
    mapView.onTap('e0');
    await flush();
    mapView.onTap('e1');
    await flush();
    expect(events).toEqual([]);
    mapView.onTap('e2');
    await flush();
    expect(events).toEqual(['lesson-finish']);
  });
});
