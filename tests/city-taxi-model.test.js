import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { wheelAngle, steerAngle, WHEEL_RADIUS, WHEELBASE, KIT_FIT } from '../games/city/taxi-model.js';
import { createTaxiMaker, TAXI_SCALE } from '../games/city/scene-taxi.js';
import { glbJson, fakeKit, fakeDocument } from './city-kit-fixture.js';

describe('the kit taxi', () => {
  const nodes = Object.fromEntries(glbJson('taxi').nodes.map((n) => [n.name, n]));
  it('has wheel radius and wheelbase of the model times the fit, tyres resting on the ground', () => {
    const front = nodes['wheel-front-left'].translation, back = nodes['wheel-back-left'].translation;
    expect(front[1]).toBeCloseTo(0.3, 6); // axle at one wheel radius: the tyre touches y = 0
    expect(WHEEL_RADIUS).toBeCloseTo(front[1] * KIT_FIT, 6);
    expect(WHEELBASE).toBeCloseTo((front[2] - back[2]) * KIT_FIT, 6);
  });
  it('is as wide as the box walls.js keeps out of buildings (half width 0.95 m before the scale)', () => {
    expect(0.75 * KIT_FIT).toBeCloseTo(0.95, 1);
  });
});

describe('createTaxiMaker', () => {
  afterEach(() => vi.unstubAllGlobals());
  const make = (tint = null, opts = {}) => { vi.stubGlobal('document', fakeDocument); const maker = createTaxiMaker(fakeKit(), tint, opts); return { maker, taxi: maker.make() }; };
  const meshes = (g) => { const out = []; g.traverse((o) => { if (o.isMesh) out.push(o); }); return out; };
  it('is a body, four wheels, one brake lamp mesh and the flat shadow, scaled to the scene', () => {
    const { taxi } = make();
    expect(meshes(taxi)).toHaveLength(7);
    expect(taxi.scale.x).toBe(TAXI_SCALE);
    expect(meshes(taxi).filter((m) => m.userData.flat)).toHaveLength(1);
  });
  it('spins all four wheels and steers only the front pair', () => {
    const { maker, taxi } = make();
    maker.setPose(10, 0.05);
    const wheels = [];
    taxi.traverse((o) => { if (o.isMesh && o.parent.parent?.parent) wheels.push(o); });
    const spun = wheels.filter((m) => m.parent.rotation.x === wheelAngle(10));
    expect(spun).toHaveLength(4);
    const steered = wheels.filter((m) => m.parent.parent.rotation.y === steerAngle(0.05));
    expect(steered).toHaveLength(2);
    expect(steered.every((m) => m.parent.parent.position.z > 0)).toBe(true);
  });
  it('lights the brake lamps only while braking', () => {
    const { maker, taxi } = make();
    const lamp = meshes(taxi).find((m) => m.material.isMeshBasicMaterial && !m.userData.flat);
    const off = lamp.material.color.getHex();
    maker.setBraking(true); expect(lamp.material.color.getHex()).not.toBe(off);
    maker.setBraking(false); expect(lamp.material.color.getHex()).toBe(off);
  });
  it('paints a tinted second car apart from the first without changing it', () => {
    const a = make().taxi, b = make({ body: '#E8589C' }).taxi;
    const body = (t) => meshes(t).find((m) => m.geometry.type === 'BoxGeometry' && m.material.isMeshStandardMaterial);
    expect(body(a).material.color.getHex()).toBe(0xffffff);
    expect(body(b).material.color.getHex()).toBe(0xe8589c);
  });
});

describe('record-mode determinism', () => {
  it('the taxi, drive, camera clip and tag modules never read the clock or a random number', () => {
    for (const f of ['taxi-model.js', 'scene-taxi.js', 'drive.js', 'scene-math.js', 'events.js']) {
      expect(readFileSync(new URL('../games/city/' + f, import.meta.url), 'utf8'), f).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    }
  });
});

describe('heights come from the one road height', () => {
  const src = (f) => readFileSync(new URL('../games/city/' + f, import.meta.url), 'utf8');
  it('the tyres rest on the road, and the shadow sits above the lane marks', async () => {
    const { ROAD_Y, MARK_Y } = await import('../games/city/scene-math.js');
    const { TAXI_Y, SHADOW_Y } = await import('../games/city/scene-taxi.js');
    expect(TAXI_Y).toBe(ROAD_Y);
    expect(MARK_Y).toBeGreaterThan(ROAD_Y);
    expect(SHADOW_Y).toBeGreaterThan(MARK_Y);
  });
});

describe('the contact shadow is made once per maker', () => {
  it('builds its texture once and frees it on dispose', () => {
    const s = readFileSync(new URL('../games/city/scene-taxi.js', import.meta.url), 'utf8');
    expect(s.match(/new THREE\.CanvasTexture/g)).toHaveLength(1);
    expect(s).toMatch(/shadowMat\.map\.dispose\(\)/);
  });
});

describe('the street surfaces use the same heights', () => {
  it('street-model road and mark heights are ROAD_Y and MARK_Y, and the shadow clears the crossings', async () => {
    const { ROAD_Y, MARK_Y } = await import('../games/city/scene-math.js');
    const { Y_ROAD, Y_MARK, Y_CROSS } = await import('../games/city/street-model.js');
    const { SHADOW_Y } = await import('../games/city/scene-taxi.js');
    expect([Y_ROAD, Y_MARK]).toEqual([ROAD_Y, MARK_Y]);
    expect(SHADOW_Y).toBeGreaterThan(Y_CROSS);
  });
});
