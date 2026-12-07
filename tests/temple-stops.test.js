import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { flatLessons } from '../assets/tracks/model.js';
import { TRACKS } from '../assets/tracks/index.js';
import { STOPS, STOP_LESSONS, stopOf } from '../worlds/temple/stops.js';

const templeIds = TRACKS.filter(t => t.world === 'temple').map(t => t.id);
const live = flatLessons().filter(l => templeIds.includes(l.trackId) && l.status === 'live');

describe('the temple stops', () => {
  it('has ten stops, the arrow chamber seventh between the cavern and the map room', () => {
    expect(STOPS).toHaveLength(10);
    expect(STOP_LESSONS).toHaveLength(10);
    expect(STOPS.slice(5, 8)).toEqual(['The cavern', 'The arrow chamber', 'The map room']);
  });

  it('puts every live lesson of a temple track in exactly one stop, in number order, with no gap', () => {
    expect(live.length).toBeGreaterThan(0);
    const stops = live.map(l => STOP_LESSONS.map(([a, b], i) => (l.n >= a && l.n <= b ? i : -1)).filter(i => i >= 0));
    stops.forEach(s => expect(s).toHaveLength(1));
    const order = stops.map(s => s[0]);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(order).size).toBe(STOPS.length);
    STOP_LESSONS.forEach(([a, b], i) => {
      expect(b).toBeGreaterThanOrEqual(a);
      expect(a).toBe(i === 0 ? 1 : STOP_LESSONS[i - 1][1] + 1);
    });
  });

  it('writes in each lesson page.js the place that stopOf gives', () => {
    for (const l of live) {
      const src = readFileSync(new URL(`../concepts/${l.id}/page.js`, import.meta.url), 'utf8');
      expect(Number(src.match(/\bplace: (\d+)/)[1]), l.id).toBe(stopOf(l.n));
    }
  });
});
