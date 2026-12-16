import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { CAR_FILES } from '../games/city/car-kit.js';
import { PERSON_FILES, PROP_FILES } from '../games/city/street-kit.js';
import { clampPitch, clampDistance, readColors } from '../games/city/scene-math.js';
import { glbJson } from './city-kit-fixture.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const VENDOR = '../assets/vendor/three/three.module.min.js';

describe('vendored three.js', () => {
  it('is present, pinned to r160 and under 1.5 MB', () => {
    expect(existsSync(new URL(VENDOR, import.meta.url))).toBe(true);
    const src = read(VENDOR);
    expect(src.startsWith('/**\n * @license') || src.includes('REVISION="160"')).toBe(true);
    expect(statSync(new URL(VENDOR, import.meta.url)).size).toBeLessThan(1.5 * 1024 * 1024);
  });
  it('ships its MIT licence', () => {
    expect(read('../assets/vendor/three/LICENSE-three.txt')).toMatch(/MIT/);
  });
  it('no http imports in the page code', () => {
    for (const f of ['scene.js', 'main.js']) expect(read('../games/city/' + f)).not.toMatch(/from\s+['"]https?:|import\(\s*['"]https?:/);
    expect(read('../games/city/index.html')).not.toMatch(/<script[^>]+src="http/);
  });
});

describe('the Kenney Car Kit art', () => {
  it('ships its CC0 licence, and the folder holds only the models the code loads and their texture', () => {
    expect(read('../games/city/art/LICENSE-kenney.txt')).toMatch(/Creative Commons Zero/);
    expect(readdirSync(new URL('../games/city/art/', import.meta.url)).filter((f) => f.endsWith('.glb')).sort()).toEqual(CAR_FILES.map((n) => n + '.glb').sort());
    expect(existsSync(new URL('../games/city/art/Textures/colormap.png', import.meta.url))).toBe(true);
  });
});

describe('the people and props art', () => {
  const art = (p) => new URL('../games/city/art/' + p, import.meta.url);
  it('ships each kit with its CC0 licence and the models the code loads, and no others', () => {
    expect(read('../games/city/art/people/LICENSE-quaternius-modular-characters.txt')).toMatch(/CC0 1\.0/);
    expect(read('../games/city/art/props/LICENSE-kenney-city-kit-roads.txt')).toMatch(/Creative Commons Zero/);
    for (const [dir, files] of [['people', PERSON_FILES], ['props', PROP_FILES]]) {
      expect(readdirSync(art(dir + '/')).filter((f) => f.endsWith('.glb')).sort()).toEqual(files.map((n) => n + '.glb').sort());
    }
    expect(existsSync(art('props/Textures/colormap.png'))).toBe(true);
    expect(readdirSync(art('people/')).sort()).toEqual([...PERSON_FILES.map((n) => n + '.glb'), 'LICENSE-quaternius-modular-characters.txt'].sort());
  });
  it('keeps each person to one coloured mesh and the three clips the loader bakes, under 500 KB', () => {
    for (const n of PERSON_FILES) {
      const j = glbJson('people/' + n);
      expect(j.meshes, n).toHaveLength(1);
      expect(j.meshes[0].primitives, n).toHaveLength(1);
      expect(Object.keys(j.meshes[0].primitives[0].attributes), n).toContain('COLOR_0');
      expect(j.animations.map((a) => a.name).sort(), n).toEqual(['Idle', 'Run_Back', 'Walk']);
      expect(j.meshes[0].extras.parts, n).toEqual(['Body', 'Feet', 'Head', 'Legs']);
      expect(statSync(art('people/' + n + '.glb')).size, n).toBeLessThan(500 * 1024);
    }
  });
});

describe('the sky and ground photos', () => {
  it('sit in art/ with the licence of each source beside them', () => {
    for (const f of ['sky.jpg', 'asphalt.jpg', 'paving.jpg', 'grass.jpg']) expect(existsSync(new URL('../games/city/art/' + f, import.meta.url))).toBe(true);
    expect(read('../games/city/art/LICENSE-polyhaven.txt')).toMatch(/CC0/);
    expect(read('../games/city/art/LICENSE-ambientcg.txt')).toMatch(/CC0|Creative Commons/);
  });
});

describe('camera clamps', () => {
  it('keeps pitch between a low look and straight down', () => {
    expect(clampPitch(-1)).toBeGreaterThan(0.1);
    expect(clampPitch(5)).toBeLessThan(Math.PI / 2);
    expect(clampPitch(0.8)).toBe(0.8);
  });
  it('keeps distance within the city radius multiples', () => {
    expect(clampDistance(1, 100)).toBe(40);
    expect(clampDistance(1000, 100)).toBe(300);
    expect(clampDistance(150, 100)).toBe(150);
  });
});

describe('readColors', () => {
  it('reads tokens with fallbacks', () => {
    const style = { getPropertyValue: (k) => ({ '--stage': ' #101010 ' })[k] ?? '' };
    const c = readColors(style);
    expect(c.sky).toBe('#101010');
    expect(c.road.toLowerCase()).toBe('#7d8086'); // the tint the asphalt photo is drawn with
    expect(c.walk.toLowerCase()).toBe('#bdbcb6');
    expect(c.park.toLowerCase()).toBe('#587f4c');
    expect(c.ground.toLowerCase()).toBe('#aeafaa');
    expect(c.farGround.toLowerCase()).toBe('#7c8a68');
    const grey = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v); };
    const lum = (h) => [1, 3, 5].reduce((s, i) => s + parseInt(h.slice(i, i + 2), 16), 0) / 3;
    // the land beyond the city is clearly darker than the pale city footing, so the city has an edge
    expect(lum(c.farGround)).toBeLessThan(lum(c.ground) - 25);
    for (const k of ['road', 'walk', 'ground']) expect(grey(c[k])).toBeLessThanOrEqual(10); // no pink or brown cast
  });
});

describe('the shader patches', () => {
  it('every three.js chunk that facade.js and ground-tex.js replace is still in the vendored three.js, since a renamed chunk makes the replace do nothing', () => {
    const three = read(VENDOR);
    for (const chunk of ['common', 'begin_vertex', 'color_fragment', 'roughnessmap_fragment', 'metalnessmap_fragment', 'emissivemap_fragment', 'map_fragment']) expect(three, chunk).toContain(`#include <${chunk}>`);
  });
});
