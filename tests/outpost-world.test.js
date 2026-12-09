import { describe, it, expect, vi, afterEach } from 'vitest';
import { existsSync } from 'node:fs';
import { STOPS } from '../worlds/outpost/index.js';
import { STATIONS, modelsOf } from '../worlds/outpost/stations.js';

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
