import { describe, it, expect, vi, afterEach } from 'vitest';
import { existsSync } from 'node:fs';
import { STOPS } from '../worlds/outpost/index.js';
import { STATIONS, modelsOf } from '../worlds/outpost/stations.js';
import { loadedAfter } from '../worlds/outpost/loading.js';

const kit = name => new URL(`../worlds/outpost/art/kit/${name}`, import.meta.url);

describe('the outpost stations', () => {
  it('has scenery for every stop, and every model it names is a file in the kit', () => {
    expect(STATIONS).toHaveLength(STOPS.length);
    STOPS.forEach((_, stop) => {
      for (const name of modelsOf(stop)) expect(existsSync(kit(`${name}.glb`)), `${name} at stop ${stop}`).toBe(true);
    });
    expect(modelsOf(0)).toContain('landingpad_large');
    expect(modelsOf(0)).toContain('lights');
    expect(modelsOf(6)).toEqual(['terrain_low']);
    expect(existsSync(kit('atlas.png')) && existsSync(kit('LICENSE-kaykit.txt'))).toBe(true);
  });
});

describe('mount', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

  it('says the lesson needs 3D and loads neither three nor the scene when there is no WebGL 2', async () => {
    const loaded = vi.fn(() => ({}));
    vi.doMock('../worlds/outpost/play.js', loaded);
    const box = { innerHTML: '', classList: { remove() {} } };
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
    const { mount } = await import('../worlds/outpost/index.js');
    await mount({ querySelector: sel => (sel === '[data-st="box"]' ? box : null) }, () => ({}));
    expect(box.innerHTML).toContain('This lesson needs 3D, and this browser cannot show it. The write-up below explains the idea.');
    expect(loaded).not.toHaveBeenCalled();
  });
});

describe('loading', () => {
  it('reports each file as it arrives and settles when the last one is in', async () => {
    const gates = [0, 1, 2].map(() => { let go; const p = new Promise(r => { go = r; }); return { p, go }; });
    const seen = [];
    let settled = false;
    const done = loadedAfter(gates.map(g => g.p))((d, t) => seen.push([d, t])).then(() => { settled = true; });
    gates[1].go(); await Promise.resolve(); await Promise.resolve();
    expect(seen).toEqual([[1, 3]]);
    gates[0].go(); gates[2].go(); await done;
    expect(seen).toEqual([[1, 3], [2, 3], [3, 3]]);
    expect(settled).toBe(true);
  });
});
