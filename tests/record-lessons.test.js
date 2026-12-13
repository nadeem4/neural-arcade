import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { makeRec, shotIds } from '../record/rec.js';
import { TRIES, GOOD, MEANS, DOOR, PITS, foundIn, f1 } from '../concepts/learning-by-reward/sim.js';
import { cutWalk } from '../concepts/loop/sim.js';
import { introAt, roomBeat } from '../worlds/temple/map/intro.js';
import { CELL, wx, wz, stopBox, lessonFrame, camPos, heroAt } from '../worlds/temple/map/layout.js';
import { buildPages } from '../assets/tracks/build.js';

// A canvas context that records every call. Geometry calls also grow a bounding box of what is drawn.
function fakeCtx(w, h) {
  const calls = [], box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }, texts = [];
  const grow = (x, y) => { box.x0 = Math.min(box.x0, x); box.y0 = Math.min(box.y0, y); box.x1 = Math.max(box.x1, x); box.y1 = Math.max(box.y1, y); };
  const state = { font: '10px sans-serif', textAlign: 'left' };
  const px = () => Number(/(\d+(?:\.\d+)?)px/.exec(state.font)[1]);
  const wide = t => t.length * px() * 0.6;
  const geo = {
    fillRect: (x, y, rw, rh) => { grow(x, y); grow(x + rw, y + rh); },
    strokeRect: (x, y, rw, rh) => { grow(x, y); grow(x + rw, y + rh); },
    roundRect: (x, y, rw, rh) => { grow(x, y); grow(x + rw, y + rh); },
    moveTo: grow, lineTo: grow,
    fillText: (t, x, y) => {
      const tw = wide(t), left = state.textAlign === 'center' ? x - tw / 2 : state.textAlign === 'right' ? x - tw : x;
      grow(left, y - px()); grow(left + tw, y + px() * 0.3); texts.push(t);
    },
  };
  const ctx = new Proxy({}, {
    get: (_, k) => {
      if (k === 'measureText') return t => ({ width: wide(t) });
      if (k in state) return state[k];
      return (...a) => {
        if (['translate', 'rotate', 'scale', 'setTransform'].includes(k)) throw new Error(`${k} would move the box`);
        if (k === 'clearRect') { calls.length = 0; texts.length = 0; return; }
        calls.push(k + JSON.stringify(a.map(v => (typeof v === 'number' ? +v.toFixed(3) : v))));
        geo[k]?.(...a);
      };
    },
    set: (_, k, v) => { state[k] = v; calls.push(`set ${k}=${v}`); return true; },
  });
  return { ctx, calls, box, texts };
}

const hashOf = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0; return h; };
const SIZES = [[1920, 1080], [1080, 1920]];
const FOV = 30;

// Stands in for the stage: records the scene state a frame asks for (the pose, the pad and the camera the stage derives from them) and the overlay drawn over it.
function recorder(w, h, lesson) {
  const f = fakeCtx(w, h), seen = [];
  const rec = makeRec({
    scene: async (pose, pad) => {
      const cam = pose.kind === 'lesson' ? lessonFrame(stopBox(0), w, h, pad, pose.turn ?? 0, FOV) : null;
      seen.push({ pose, pad, cam });
    },
    ctx: f.ctx,
  }, w, h, lesson);
  return { rec, f, seen, last: () => seen.at(-1), stateHash: () => hashOf(JSON.stringify(seen.at(-1))) };
}

async function frames(lesson, shots, size, at) {
  const out = [];
  for (const n of at) {
    const r = recorder(...size, lesson), total = await r.rec.load(shots);
    await r.rec.frame(n < 0 ? total + n : n);
    out.push(r);
  }
  return out;
}
const one = async (lesson, shot, size, at = 0) => (await frames(lesson, [shot], size, [at]))[0];

const REWARD = 'learning-by-reward', LOOP = 'loop';
const LIST = [
  { id: 'room-intro', args: {}, frames: 60, caption: 'The first room.' },
  { id: 'blind-try', args: { try: 1 }, frames: 90, caption: '' },
  { id: 'tries-run', args: { from: 1, to: 10 }, frames: 120, caption: 'Ten tries.' },
  { id: 'learned-walk', args: {}, frames: 90, caption: '' },
];
const cellOf = s => [s % 9, Math.floor(s / 9)];

describe('the shared contract', () => {
  it('load resolves with the total frame count and frame(n) resolves once drawn, across the shots in order', async () => {
    const r = recorder(1920, 1080, REWARD);
    expect(await r.rec.load(LIST)).toBe(60 + 90 + 120 + 90);
    await r.rec.frame(0); const first = r.stateHash();
    await r.rec.frame(60); const second = r.stateHash();
    expect(first).not.toBe(second);
    await expect(r.rec.frame(360)).rejects.toThrow(/outside/);
  });

  it('the same shot list gives identical scene state on two runs, whatever was drawn before', async () => {
    const [a, b, c, d] = [0, 1, 2, 3].map(() => recorder(1920, 1080, REWARD));
    const [total] = await Promise.all([a, b, c, d].map(r => r.rec.load(LIST)));
    const trace = async (r, at) => { const out = []; for (const n of at) { await r.rec.frame(n); out.push(r.stateHash()); } return out; };
    const every = Array.from({ length: total }, (_, n) => n);
    expect(await trace(a, every)).toEqual(await trace(b, every));
    await c.rec.frame(total - 1); await c.rec.frame(14); await d.rec.frame(14);
    expect(c.stateHash()).toBe(d.stateHash());
  });
});

describe('shot names', () => {
  it('each lesson has the shot ids of the contract', () => {
    expect(shotIds(REWARD)).toEqual(['room-intro', 'blind-try', 'tries-run', 'learned-walk']);
    expect(shotIds(LOOP)).toEqual(['room-intro', 'loop-turn', 'lantern-out']);
  });

  it('an unknown shot fails loudly and prints the valid names', async () => {
    const { rec } = recorder(1920, 1080, REWARD);
    await expect(rec.load([{ id: 'loop-turn', args: { turn: 1 }, frames: 30, caption: '' }])).rejects.toThrow(/loop-turn.*room-intro, blind-try, tries-run, learned-walk/);
    await expect(rec.load([{ id: 'blind-try', args: { try: 0 }, frames: 30, caption: '' }])).rejects.toThrow(/try/);
  });
});

describe('the 5% inset', () => {
  const LONG = 'A long caption that has to wrap onto several lines because it says more than one line of a vertical frame can hold, and then some more words to be sure.';
  const SHOTS = {
    [REWARD]: [...LIST, { id: 'blind-try', args: { try: 10 }, frames: 30, caption: LONG }],
    [LOOP]: [{ id: 'room-intro', args: {}, frames: 30, caption: 'The first room.' }, { id: 'loop-turn', args: { turn: 3 }, frames: 60, caption: LONG }, { id: 'lantern-out', args: { after: 7 }, frames: 60, caption: 'The lantern goes out.' }],
  };

  // The corridor's floor, the explorer and the door as boxes in the world, seen through the camera the stage gives the room.
  function seenBox(w, h, { pose, pad, cam }) {
    const cm = new THREE.PerspectiveCamera(FOV, w / h, 0.5, 600);
    cm.position.set(...camPos(cam.goal)); cm.lookAt(cam.goal.x, cam.goal.y, cam.goal.z); cm.setViewOffset(...cam.offset); cm.updateMatrixWorld(true);
    const pts = [], block = (x0, x1, y0, y1, z0, z1) => { for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) pts.push(new THREE.Vector3(x, y, z)); };
    block(wx(0) - CELL / 2, wx(8) + CELL / 2, 0, 0, wz(0) - CELL / 2, wz(1) + CELL / 2);
    const [dx, dz] = cellOf(DOOR);
    block(wx(dx) - CELL / 2, wx(dx) + CELL / 2, 0, 2, wz(dz) - CELL / 2, wz(dz) + CELL / 2);
    const [hx, hz] = pose.at;
    block(wx(hx) - 0.5, wx(hx) + 0.5, -2.4 * pose.fall, -2.4 * pose.fall + 1.8, wz(hz) - 0.5, wz(hz) + 0.5);
    const xs = [], ys = [];
    for (const p of pts) { p.project(cm); xs.push((p.x * 0.5 + 0.5) * w); ys.push((-p.y * 0.5 + 0.5) * h); }
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  }

  for (const [lesson, list] of Object.entries(SHOTS)) {
    for (const [w, h] of SIZES) {
      it(`${lesson} at ${w}x${h}: the overlay and caption, and the corridor, explorer and door through the stage camera, stay inside the inset on every frame`, async () => {
        const r = recorder(w, h, lesson), total = await r.rec.load(list);
        const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }, grow = b => { box.x0 = Math.min(box.x0, b.x0); box.y0 = Math.min(box.y0, b.y0); box.x1 = Math.max(box.x1, b.x1); box.y1 = Math.max(box.y1, b.y1); };
        let lessonFrames = 0;
        for (let n = 0; n < total; n += 3) {
          await r.rec.frame(n);
          grow(r.f.box);
          if (r.last().pose.kind === 'lesson') { grow(seenBox(w, h, r.last())); lessonFrames++; }
        }
        expect(lessonFrames).toBeGreaterThan(10);
        expect(box.x0).toBeGreaterThanOrEqual(w * 0.05 - 0.5);
        expect(box.y0).toBeGreaterThanOrEqual(h * 0.05 - 0.5);
        expect(box.x1).toBeLessThanOrEqual(w * 0.95 + 0.5);
        expect(box.y1).toBeLessThanOrEqual(h * 0.95 + 0.5);
      });
    }
  }

  it('the caption is drawn only when the shot has one', async () => {
    const withIt = await one(REWARD, { id: 'learned-walk', args: {}, frames: 30, caption: 'It walks around both pits.' }, [1080, 1920], 10);
    const without = await one(REWARD, { id: 'learned-walk', args: {}, frames: 30, caption: '' }, [1080, 1920], 10);
    expect(withIt.f.texts.join(' ')).toContain('It walks around both pits.');
    expect(without.f.texts.join(' ')).not.toContain('It walks');
  });

  it('the explorer is placed on the corridor floor, or sunk into a pit by the fall, on every lesson frame', async () => {
    const floor = stopBox(0).y;
    for (const [lesson, list] of Object.entries(SHOTS)) {
      const r = recorder(1920, 1080, lesson), total = await r.rec.load(list);
      let sunk = 0;
      for (let n = 0; n < total; n += 2) {
        await r.rec.frame(n);
        const pose = r.last().pose;
        if (pose.kind !== 'lesson') continue;
        const [x, y, z] = heroAt(pose, floor);
        expect([x, y, z].every(Number.isFinite)).toBe(true);
        expect(x).toBeGreaterThanOrEqual(wx(-0.5)); expect(x).toBeLessThanOrEqual(wx(8.5));
        expect(z).toBeGreaterThanOrEqual(wz(-0.5)); expect(z).toBeLessThanOrEqual(wz(1.5));
        expect(y).toBeLessThanOrEqual(floor); expect(y).toBeGreaterThanOrEqual(floor - 2.4);
        if (pose.fall === 0) expect(y).toBe(floor); else sunk++;
        expect(pose.door).toEqual([cellOf(DOOR)[0], cellOf(DOOR)[1]]);
      }
      if (lesson === 'learning-by-reward') expect(sunk).toBeGreaterThan(0);
    }
  });

  it('the stage reads from the pose every key the pose carries, so no key is dropped and the explorer is never placed at NaN', () => {
    const src = readFileSync(new URL('../worlds/temple/map/scene.js', import.meta.url), 'utf8');
    const params = /seekLesson\(\{([^}]*)\}\)/.exec(src)[1].split(',').map(k => k.split('=')[0].trim());
    return one(REWARD, { id: 'learned-walk', args: {}, frames: 30, caption: '' }, [1920, 1080], 10).then(({ last }) => {
      const { kind, ...rest } = last().pose;
      for (const k of Object.keys(rest)) expect(params).toContain(k);
    });
  });

  it('the corridor fills most of the frame along its long side in both sizes', async () => {
    for (const [w, h, least] of [[1920, 1080, 0.7], [1080, 1920, 0.5]]) {
      const r = await one(REWARD, { id: 'learned-walk', args: {}, frames: 30, caption: '' }, [w, h], 10), { pad } = r.last();
      const cm = new THREE.PerspectiveCamera(FOV, w / h, 0.5, 600), { goal, offset } = r.last().cam;
      cm.position.set(...camPos(goal)); cm.lookAt(goal.x, goal.y, goal.z); cm.setViewOffset(...offset); cm.updateMatrixWorld(true);
      const ps = [wx(-0.5), wx(8.5)].flatMap(x => [wz(-0.5), wz(1.5)].map(z => new THREE.Vector3(x, 0, z).project(cm)));
      const span = k => Math.max(...ps.map(p => p[k])) / 2 - Math.min(...ps.map(p => p[k])) / 2;
      expect(Math.max(span('x'), span('y')), `${w}x${h} pad ${pad}`).toBeGreaterThan(least);
    }
  });

  it('the vertical frame leaves the stage the room as a tall frame fits it, not the wide frame turned', async () => {
    const wide = await one(REWARD, { id: 'learned-walk', args: {}, frames: 30, caption: '' }, [1920, 1080], 10);
    const tall = await one(REWARD, { id: 'learned-walk', args: {}, frames: 30, caption: '' }, [1080, 1920], 10);
    expect(wide.last().cam.goal.yaw).toBeLessThan(tall.last().cam.goal.yaw);
    expect(tall.last().cam.goal.dist).toBeGreaterThan(wide.last().cam.goal.dist * 0.6);
    expect(tall.last().cam.offset.slice(0, 2)).toEqual([1080, 1920]);
  });
});

describe('what each shot shows', () => {
  it('room-intro seeks the real temple intro through room 1 and holds on it', async () => {
    const { from, to } = roomBeat(0);
    const [start, end] = await frames(REWARD, [{ id: 'room-intro', args: {}, frames: 60, caption: '' }], [1920, 1080], [0, -1]);
    expect(start.last().pose).toEqual({ kind: 'intro', ms: from });
    expect(end.last().pose.kind).toBe('intro');
    expect(end.last().pose.ms).toBeGreaterThan(from);
    expect(end.last().pose.ms).toBeLessThanOrEqual(to);
    expect(introAt(end.last().pose.ms).stop).toBe(0);
  });

  it('blind-try replays a try from the sim, with its try number and its score', async () => {
    const r = await one(REWARD, { id: 'blind-try', args: { try: 1 }, frames: 60, caption: '' }, [1920, 1080], 59);
    expect(r.f.texts).toContain('Try 1');
    expect(r.f.texts).toContain(f1(TRIES[0].score));
    const last = TRIES[0].steps.at(-1);
    expect(r.last().pose.at).toEqual(cellOf(last.s2));
    expect(r.last().pose.fall).toBe(last.out === 'pit' ? 1 : 0);
    expect(r.last().pose.open).toEqual(last.out === 'pit' ? [cellOf(last.s2)] : []);
  });

  it('a pit stays shut until the explorer has fallen into it, and the pits found on earlier tries stay open', async () => {
    const n = TRIES.findIndex((t, i) => i > 2 && t.out === 'pit') + 1, before = [...foundIn(n - 1)].map(cellOf);
    const [early, late] = await frames(REWARD, [{ id: 'blind-try', args: { try: n }, frames: 90, caption: '' }], [1920, 1080], [0, -1]);
    expect(before.length).toBeGreaterThan(0);
    expect(early.last().pose.open).toEqual(before);
    expect(early.last().pose.fall).toBe(0);
    expect(late.last().pose.open).toEqual([...before, cellOf(TRIES[n - 1].steps.at(-1).s2)].filter((c, i, all) => all.findIndex(d => d[0] === c[0] && d[1] === c[1]) === i));
  });

  it('tries-run counts from the first try to the last, with the running score', async () => {
    const [start, end] = await frames(REWARD, [{ id: 'tries-run', args: { from: 3, to: 6 }, frames: 100, caption: '' }], [1920, 1080], [0, -1]);
    expect(start.f.texts).toContain('Try 3');
    expect(end.f.texts).toContain('Try 6');
    expect(end.f.texts).toContain(f1(TRIES[5].score));
  });

  it('learned-walk ends at the lit door with the score of the sim, and every pit shown', async () => {
    const r = await one(REWARD, { id: 'learned-walk', args: {}, frames: 90, caption: '' }, [1080, 1920], -1);
    expect(r.f.texts).toContain('reached the door');
    expect(r.f.texts).toContain(f1(GOOD.score));
    expect(r.last().pose.at).toEqual(cellOf(DOOR));
    expect(r.last().pose.open).toEqual(PITS.map(cellOf));
    expect(r.last().pose.lit).toBe(1);
  });

  it('loop-turn labels the agent and the environment and shows the turn it was asked for', async () => {
    const r = await one(LOOP, { id: 'loop-turn', args: { turn: 4 }, frames: 60, caption: '' }, [1920, 1080], 40);
    expect(r.f.texts).toEqual(expect.arrayContaining(['The explorer', 'the agent', 'The temple', 'the environment', 'Turn 4']));
  });

  it('loop-turn reserves the top of the frame for the diagram, so the stage never sits under it', async () => {
    const turn = await one(LOOP, { id: 'loop-turn', args: { turn: 4 }, frames: 60, caption: '' }, [1080, 1920], 40);
    const walk = await one(REWARD, { id: 'learned-walk', args: {}, frames: 60, caption: '' }, [1080, 1920], 40);
    expect(turn.last().pad[0]).toBeGreaterThan(walk.last().pad[0]);
  });

  it('lantern-out ends as the lesson says: a pit after turn 1, a wall after turn 2, the door after turn 7, with the light out', async () => {
    const says = { 1: 'fell in a pit', 2: 'stuck at a wall', 7: 'reached the door' };
    for (const after of [1, 2, 7]) {
      const r = await one(LOOP, { id: 'lantern-out', args: { after }, frames: 60, caption: '' }, [1080, 1920], -1);
      expect(r.f.texts, `after ${after}`).toContain(says[after]);
      expect(r.last().pose.lit, `after ${after}`).toBeLessThan(0.2);
      expect(r.last().pose.fall).toBe(after === 1 ? 1 : 0);
      const [x, z] = cellOf(cutWalk(after).steps.at(-1).s2);
      expect(r.last().pose.at[0]).toBeCloseTo(x, 6);
      expect(r.last().pose.at[1]).toBeCloseTo(z, 6);
    }
  });

  it('lantern-out starts lit', async () => {
    const r = await one(LOOP, { id: 'lantern-out', args: { after: 7 }, frames: 60, caption: '' }, [1920, 1080], 0);
    expect(r.last().pose.lit).toBe(1);
  });

  it('lantern-out only takes after 1, 2 or 7', async () => {
    const { rec } = recorder(1920, 1080, LOOP);
    await expect(rec.load([{ id: 'lantern-out', args: { after: 3 }, frames: 30, caption: '' }])).rejects.toThrow(/after/);
  });
});

describe('the sim facts the shots reproduce', () => {
  const first10 = TRIES.slice(0, 10);
  it('in tries 1 to 10 the explorer falls in a pit 9 times and runs out of moves once', () => {
    expect(first10.filter(t => t.out === 'pit')).toHaveLength(9);
    expect(first10.filter(t => t.out === 'cap')).toHaveLength(1);
    expect(first10.some(t => t.out === 'door')).toBe(false);
  });
  it('the first door is try 12 and the mean score of tries 1 to 10 is -11.4', () => {
    expect(TRIES.findIndex(t => t.out === 'door') + 1).toBe(12);
    expect(f1(MEANS[0])).toBe('−11.4');
  });
  it('the learned walk is 10 steps with a score of +9.0', () => {
    expect(GOOD.steps).toHaveLength(10);
    expect(f1(GOOD.score)).toBe('+9.0');
  });
  it('the lantern-out cuts end in a pit, at a wall and at the door', () => {
    expect([1, 2, 7].map(n => cutWalk(n).out)).toEqual(['pit', 'wall', 'door']);
  });
});

describe('the record page is not part of the site', () => {
  const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  it('no generated page, home page or about page links it, and build-pages does not write it', () => {
    const at = p => new URL('../' + p, import.meta.url);
    const pages = buildPages({ files: { read: p => (existsSync(at(p)) ? read(p).replaceAll('\r', '') : null), exists: p => existsSync(at(p)) } });
    expect(Object.keys(pages).filter(p => p.startsWith('record/'))).toEqual([]);
    for (const html of [...Object.values(pages), read('index.html'), read('about/index.html')]) expect(html).not.toMatch(/record\/(index\.html|\?)/);
  });
  it('it loads no shell stylesheet, so no phone layout rule applies, and asks search engines to skip it', () => {
    const html = read('record/index.html');
    expect(html).not.toMatch(/rel="stylesheet"/);
    expect(html).toMatch(/<meta name="robots" content="noindex">/);
  });
  it('its import map points at the vendored three.js the stage imports', () => {
    const map = JSON.parse(/<script type="importmap">(.*?)<\/script>/.exec(read('record/index.html'))[1]).imports;
    expect(existsSync(new URL('../record/' + map.three, import.meta.url))).toBe(true);
    expect(existsSync(new URL('../record/' + map['three/addons/'] + 'loaders/GLTFLoader.js', import.meta.url))).toBe(true);
  });
});
