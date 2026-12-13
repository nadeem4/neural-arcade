import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { makeRec, shotIds } from '../record/rec.js';
import { TRIES, GOOD, MEANS, f1 } from '../concepts/learning-by-reward/sim.js';
import { cutWalk } from '../concepts/loop/sim.js';
import { STOPS } from '../worlds/temple/stops.js';
import { buildPages } from '../assets/tracks/build.js';

// A canvas context that records every call. Geometry calls also grow a bounding box of what is drawn (the background fill of the whole canvas is left out).
function fakeCtx(w, h) {
  const calls = [], box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }, texts = [];
  const grow = (x, y) => { box.x0 = Math.min(box.x0, x); box.y0 = Math.min(box.y0, y); box.x1 = Math.max(box.x1, x); box.y1 = Math.max(box.y1, y); };
  const state = { font: '10px sans-serif', textAlign: 'left' };
  const px = () => Number(/(\d+(?:\.\d+)?)px/.exec(state.font)[1]);
  const wide = t => t.length * px() * 0.6;
  const geo = {
    fillRect: (x, y, rw, rh) => { if (!(x === 0 && y === 0 && rw === w && rh === h)) { grow(x, y); grow(x + rw, y + rh); } },
    strokeRect: (x, y, rw, rh) => { grow(x, y); grow(x + rw, y + rh); },
    roundRect: (x, y, rw, rh) => { grow(x, y); grow(x + rw, y + rh); },
    arc: (x, y, r) => { grow(x - r, y - r); grow(x + r, y + r); },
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
        calls.push(k + JSON.stringify(a.map(v => (typeof v === 'number' ? +v.toFixed(3) : v))));
        geo[k]?.(...a);
      };
    },
    set: (_, k, v) => { state[k] = v; calls.push(`set ${k}=${v}`); return true; },
  });
  return { ctx, calls, box, texts };
}

const hashOf = calls => { let h = 2166136261; for (const ch of calls.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; };
const SIZES = [[1920, 1080], [1080, 1920]];

async function frames(lesson, shots, [w, h], at) {
  const out = [];
  for (const n of at) {
    const f = fakeCtx(w, h), rec = makeRec(f.ctx, w, h, lesson), total = await rec.load(shots);
    await rec.frame(n < 0 ? total + n : n);
    out.push(f);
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

describe('the shared contract', () => {
  it('load resolves with the total frame count and frame(n) resolves once drawn, across the shots in order', async () => {
    const f = fakeCtx(1920, 1080), rec = makeRec(f.ctx, 1920, 1080, REWARD);
    expect(await rec.load(LIST)).toBe(60 + 90 + 120 + 90);
    await rec.frame(0); const first = hashOf(f.calls); f.calls.length = 0;
    await rec.frame(60); const second = hashOf(f.calls);
    expect(first).not.toBe(second);
  });

  it('the same shot list gives identical draw calls on two runs, whatever was drawn before', async () => {
    const a = fakeCtx(1920, 1080), b = fakeCtx(1920, 1080), c = fakeCtx(1920, 1080), d = fakeCtx(1920, 1080);
    const recs = [a, b, c, d].map(x => makeRec(x.ctx, 1920, 1080, REWARD));
    const [total] = await Promise.all(recs.map(r => r.load(LIST)));
    for (let n = 0; n < total; n += 7) { await recs[0].frame(n); await recs[1].frame(n); }
    expect(hashOf(a.calls)).toBe(hashOf(b.calls));
    await recs[2].frame(total - 1); c.calls.length = 0; await recs[2].frame(14);
    await recs[3].frame(14);
    expect(hashOf(c.calls)).toBe(hashOf(d.calls));
  });
});

describe('shot names', () => {
  it('each lesson has the shot ids of the contract', () => {
    expect(shotIds(REWARD)).toEqual(['room-intro', 'blind-try', 'tries-run', 'learned-walk']);
    expect(shotIds(LOOP)).toEqual(['room-intro', 'loop-turn', 'lantern-out']);
  });

  it('an unknown shot fails loudly and prints the valid names', async () => {
    const rec = makeRec(fakeCtx(1920, 1080).ctx, 1920, 1080, REWARD);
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
  for (const [lesson, list] of Object.entries(SHOTS)) {
    for (const [w, h] of SIZES) {
      it(`${lesson} at ${w}x${h}: everything drawn, caption included, stays inside the inset on every frame`, async () => {
        const f = fakeCtx(w, h), rec = makeRec(f.ctx, w, h, lesson), total = await rec.load(list);
        for (let n = 0; n < total; n += 5) await rec.frame(n);
        await rec.frame(total - 1);
        expect(f.box.x0).toBeGreaterThanOrEqual(w * 0.05 - 0.5);
        expect(f.box.y0).toBeGreaterThanOrEqual(h * 0.05 - 0.5);
        expect(f.box.x1).toBeLessThanOrEqual(w * 0.95 + 0.5);
        expect(f.box.y1).toBeLessThanOrEqual(h * 0.95 + 0.5);
      });
    }
  }

  it('the caption is drawn only when the shot has one', async () => {
    const withIt = await one(REWARD, { id: 'learned-walk', args: {}, frames: 30, caption: 'It walks around both pits.' }, [1080, 1920], 10);
    const without = await one(REWARD, { id: 'learned-walk', args: {}, frames: 30, caption: '' }, [1080, 1920], 10);
    expect(withIt.texts.join(' ')).toContain('It walks around both pits.');
    expect(without.texts.join(' ')).not.toContain('It walks');
  });
});

describe('what each shot shows', () => {
  it('room-intro names room 1 of the temple', async () => {
    const f = await one(REWARD, { id: 'room-intro', args: {}, frames: 60, caption: '' }, [1920, 1080], 30);
    expect(f.texts).toContain(STOPS[0]);
  });

  it('blind-try replays a try from the sim, with its try number and its score', async () => {
    const f = await one(REWARD, { id: 'blind-try', args: { try: 1 }, frames: 60, caption: '' }, [1920, 1080], 59);
    expect(f.texts).toContain('Try 1');
    expect(f.texts).toContain(f1(TRIES[0].score));
  });

  it('tries-run counts from the first try to the last, with the running score', async () => {
    const [start, end] = await frames(REWARD, [{ id: 'tries-run', args: { from: 3, to: 6 }, frames: 100, caption: '' }], [1920, 1080], [0, -1]);
    expect(start.texts).toContain('Try 3');
    expect(end.texts).toContain('Try 6');
    expect(end.texts).toContain(f1(TRIES[5].score));
  });

  it('learned-walk ends at the lit door with the score of the sim', async () => {
    const f = await one(REWARD, { id: 'learned-walk', args: {}, frames: 90, caption: '' }, [1080, 1920], -1);
    expect(f.texts).toContain('reached the door');
    expect(f.texts).toContain(f1(GOOD.score));
  });

  it('loop-turn labels the agent and the environment and shows the turn it was asked for', async () => {
    const f = await one(LOOP, { id: 'loop-turn', args: { turn: 4 }, frames: 60, caption: '' }, [1920, 1080], 40);
    expect(f.texts).toEqual(expect.arrayContaining(['The explorer', 'the agent', 'The temple', 'the environment', 'Turn 4']));
  });

  it('lantern-out ends as the lesson says: a pit after turn 1, a wall after turn 2, the door after turn 7', async () => {
    const says = { 1: 'fell in a pit', 2: 'stuck at a wall', 7: 'reached the door' };
    for (const after of [1, 2, 7]) {
      const f = await one(LOOP, { id: 'lantern-out', args: { after }, frames: 60, caption: '' }, [1080, 1920], -1);
      expect(f.texts, `after ${after}`).toContain(says[after]);
    }
  });

  it('lantern-out only takes after 1, 2 or 7', async () => {
    const rec = makeRec(fakeCtx(1920, 1080).ctx, 1920, 1080, LOOP);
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
});
