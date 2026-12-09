import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { loadMujoco } from '../worlds/outpost/mujoco.js';

const DIR = '../assets/vendor/mujoco/';
const path = (f) => new URL(DIR + f, import.meta.url);

describe('vendored MuJoCo', () => {
  it('has its three files, the wasm under 6 MB', () => {
    for (const f of ['mujoco.js', 'mujoco.wasm', 'LICENSE-mujoco.txt']) expect(existsSync(path(f))).toBe(true);
    expect(statSync(path('mujoco.wasm')).size).toBeLessThan(6 * 1024 * 1024);
  });
  it('ships its Apache licence', () => {
    expect(readFileSync(path('LICENSE-mujoco.txt'), 'utf8')).toMatch(/Apache License/);
  });
  it('loads in Node and reports version 4.1.0', async () => {
    const mj = await loadMujoco();
    expect(mj.mj_versionString()).toBe('4.1.0');
  });
});
