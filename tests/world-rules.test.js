import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const jsUnder = dir => readdirSync(join(root, dir), { withFileTypes: true, recursive: true })
  .filter(e => e.isFile() && e.name.endsWith('.js'))
  .map(e => join(e.parentPath, e.name));

describe('worlds', () => {
  afterEach(() => vi.unstubAllGlobals());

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

  it("every room's view has the stage's methods", async () => {
    const ctx = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) });
    const fakeCanvas = () => ({ after() {}, getContext: () => ctx, clientWidth: 400, clientHeight: 300, width: 0, height: 0, style: {}, setAttribute() {}, addEventListener() {}, removeEventListener() {}, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }) });
    vi.stubGlobal('document', { createElement: fakeCanvas, addEventListener() {}, hidden: false });
    vi.stubGlobal('Image', class { set src(v) { this.onload?.(); } });
    vi.stubGlobal('IntersectionObserver', class { observe() {} });
    vi.stubGlobal('ResizeObserver', class { observe() {} });
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {} }));
    vi.stubGlobal('requestAnimationFrame', () => 0);
    vi.stubGlobal('cancelAnimationFrame', () => {});
    vi.stubGlobal('devicePixelRatio', 1);
    const { ROOMS } = await import('../worlds/temple/rooms.js');
    const { VIEWS } = await import('../worlds/temple/index.js');
    for (const [name, room] of Object.entries(ROOMS)) {
      const view = VIEWS[room.view](room, undefined, 2)(fakeCanvas(), fakeCanvas());
      for (const fn of ['resize', 'setPad', 'setFlat', 'wait', 'reset']) expect(view[fn], `${name} view ${fn}`).toBeTypeOf('function');
      if (room.view !== 'map') expect(view.turn(0.3), `${name} view turn`).toBeTypeOf('number');
      expect(() => { view.setFlat(true); view.setPad(0, 0, 0); view.reset(); }, name).not.toThrow();
    }
    const grid = (stop, gl) => VIEWS.grid(ROOMS.chamber, undefined, stop)(fakeCanvas(), gl);
    expect(grid(2, { ...fakeCanvas(), getContext: () => null }).turn, 'no WebGL 2').toBeUndefined();
    expect(grid(undefined, fakeCanvas()).turn, 'no stop, so no 3D room').toBeUndefined();
    expect(VIEWS.chests(ROOMS['chest-room'], undefined, 1)(fakeCanvas(), { ...fakeCanvas(), getContext: () => null }).turn, 'chests, no WebGL 2').toBeUndefined();
    expect(VIEWS.corridor(ROOMS.corridor, undefined, 0)(fakeCanvas(), { ...fakeCanvas(), getContext: () => null }).turn, 'corridor, no WebGL 2').toBeUndefined();
  });

  it("the outpost's view has the stage's methods", async () => {
    vi.stubGlobal('devicePixelRatio', 1);
    const { makeView } = await import('../worlds/outpost/view.js');
    const calls = [];
    const scene = { attach: () => calls.push('attach'), resize: () => calls.push('resize'), setPad: () => calls.push('pad'), setBoard() {} };
    const view = makeView({ setAttribute() {}, getContext: () => ({}), addEventListener() {}, clientWidth: 1, clientHeight: 1 }, {}, scene, 'alt');
    for (const fn of ['resize', 'setPad', 'setFlat', 'wait', 'reset']) expect(view[fn], fn).toBeTypeOf('function');
    expect(Object.keys(view)).toEqual(expect.arrayContaining(['onTap', 'onLand']));
    expect(calls).toEqual(['attach', 'resize']);
  });

  it('the lab and the world index import neither three nor the stage', () => {
    for (const f of ['lab.js', 'index.js']) expect(readFileSync(join(root, 'worlds/outpost', f), 'utf8'), f).not.toMatch(/^import .*(three'|three\/|assets\/stage)/m);
  });

  it('the top-down board and the arm are pure maths: board.js and arm.js import neither three nor the stage', () => {
    for (const f of ['board.js', 'arm.js']) expect(readFileSync(join(root, 'worlds/outpost', f), 'utf8'), f).not.toMatch(/^import .*(three|assets\/stage)/m);
  });

  it('colours and fonts live in a world or a stylesheet', () => {
    const literal = /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|font-family|fontFamily|\.font\s*=|\b(?:monospace|sans-serif|serif)\b/;
    const files = [...jsUnder('concepts'), ...jsUnder('assets/stage'), ...readdirSync(join(root, 'games/maze')).filter(n => n.endsWith('.js')).map(n => join(root, 'games/maze', n))];
    const bad = files.map(f => relative(root, f).split(sep).join('/'))
      .flatMap(f => readFileSync(join(root, f), 'utf8').split('\n').flatMap((l, i) => (literal.test(l) ? [`${f}:${i + 1}`] : [])));
    expect(bad).toEqual([]);
  });
});
