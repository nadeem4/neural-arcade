import { describe, it, expect, vi, afterEach } from 'vitest';
import { existsSync } from 'node:fs';
import { STOPS } from '../worlds/outpost/index.js';
import * as THREE from 'three';
import { STATIONS, modelsOf, CART_MODEL } from '../worlds/outpost/stations.js';
import { cartShapes } from '../worlds/outpost/robot-view.js';

const kit = name => new URL(`../worlds/outpost/art/kit/${name}`, import.meta.url);

describe('the outpost stations', () => {
  it('has scenery for every stop, and every model it names is a file in the kit', () => {
    expect(STATIONS).toHaveLength(STOPS.length);
    STOPS.forEach((_, stop) => {
      for (const name of modelsOf(stop)) expect(existsSync(kit(`${name}.glb`)), `${name} at stop ${stop}`).toBe(true);
    });
    expect(modelsOf(0)).toContain('landingpad_large');
    expect(modelsOf(0)).toContain('lights');
    expect(modelsOf(6)).toEqual(['terrain_low', 'cargo_A_packed']);
    expect(modelsOf(3)).toContain('cargo_A_packed');
    expect(existsSync(kit('atlas.png')) && existsSync(kit('LICENSE-kaykit.txt'))).toBe(true);
  });
});

describe('mount', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); vi.doUnmock('../worlds/outpost/play.js'); });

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

describe('play', () => {
  const gate = () => { let go, fail; const p = new Promise((a, b) => { go = a; fail = b; }); return { p, go, fail }; };
  const start = async (files, opts) => {
    const world = {}, handlers = {}, tops = [], L = { alt: 'a', ready: vi.fn(), tick() {}, chips: () => ['', ''], build: () => ({ OPEN: { sync() {} }, STEPS: [] }) }, say = { textContent: '', innerHTML: '' };
    const loadMujoco = vi.fn(() => files.at(-1).p);
    vi.doMock('../worlds/outpost/mujoco.js', () => ({ loadMujoco }));
    vi.doMock('../worlds/outpost/scene.js', () => ({ makeScene: () => ({ files: (opts ? files : files.slice(0, -1)).map(f => f.p), build() {}, box: () => ({}), attach() {}, setYard() {}, show() {}, top: (...a) => tops.push(a) }) }));
    vi.doMock('../worlds/outpost/view.js', () => ({ makeView: () => ({}) }));
    vi.doMock('../assets/stage/stage.js', async importOriginal => ({ seg: (await importOriginal()).seg, float() {}, mountStage: (r, b, w) => Object.assign(world, w) }));
    vi.stubGlobal('document', { body: { dataset: { lesson: 'body-in-the-world' } }, addEventListener() {} });
    vi.stubGlobal('IntersectionObserver', class { observe() {} });
    vi.stubGlobal('addEventListener', (ev, fn) => { handlers[ev] = fn; });
    vi.stubGlobal('requestAnimationFrame', () => 0);
    vi.stubGlobal('location', { search: '' });
    const { play } = await import('../worlds/outpost/play.js');
    let kit;
    const ld = { dataset: {} };
    play({ querySelector: sel => (sel === '.st-ld-say' ? say : sel === '.st-ld' ? ld : null), addEventListener() {} }, k => { kit = k; return L; }, opts);
    return { world, L, say, kit, handlers, loadMujoco, ld, tops };
  };
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); vi.doUnmock('../worlds/outpost/mujoco.js'); vi.doUnmock('../worlds/outpost/scene.js'); vi.doUnmock('../worlds/outpost/view.js'); vi.doUnmock('../assets/stage/stage.js'); });

  it('with WebGL 2, the world reports each file to the loader and settles when the last one is in', async () => {
    const files = [gate(), gate(), gate()], seen = [];
    const { world, L } = await start(files);
    let settled = false;
    const done = world.loaded((d, t) => seen.push([d, t])).then(() => { settled = true; });
    files[1].go(); await Promise.resolve(); await Promise.resolve();
    expect(seen).toEqual([[1, 3]]);
    files[0].go(); await Promise.resolve(); await Promise.resolve();
    expect(seen).toEqual([[1, 3], [2, 3]]);
    expect([settled, L.ready.mock.calls.length]).toEqual([false, 0]);
    files[2].go(); await done;
    expect(seen.at(-1)).toEqual([3, 3]);
    expect([settled, L.ready.mock.calls.length]).toEqual([true, 1]);
  });

  it('with physics off, MuJoCo is never requested, the loader counts only the scene files and does not say it is starting the simulator', async () => {
    const files = [gate(), gate()];
    const { world, loadMujoco, ld, kit } = await start(files, { physics: false });
    const seen = [];
    world.loaded((d, t) => seen.push([d, t]));
    files[0].go(); await Promise.resolve(); await Promise.resolve();
    expect(seen).toEqual([[1, 2]]);
    expect(loadMujoco).not.toHaveBeenCalled();
    expect(kit.makeSim).toBeUndefined();
    expect(JSON.parse(ld.dataset.says)).toEqual(['Unpacking the crate.', 'Laying the ground.']);
  });

  it('keeps the loader up with a reload link when a file fails, and does not reject', async () => {
    const files = [gate(), gate()];
    const { world, L, say } = await start(files);
    const out = vi.fn();
    world.loaded(() => {}).then(out, out);
    files[0].fail(new Error('404')); files[1].go();
    await new Promise(r => setTimeout(r, 10));
    expect(say.innerHTML).toContain('<a href="">Reload the page</a>');
    expect([out.mock.calls.length, L.ready.mock.calls.length]).toEqual([0, 0]);
  });

  it('kit.top puts the robot on the board unless it is given the cart', async () => {
    const { kit, tops } = await start([gate()]);
    kit.top(1, 2, .5); kit.top(3, 1, 0, 'cart');
    expect(tops).toEqual([[1, 2, .5, 'robot'], [3, 1, 0, 'cart']]);
  });

  it('kit.dial writes a labelled range input with the given limits and value', async () => {
    const { kit } = await start([gate()]);
    const html = kit.dial('kp', 'Push back strength: 8', 0, 60, 1, 8);
    expect(html).toContain('<label class="st-line" for="kp">Push back strength: 8</label>');
    expect(html).toMatch(/<input id="kp" type="range" min="0" max="60" step="1" value="8"/);
  });

  it('kit.plot draws one polyline for each line, gold for the line marked gold, with the axis words', async () => {
    const { kit } = await start([gate()]);
    const svg = kit.plot({ lines: [{ pts: [[0, 0], [1, .5]] }, { pts: [[0, 1], [1, 0]], gold: true }], x: [0, 1], y: [0, 1], xl: 'rounds', yl: 'error' });
    expect(svg.match(/<polyline/g)).toHaveLength(2);
    expect(svg.match(/class="st-goldline"/g)).toHaveLength(1);
    expect(svg).toContain('aria-label="error against rounds"');
    expect(svg).toContain('points="34.0,146.0 412.0,78.0"');
  });

  it('kit.plot writes a line label at the end of the line, and nothing for a line without one', async () => {
    const { kit } = await start([gate()]);
    const svg = kit.plot({ lines: [{ pts: [[0, 0], [1, .5]], label: '120 ms' }, { pts: [[0, 1], [1, 0]] }], x: [0, 1], y: [0, 1], xl: 'seconds', yl: 'lean' });
    expect(svg).toContain('<text x="412.0" y="73.0" text-anchor="end">120 ms</text>');
    expect(svg.match(/text-anchor="end"/g)).toHaveLength(2);
  });

  it('kit.plot puts the label of a line marked below under its end, so two lines that meet keep both words', async () => {
    const { kit } = await start([gate()]);
    const svg = kit.plot({ lines: [{ pts: [[0, 0], [1, .5]], label: 'Lab', below: true }], x: [0, 1], y: [0, 1], xl: 'seconds', yl: 'lean' });
    expect(svg).toContain('<text x="412.0" y="92.0" text-anchor="end">Lab</text>');
  });

  it('kit.seg wraps buttons in a labelled group', async () => {
    const { kit } = await start([gate()]);
    expect(kit.seg('Motor force', '<button>a</button>')).toBe('<div class="st-seg" role="group" aria-label="Motor force"><button>a</button></div>');
  });

  it('draws no pad of its own: with no hold button on the stage the arrow keys do nothing', async () => {
    const { kit, handlers } = await start([gate()]);
    kit.onHold = vi.fn();
    const key = { key: 'ArrowRight', repeat: false, preventDefault: vi.fn() };
    handlers.keydown(key);
    expect(kit.onHold).not.toHaveBeenCalled();
    expect(key.preventDefault).not.toHaveBeenCalled();
  });
});

describe('the cart', () => {
  const truck = () => new THREE.Group().add(new THREE.Mesh(new THREE.BoxGeometry(4, 3, 8).translate(0, 5, 0), new THREE.MeshBasicMaterial()));

  it('is the kit truck scaled to a metre long, sitting on the floor, in the material it is given', () => {
    const mat = new THREE.MeshBasicMaterial(), cart = cartShapes(truck(), mat), box = new THREE.Box3().setFromObject(cart), size = box.getSize(new THREE.Vector3());
    expect(size.x).toBeCloseTo(1, 5);
    expect(size.z).toBeLessThan(size.x);
    expect(box.min.y).toBeCloseTo(0, 5);
    cart.traverse(m => { if (m.isMesh) expect(m.material).toBe(mat); });
  });

  it('leaves the truck it was given untouched, so the robot lesson can still place it', () => {
    const t = truck();
    cartShapes(t, new THREE.MeshBasicMaterial());
    expect(new THREE.Box3().setFromObject(t).getSize(new THREE.Vector3()).x).toBeCloseTo(4, 5);
  });

  it('is loaded from the kit for lesson 28, and the truck is a file in it', () => {
    expect(existsSync(kit(`${CART_MODEL}.glb`))).toBe(true);
  });
});
