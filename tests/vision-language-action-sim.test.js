import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { TRACKS } from '../assets/tracks/index.js';
import { flatLessons } from '../assets/tracks/model.js';
import { mulberry32 } from '../engine/rng.js';
import runs from '../concepts/vision-language-action/runs.js';
import { recordRuns } from '../concepts/vision-language-action/record.js';
import { SEED, SEEDS, H, HELD, TRAINED, AW, CW, OW, cat, say, gen, mk, train, fromWeights, rate, pairs, spot, WORDS } from '../concepts/vision-language-action/sim.js';

const same = (p, q) => p[0] === q[0] && p[1] === q[1];
const everything = [0, 1].flatMap(a => [0, 1, 2, 3, 4].flatMap(c => [0, 1, 2, 3, 4].map(o => ({ a, c, o }))));
const model = fromWeights(runs.weights);

describe('lesson 28, the recorded runs', () => {
  it('runs.js matches a fresh recording (re-run node concepts/vision-language-action/record.js if the training changed)', () => {
    expect(recordRuns()).toEqual(runs);
  });
});

describe('lesson 28, the words and the pairs it was kept from', () => {
  it('the four pairs it never saw whole are red barrel, blue box, green can and yellow crate, and no training pair is one of them', () => {
    expect(HELD.map(([c, o]) => `${CW[c]} ${OW[o]}`)).toEqual(['red barrel', 'blue box', 'green can', 'yellow crate']);
    expect(TRAINED).toHaveLength(12);
    for (const p of TRAINED) expect(HELD.some(h => same(h, p))).toBe(false);
  });

  it('pink and bucket are in no training pair, but every other colour and object is in at least three', () => {
    expect(TRAINED.some(([c, o]) => c === 4 || o === 4)).toBe(false);
    for (let k = 0; k < 4; k++) {
      expect(TRAINED.filter(([c]) => c === k).length).toBeGreaterThanOrEqual(3);
      expect(TRAINED.filter(([, o]) => o === k).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('every instruction is one of three kinds, and the kinds count 12, 4 and 9 pairs', () => {
    expect(['seen', 'held', 'new'].map(k => pairs(k).length)).toEqual([12, 4, 9]);
    for (const i of everything) expect(['seen', 'held', 'new']).toContain(cat(i));
  });

  it('say writes the instruction in words', () => {
    expect(say({ a: 1, c: 4, o: 4 })).toBe('lift the pink bucket');
    expect(say({ a: 0, c: 0, o: 1 })).toBe('push the red barrel');
  });
});

describe('lesson 28, the tables', () => {
  it('every table has four different objects with the target on it once, and the same seed gives the same table', () => {
    for (const i of everything.filter(i => i.a === 0)) for (const seed of [500, 501, 777]) {
      const t = gen(i.c, i.o, seed), keys = t.objs.map(p => p.join());
      expect(new Set(keys).size, say(i)).toBe(4);
      expect(keys.filter(k => k === [i.c, i.o].join())).toHaveLength(1);
      expect(same(t.objs[t.t], [i.c, i.o])).toBe(true);
      expect(gen(i.c, i.o, seed)).toEqual(t);
    }
  });

  it('the four spots are at the four quarters of the 4 by 4 floor, top row first', () => {
    expect([0, 1, 2, 3].map(spot)).toEqual([[1, 3], [3, 3], [1, 1], [3, 1]]);
  });
});

describe('lesson 28, what the model does', () => {
  it('trained on its recorded weights, a pair it trained on, in either action, is right at least 80% of 100 tables', () => {
    for (const [c, o] of TRAINED) for (const a of [0, 1]) expect(rate(model, { a, c, o }, 100), say({ a, c, o })).toBeGreaterThanOrEqual(80);
  });

  it('a pair it never saw whole is right at least 80% of 100 tables, in either action', () => {
    for (const [c, o] of HELD) for (const a of [0, 1]) expect(rate(model, { a, c, o }, 100), say({ a, c, o })).toBeGreaterThanOrEqual(80);
  });

  it('training never touches the numbers of a word it never saw, so they stay the random ones it started with', () => {
    const start = mk(mulberry32(SEED)), trained = train(SEED);
    for (let k = 0; k < 4; k++) {
      expect(Array.from(trained.E[k].slice(4 * H))).toEqual(Array.from(start.E[k].slice(4 * H)));
      expect(Array.from(trained.E[k].slice(0, 4 * H))).not.toEqual(Array.from(start.E[k].slice(0, 4 * H)));
    }
  });

  it('the recorded weights of seed 11 give the numbers recorded for it', () => {
    const row = runs.models.find(m => m.seed === SEED);
    const mean = k => Math.round(pairs(k).reduce((s, i) => s + rate(model, i, 40, 2000), 0) / pairs(k).length);
    expect([mean('seen'), mean('held'), mean('new')]).toEqual([row.seen, row.held, row.new]);
  });
});

describe('lesson 28, the pass bar on seeds 11 to 15', () => {
  const rows = runs.models;
  it('the five models are seeds 11 to 15', () => {
    expect(rows.map(r => r.seed)).toEqual([11, 12, 13, 14, 15]);
    expect(SEEDS).toEqual([11, 12, 13, 14, 15]);
  });

  it('every model is right at least 80% on the pairs it never saw whole, and on those it trained on', () => {
    for (const r of rows) { expect(r.held, `seed ${r.seed}`).toBeGreaterThanOrEqual(80); expect(r.seen, `seed ${r.seed}`).toBeGreaterThanOrEqual(80); }
  });

  it('with a word it never saw, the models differ by at least 30 points', () => {
    const n = rows.map(r => r.new);
    expect(Math.max(...n) - Math.min(...n)).toBeGreaterThanOrEqual(30);
  });
});

describe('lesson 28, the sentences', () => {
  const t = { seen: 91, held: 88, new: 60 };
  it('the last scene quotes the lowest and highest recorded numbers', () => {
    const lo = Math.min(...runs.models.map(r => r.new)), hi = Math.max(...runs.models.map(r => r.new));
    const worstHeld = Math.min(...runs.models.map(r => r.held)), worstSeen = Math.min(...runs.models.map(r => r.seen));
    const text = WORDS.fourTale(runs.models);
    expect(text).toContain(`${worstSeen}%`);
    expect(text).toContain(`${worstHeld}%`);
    expect(text).toContain(`between ${lo}% and ${hi}%`);
    expect(WORDS.rows(runs.models)).toEqual(runs.models.map((r, i) => [`Model ${i + 1}`, `${r.seen}%`, `${r.held}%`, `${r.new}%`]));
  });

  it('no sentence for any instruction, either body, holds NaN or undefined', () => {
    const all = [];
    for (const i of everything) for (const r of [0, 50, 100]) {
      const res = { r, words: say(i), kind: cat(i), wrong: r < 50 };
      all.push(WORDS.live(i, res, 'seen'), WORDS.live(i, res, 'held'), WORDS.live(i, res, 'new'), WORDS.oneTale(res), WORDS.twoTale(res), WORDS.verdict(true), WORDS.verdict(false));
    }
    all.push(WORDS.threeTale([{ words: 'push the pink crate', r: 0 }, { words: 'push the red bucket', r: 100 }]), WORDS.fourTale(runs.models), WORDS.bodyNote('cart'), WORDS.bodyNote('robot'), WORDS.means3, WORDS.fourMeans, ...WORDS.rows(runs.models).flat());
    for (const s of all) expect(s).not.toMatch(/NaN|undefined|null/);
  });

  it('a try of the wrong kind of instruction says which kind the scene wants, and a try of the right kind says nothing', () => {
    const i = { a: 0, c: 0, o: 1 };
    expect(WORDS.live(i, { r: 90, words: say(i), kind: 'held' }, 'seen')).toContain('a pair it trained on');
    expect(WORDS.live(i, { r: 90, words: say(i), kind: 'held' }, 'held')).toBe('');
    expect(WORDS.live(i, { r: 90, words: say(i), kind: 'held' }, 'new')).toContain('pink or the bucket');
    expect(WORDS.live(null, null, 'seen')).toBe('');
  });

  it('scene 3 is done by one instruction with pink and one with bucket, not by two of the same', () => {
    expect(WORDS.newDone([])).toBe(false);
    expect(WORDS.newDone([{ i: { a: 0, c: 4, o: 0 } }, { i: { a: 1, c: 4, o: 2 } }])).toBe(false);
    expect(WORDS.newDone([{ i: { a: 0, c: 4, o: 0 } }, { i: { a: 1, c: 2, o: 4 } }])).toBe(true);
    expect(WORDS.newDone([{ i: { a: 0, c: 4, o: 4 } }])).toBe(true);
  });
});

describe('lesson 28, the numbers the page text quotes', () => {
  const lo = Math.min(...runs.models.map(r => r.new)), hi = Math.max(...runs.models.map(r => r.new));
  const lesson = flatLessons(TRACKS).find(l => l.id === 'vision-language-action');
  const writeup = readFileSync(new URL('../concepts/vision-language-action/writeup.html', import.meta.url), 'utf8');

  it('the takeaway and the write-up quote the recorded range for a word never seen, and the 100 percent for known words', () => {
    for (const text of [lesson.takeaway, writeup]) {
      expect(text).toContain(`between ${lo} and ${hi} percent`);
      expect(text).toContain('100 percent');
    }
    expect(Math.min(...runs.models.map(r => Math.min(r.seen, r.held)))).toBe(100);
  });
});
