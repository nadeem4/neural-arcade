import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const jsUnder = dir => readdirSync(join(root, dir), { withFileTypes: true, recursive: true })
  .filter(e => e.isFile() && e.name.endsWith('.js'))
  .map(e => join(e.parentPath, e.name));

describe('worlds', () => {
  it('a lesson reaches its world only through index.js and rooms.js', async () => {
    const lessons = jsUnder('concepts');
    const reach = /(?:from|import\()\s*['"]([^'"]*\/worlds\/[^'"]*)['"]/g;
    const bad = lessons.flatMap(f => [...readFileSync(f, 'utf8').matchAll(reach)]
      .filter(m => !/\/worlds\/[^/]+\/(index|rooms)\.js$/.test(m[1])).map(m => `${relative(root, f)} imports ${m[1]}`));
    expect(bad).toEqual([]);

    expect(readFileSync(join(root, 'worlds/temple/rooms.js'), 'utf8')).not.toMatch(/\bimport\b/);
    const { ROOMS } = await import('../worlds/temple/rooms.js');
    const grids = Object.entries(ROOMS).filter(([, r]) => r.rows).map(([name, r]) => [name, r.rows.map(row => `'${row}'`).join(', ')]);
    expect(grids.length).toBeGreaterThan(0);
    const dup = [...lessons, ...jsUnder('games')].flatMap(f => {
      const text = readFileSync(f, 'utf8');
      return grids.filter(([, g]) => text.includes(g)).map(([name]) => `${relative(root, f)} holds the ${name} map`);
    });
    expect(dup).toEqual([]);
  });
});
