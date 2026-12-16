import { describe, it, expect } from 'vitest';
import { treesToHide, clampDistance, domeRadius, cameraFar, chaseForAspect, CHASE } from '../games/city/scene-math.js';
import { sunPlacement } from '../games/city/sky.js';
import { foldTag } from '../games/city/events.js';
import { meterText } from '../games/city/meter.js';

describe('treesToHide', () => {
  it('fills the array it is given and returns it, so a frame allocates nothing', () => {
    const out = [99, 98, 97];
    const got = treesToHide(new Float32Array([0, 0, 0, 100, 0, 100]), [0, 5], [200, -200], 15, 6, out);
    expect(got).toBe(out);
    expect(out).toEqual([0]);
  });
  // xyz triples; only x and z matter
  const pos = new Float32Array([0, 0, 0, 100, 0, 100, 50, 0, 3, 10, 0, 10]);
  it('hides trees within 15 m of the camera', () => {
    expect(treesToHide(pos, [0, 5], [200, -200])).toContain(0);
    expect(treesToHide(pos, [0, 5], [200, -200])).not.toContain(1);
  });
  it('hides trees near the line from camera to taxi', () => {
    const hide = treesToHide(pos, [0, 0], [100, 0]);
    expect(hide).toContain(2); // 3 m off the line
    expect(hide).not.toContain(1); // far off the line
  });
  it('does not hide trees behind the taxi or behind the camera', () => {
    const hide = treesToHide(new Float32Array([150, 0, 0, -60, 0, 0]), [0, 0], [100, 0]);
    expect(hide).toEqual([]);
  });
});

describe('foldTag', () => {
  it('counts the same tag on consecutive steps', () => {
    const a = foldTag(null, { text: '-20 park tile', kind: 'fine' }, 3);
    const b = foldTag(a, { text: '-20 park tile', kind: 'fine' }, 4, true);
    expect(a.count).toBe(1);
    expect(b.count).toBe(2);
    expect(b.label).toBe('-20 park tile ×2');
    expect(a.label).toBe('-20 park tile');
  });
  it('starts again for a different tag, or when the earlier bubble is gone', () => {
    const a = foldTag(null, { text: 'x', kind: 'fine' }, 3);
    expect(foldTag(a, { text: 'y', kind: 'fine' }, 4, true).count).toBe(1);
    expect(foldTag(a, { text: 'x', kind: 'fine' }, 4, false).count).toBe(1);
  });
  it('folds into a live bubble of the same words however many steps later (alternating offences)', () => {
    let run = foldTag(null, { text: 'x', kind: 'fine' }, 3);
    run = foldTag(run, { text: 'x', kind: 'fine' }, 9, true);
    run = foldTag(run, { text: 'x', kind: 'fine' }, 20, true);
    expect(run.count).toBe(3);
    expect(run.label).toBe('x ×3');
  });
  it('the counts per label over a trip add up to the offences', async () => {
    const { readFileSync } = await import('node:fs');
    const { loadWorld } = await import('../games/city/sim.js');
    const { tripEvents, tagsFor } = await import('../games/city/events.js');
    const read = (f) => JSON.parse(readFileSync(new URL('../games/city/' + f, import.meta.url), 'utf8'));
    const world = loadWorld(read('chicago.json')), c = read('story.json').cards.find((x) => x.id === 'speed');
    const events = tripEvents(world, c.rewards, c.route);
    const bubbles = {}, done = [];
    events.steps.forEach((s, i) => { for (const tg of tagsFor(s, c.rewards).filter((x) => x.kind === 'fine')) { const prev = bubbles[tg.text]; const run = foldTag(prev, tg, i, !!prev); if (run.count === 1 && prev) done.push(prev); bubbles[tg.text] = run; } });
    const total = {}; for (const r of [...done, ...Object.values(bubbles)]) total[r.text] = (total[r.text] ?? 0) + r.count;
    expect(total['footpath: free'] ?? total['−' + c.rewards.off + ' footpath']).toBe(c.analysis.offTiles);
  });
});

describe('meterText', () => {
  it('rounds to whole numbers with a real minus sign and a plus for gains', () => {
    expect(meterText(-23.9)).toBe('−24');
    expect(meterText(-20.6)).toBe('−21');
    expect(meterText(12.4)).toBe('+12');
    expect(meterText(0)).toBe('0');
    expect(meterText(-0.2)).toBe('0');
  });
});

describe('sunPlacement', () => {
  const base = { radius: 1000, cx: 500, cz: 500, mapSize: 2048 };
  const map = sunPlacement({ ...base, chase: false }), chase = sunPlacement({ ...base, chase: true, x: 800, z: 300 });
  const dir = (p) => { const v = p.position.map((a, i) => a - p.target[i]); const l = Math.hypot(...v); return v.map((a) => a / l); };
  it('lights map and chase from the same direction', () => {
    dir(map).forEach((a, i) => expect(a).toBeCloseTo(dir(chase)[i], 6));
  });
  it('covers the city on the map and a patch around the taxi in the chase', () => {
    expect(map.half).toBe(1000);
    expect(chase.half).toBeLessThan(map.half);
    expect(Math.hypot(chase.target[0] - 800, chase.target[2] - 300)).toBeLessThan(2 * chase.half / 2048);
    expect(map.target[0]).toBeCloseTo(500, 0);
  });
  it('moves the light target in whole shadow texels along the light\'s own axes, so shadow edges do not crawl as the taxi moves', () => {
    const texel = (2 * chase.half) / 2048, d = [Math.cos(0.38), Math.sin(0.38), 0];
    const right = [0, 0, -1]; // the sun is due south-north, so the light's right is -z and its up is d x right
    const upAxis = [d[1] * right[2] - d[2] * right[1], d[2] * right[0] - d[0] * right[2], d[0] * right[1] - d[1] * right[0]];
    const along = (p, a) => p.target[0] * a[0] + p.target[1] * a[1] + p.target[2] * a[2];
    for (const [x, z] of [[800, 300], [800.07, 300.03], [803.3, 291.9]]) {
      const p = sunPlacement({ ...base, chase: true, x, z });
      for (const a of [right, upAxis]) { const n = along(p, a) / texel; expect(Math.abs(n - Math.round(n))).toBeLessThan(1e-4); }
    }
  });
  it('eases the box between the map and the chase, so a fraction is a box in between', () => {
    const mid = sunPlacement({ ...base, chase: 0.5, x: 800, z: 300 });
    expect(mid.half).toBeCloseTo((map.half + chase.half) / 2, 6);
    expect(mid.far).toBeCloseTo((map.far + chase.far) / 2, 6);
  });
});

describe('camera far plane', () => {
  it('covers the farthest orbit camera plus the sky dome radius', () => {
    const r = 1000;
    expect(cameraFar(r)).toBeGreaterThan(clampDistance(Infinity, r) + domeRadius(r));
  });
});

describe('chaseForAspect (RF6: a portrait phone keeps the taxi smaller and clear of the bottom bar)', () => {
  it('leaves the desktop and landscape chase as it was', () => {
    expect(chaseForAspect(16 / 9)).toEqual(CHASE);
    expect(chaseForAspect(1)).toEqual(CHASE);
  });
  it('pulls back and up on a portrait screen, never past 1.4 times, and keeps the look-ahead', () => {
    const p = chaseForAspect(360 / 640);
    expect(p.back).toBeGreaterThan(CHASE.back * 1.2);
    expect(p.up).toBeGreaterThan(CHASE.up * 1.2);
    expect(p.ahead).toBe(CHASE.ahead);
    expect(chaseForAspect(0.2).back).toBeLessThanOrEqual(CHASE.back * 1.4 + 1e-9);
  });
  it('grows as the screen gets narrower', () => {
    expect(chaseForAspect(0.5).back).toBeGreaterThan(chaseForAspect(0.8).back);
  });
});
