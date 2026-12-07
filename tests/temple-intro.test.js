import { describe, it, expect } from 'vitest';
import { introAt, introLength } from '../worlds/temple/map/intro.js';
import { LAYOUT } from '../worlds/temple/map/layout.js';
import { STOPS } from '../worlds/temple/stops.js';

const OPENING = 'One explorer goes down through ten rooms. Each room teaches one more way to learn from reward.';
const CLOSING = ['Now it is your turn.', 'Ten rooms. Pick one, or start at the corridor.'];
const sample = (calm, every = 50) => {
  const out = [];
  for (let ms = 0; ms <= introLength(calm); ms += every) out.push({ ms, ...introAt(ms, calm) });
  return out;
};
const captions = rows => rows.map(r => r.caption).filter((c, i, all) => c && c !== all[i - 1]);

describe('the temple intro', () => {
  it('shows the opening caption, then each of the ten rooms once in order, then the closing card', () => {
    const shown = captions(sample(false)).map(c => [c.title, c.text]);
    expect(shown).toEqual([
      ['The Sunken Temple', OPENING],
      ...LAYOUT.map((s, i) => [STOPS[i], s.beat]),
      CLOSING,
    ]);
  });

  it('has the explorer standing at a room while its caption shows, and lights it on arrival', () => {
    const rows = sample(false);
    LAYOUT.forEach((s, i) => {
      const at = rows.filter(r => r.caption?.title === STOPS[i]);
      expect(at.length, STOPS[i]).toBeGreaterThan(0);
      for (const r of at) {
        expect(r.pos, STOPS[i]).toBe(s.at);
        expect(r.moving).toBe(false);
        expect(r.lit).toBeGreaterThanOrEqual(i + 1);
      }
    });
  });

  it('lights rooms one at a time and never puts one out', () => {
    const lit = sample(false).map(r => r.lit);
    expect(lit[0]).toBe(0);
    expect(lit.at(-1)).toBe(10);
    lit.forEach((n, i) => { if (i) { expect(n).toBeGreaterThanOrEqual(lit[i - 1]); expect(n - lit[i - 1]).toBeLessThanOrEqual(1); } });
  });

  it('answers the same for the same time, whatever was asked before', () => {
    const first = introAt(33333);
    introAt(70000);
    expect(introAt(33333)).toEqual(first);
    expect(introAt(33333, false, {})).toEqual(first);
  });

  it('ends on the closing card over the stairs out, after about eighty seconds', () => {
    const end = introAt(introLength(false) - 1);
    expect([end.caption.title, end.caption.text]).toEqual(CLOSING);
    expect(end.camera).toBe('circle');
    expect(end.stop).toBe(9);
    expect(end.done).toBe(false);
    expect(introAt(introLength(false)).done).toBe(true);
    expect(introLength(false)).toBeGreaterThan(75000);
    expect(introLength(false)).toBeLessThan(85000);
  });

  it('with reduced motion is ten still views with their captions and no walking', () => {
    const rows = sample(true);
    expect(captions(rows).map(c => c.title)).toEqual(['The Sunken Temple', ...STOPS, CLOSING[0]]);
    expect(rows.some(r => r.moving)).toBe(false);
    expect(rows.some(r => r.camera === 'follow')).toBe(false);
  });

  it('never moves the explorer more than one walking step between two frames, so the camera has nothing to chase backwards', () => {
    let prev = introAt(0).pos, worst = 0;
    for (let ms = 1000 / 60; ms <= introLength(false); ms += 1000 / 60) {
      const pos = introAt(ms).pos;
      worst = Math.max(worst, Math.abs(pos - prev));
      prev = pos;
    }
    expect(worst).toBeLessThan(3.2 / 60 * 1.01);
  });
});
