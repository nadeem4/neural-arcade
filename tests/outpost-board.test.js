import { describe, it, expect } from 'vitest';
import { yardXZ, fit, metres, boardPoint, bodiesOf, paintTable, paintBars } from '../worlds/outpost/board.js';

const AREA = { x: 0, y: 40, w: 408, h: 248 };
const YARD = [10, 6];

describe('the board maps', () => {
  it('yardXZ puts map (0, 0) at the near-left corner of the slab and (W, H) at the far-right, centred on x 0', () => {
    expect(yardXZ(0, 0, YARD)).toEqual([-5, 4.5]);
    expect(yardXZ(10, 6, YARD)).toEqual([5, -1.5]);
    expect(yardXZ(2, 1, [4, 2])).toEqual([0, 1.5]);
    expect(yardXZ(3, 0, [3, 8])).toEqual([1.5, 5.5]);
  });

  it('fit scales the yard to the clear area with 4 px to spare and centres it in the spare width', () => {
    const f = fit({ x: 0, y: 40, w: 808, h: 248 }, YARD);
    expect([f.s, f.ox, f.oy]).toEqual([40, 204, 44]);
    expect([f.X(10), f.Y(6)]).toEqual([604, 44]);
  });

  it('metres inverts fit at the four corners and the centre of the yard', () => {
    expect(metres({ x: 4, y: 284 }, AREA, YARD)).toEqual({ x: 0, y: 0 });
    expect(metres({ x: 404, y: 284 }, AREA, YARD)).toEqual({ x: 10, y: 0 });
    expect(metres({ x: 4, y: 44 }, AREA, YARD)).toEqual({ x: 0, y: 6 });
    expect(metres({ x: 404, y: 44 }, AREA, YARD)).toEqual({ x: 10, y: 6 });
    expect(metres({ x: 204, y: 164 }, AREA, YARD)).toEqual({ x: 5, y: 3 });
  });

  it('metres clamps a tap outside the yard to its edge', () => {
    expect(metres({ x: -50, y: 900 }, AREA, YARD)).toEqual({ x: 0, y: 0 });
    expect(metres({ x: 999, y: -10 }, AREA, YARD)).toEqual({ x: 10, y: 6 });
  });

  it('boardPoint maps the centre and corners of the yard with y up, and leaves a point outside the yard outside', () => {
    expect(boardPoint({ x: 204, y: 164 }, AREA, YARD)).toEqual({ x: 5, y: 3 });
    expect(boardPoint({ x: 4, y: 284 }, AREA, YARD)).toEqual({ x: 0, y: 0 });
    expect(boardPoint({ x: 404, y: 44 }, AREA, YARD)).toEqual({ x: 10, y: 6 });
    expect(boardPoint({ x: -36, y: 324 }, AREA, YARD)).toEqual({ x: -1, y: -1 });
    expect(boardPoint({ x: 444, y: 4 }, AREA, YARD)).toEqual({ x: 11, y: 7 });
  });
});

describe('which body is drawn', () => {
  it('the robot by default, the cart when asked, never both, and neither with no place', () => {
    expect(bodiesOf({ x: 1, y: 1, h: 0, body: 'robot' })).toEqual({ robot: true, cart: false });
    expect(bodiesOf({ x: 1, y: 1, h: 0, body: 'cart' })).toEqual({ robot: false, cart: true });
    expect(bodiesOf(null)).toEqual({ robot: false, cart: false });
  });
});

describe('paintTable', () => {
  const recorder = () => {
    const calls = [], g = new Proxy({}, { get: (_, k) => k === 'calls' ? calls : (...a) => calls.push([k, ...a]), set: (_, k, v) => { calls.push(['set', k, v]); return true; } });
    return g;
  };
  const frame = { s: 100, X: x => x * 100, Y: y => 400 - y * 100 };
  const objs = [{ x: 1, y: 3, col: 0, kind: 0, name: 'red crate', target: true }, { x: 3, y: 3, col: 1, kind: 4, name: 'blue bucket' }];

  it('writes each object\'s name under it, rings only the target, and draws the way to the chosen object', () => {
    const g = recorder();
    paintTable(g, frame, [4, 4], { objs, from: [2, 2], to: [1, 3], say: 'push the red crate', verdict: { ok: true, text: 'It went to the right object.' } });
    const said = g.calls.filter(c => c[0] === 'fillText').map(c => c[1]);
    expect(said).toEqual(expect.arrayContaining(['red crate', 'blue bucket', 'push the red crate', 'It went to the right object.']));
    expect(g.calls.filter(c => c[0] === 'strokeRect')).toHaveLength(2);
    expect(g.calls).toContainEqual(['moveTo', 200, 200]);
    expect(g.calls).toContainEqual(['lineTo', 100, 100]);
  });

  it('draws no line and no verdict before a try', () => {
    const g = recorder();
    paintTable(g, frame, [4, 4], { objs, from: null, to: null, say: null, verdict: null });
    expect(g.calls.some(c => c[0] === 'lineTo' && c[1] === 100)).toBe(false);
    expect(g.calls.filter(c => c[0] === 'fillText').map(c => c[1])).toEqual(['red crate', 'blue bucket']);
  });
});

describe('paintBars', () => {
  const frame = { s: 60, ox: 10, oy: 10 };
  const recorder = () => {
    const calls = [], g = new Proxy({}, { get: (_, k) => k === 'calls' ? calls : (...a) => calls.push([k, ...a]), set: (_, k, v) => { calls.push(['set', k, v]); return true; } });
    return g;
  };
  const bars = [{ name: 'Control', lessons: '1 to 5', on: true, tag: '' }, { name: 'Sensing', lessons: '6 to 8', on: false, tag: 'needed' }];

  it('fills a lit bar gold and an unlit one dark, outlines and tags only the tagged bar, and holds every word to a maximum width', () => {
    const g = recorder();
    paintBars(g, frame, [4, 4], { title: 'A task', bars });
    const rects = g.calls.map((c, i) => c[0] === 'fillRect' ? g.calls.slice(0, i).filter(x => x[0] === 'set' && x[1] === 'fillStyle').at(-1)[2] : null).filter(Boolean);
    expect(rects).toEqual(['#ffcf5a', '#2f2542']);
    expect(g.calls.filter(c => c[0] === 'fillRect')).toHaveLength(2);
    expect(g.calls.filter(c => c[0] === 'strokeRect')).toHaveLength(1);
    const words = g.calls.filter(c => c[0] === 'fillText');
    expect(words.map(c => c[1])).toEqual(['A task', 'Control', 'Lessons 1 to 5', 'Sensing', 'Lessons 6 to 8', 'needed']);
    for (const w of words) expect(w[4]).toBeLessThanOrEqual(240);
  });
});
