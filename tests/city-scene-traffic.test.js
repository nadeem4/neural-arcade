import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadWorld } from '../games/city/sim.js';
import { createTraffic, trafficTier, newPoses, taxiOf } from '../games/city/traffic.js';
import { createTrafficLayer, CAR_SCALE } from '../games/city/scene-traffic.js';
import { createFallbackStage } from '../games/city/stage.js';
import { fakeKit } from './city-kit-fixture.js';

const CITY = JSON.parse(readFileSync(new URL('../games/city/chicago.json', import.meta.url), 'utf8'));
const world = loadWorld(CITY);
const make = (phone, count) => {
  const tier = trafficTier({ phone });
  const layer = createTrafficLayer({ tier, kit: fakeKit() });
  const traffic = createTraffic(world, { seed: 3, count: count ?? tier.count, cellM: CITY.cellM });
  return { tier, layer, traffic };
};

describe('traffic layer: draw calls and instances', () => {
  it('desktop draws four car types and three lamp meshes, and every car is in exactly one type', () => {
    const { layer, traffic } = make(false);
    layer.begin(traffic);
    expect(layer.drawCalls).toBe(7);
    expect(layer.instances).toBe(90);
    const [bodies, lamps] = [layer.group.children.slice(0, 4), layer.group.children.slice(4)];
    expect(bodies.reduce((n, m) => n + m.count, 0)).toBe(90);
    expect(bodies.every((m) => m.isInstancedMesh && m.count > 0)).toBe(true);
    expect(lamps.every((m) => m.isInstancedMesh && m.count === 90)).toBe(true);
    expect(new Set(bodies.map((m) => m.material)).size).toBe(1);
    layer.dispose();
  });
  it('phone draws one instanced mesh, fewer cars and no lamps', () => {
    const { layer, traffic } = make(true);
    layer.begin(traffic);
    expect(layer.drawCalls).toBe(1);
    expect(layer.instances).toBe(16);
    expect(layer.group.children).toHaveLength(1);
    layer.dispose();
  });
  it('startTrip builds the cars from a trip\'s events, with the tier\'s car count', () => {
    const tier = trafficTier({ phone: false });
    const layer = createTrafficLayer({ tier, kit: fakeKit() });
    layer.startTrip(world, CITY.cellM, { steps: [{ red: false, wrong: false, from: 1000, cell: 1000 }] });
    expect(layer.instances).toBe(90);
    expect(layer.group.visible).toBe(true);
    layer.update(2.5);
    layer.dispose();
  });
  it('is hidden until a trip begins and after it stops', () => {
    const { layer, traffic } = make(false);
    expect(layer.group.visible).toBe(false);
    layer.begin(traffic); expect(layer.group.visible).toBe(true);
    layer.stop(); expect(layer.group.visible).toBe(false);
    layer.dispose();
  });
});

describe('traffic layer: per frame', () => {
  it('writes each car at its pose, scaled like the taxi, and gives the same frame twice', () => {
    const { layer, traffic } = make(false);
    layer.begin(traffic);
    layer.update(5.3);
    const bodies = layer.group.children.slice(0, 4), snap = () => bodies.map((m) => Array.from(m.instanceMatrix.array));
    const first = snap();
    const placed = [];
    for (const [k, m] of bodies.entries()) for (let s = 0; s < m.count; s++) placed.push(first[k].slice(s * 16, s * 16 + 16));
    expect(placed).toHaveLength(traffic.count);
    const p = newPoses(traffic.count); traffic.posesAt(5.3, p);
    const near = (m) => p.x.some((x, i) => Math.abs(x - m[12]) < 1e-3 && Math.abs(p.z[i] - m[14]) < 1e-3);
    for (const m of placed) {
      expect(near(m)).toBe(true);
      expect(Math.hypot(m[0], m[2])).toBeCloseTo(CAR_SCALE, 4);
      expect(m[13]).toBeGreaterThan(0);
    }
    layer.update(9.1); layer.update(5.3);
    expect(snap()).toEqual(first);
    layer.dispose();
  });
  it('tail lamps are brighter on a braking car than a moving one', () => {
    const { layer, traffic } = make(false);
    layer.begin(traffic);
    let lo = Infinity, hi = -Infinity;
    for (let f = 0; f < 30; f += 0.5) { layer.update(f); const tails = layer.group.children[5].instanceColor.array; for (let i = 0; i < traffic.count; i++) { lo = Math.min(lo, tails[i * 3]); hi = Math.max(hi, tails[i * 3]); } }
    expect(hi).toBeGreaterThan(lo);
    layer.dispose();
  });
  it('puts head lamps ahead of each car and tail lamps behind it', () => {
    const { layer, traffic } = make(false);
    layer.begin(traffic); layer.update(5.3);
    const [heads, tails] = [layer.group.children[4], layer.group.children[5]];
    const p = newPoses(traffic.count); traffic.posesAt(5.3, p);
    const ahead = (m, i) => (m.instanceMatrix.array[i * 16 + 12] - p.x[i]) * Math.sin(p.h[i]) + (m.instanceMatrix.array[i * 16 + 14] - p.z[i]) * Math.cos(p.h[i]);
    for (let i = 0; i < traffic.count; i++) { expect(ahead(heads, i)).toBeGreaterThan(1); expect(ahead(tails, i)).toBeLessThan(-1); }
    layer.dispose();
  });
  it('gives the same types for the same seed, and not all alike', () => {
    const counts = (r) => { r.layer.begin(r.traffic); return r.layer.group.children.slice(0, 4).map((m) => m.count); };
    const a = make(false), b = make(false);
    const ca = counts(a);
    expect(ca).toEqual(counts(b));
    expect(ca.filter((n) => n > 0).length).toBeGreaterThan(1);
    a.layer.dispose(); b.layer.dispose();
  });
  it('honks at most once a frame, and drops honks more than a tick old', () => {
    const w = loadWorld({ cols: 12, rows: 1, cellM: 12, lightPeriod: 8, kind: ['r'.repeat(12)], oneway: ['.'.repeat(12)], signals: [], pickup: [0, 0], dropoff: [11, 0] });
    const mk = () => {
      const layer = createTrafficLayer({ tier: trafficTier({ phone: false }), kit: fakeKit() });
      layer.begin(createTraffic(w, { seed: 2, count: 8, cellM: 12, taxi: taxiOf({ steps: [{ red: false, wrong: true, from: 5, cell: 4 }, { red: false, wrong: true, from: 4, cell: 3 }] }) }));
      return layer;
    };
    const layer = mk();
    let total = 0;
    for (let f = 0; f < 6; f += 0.25) { let calls = 0; layer.update(f, () => { calls++; }); expect(calls).toBeLessThanOrEqual(1); total += calls; }
    expect(total).toBeGreaterThan(0);
    layer.dispose();
    const late = mk(); // a background tab: the clock jumps far past the honks
    late.update(0, () => {});
    let stale = 0; late.update(40, () => { stale++; });
    expect(stale).toBe(0);
    late.dispose();
  });
});

describe('the no-WebGL fallback is unchanged by traffic', () => {
  it('still plays a trip to its end with no traffic', () => {
    const stage = createFallbackStage(null, 'x');
    let done = 0; stage.playTrip({ onDone: () => done++ });
    expect(done).toBe(1);
    expect(stage.ready).toBe(false);
  });
});
