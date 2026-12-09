import { describe, it, expect, beforeAll } from 'vitest';
import { loadMujoco, makeSim, makeLab } from '../worlds/outpost/index.js';
import { cruise, START, near, nextDrag, drop, how, soft, stiff, kN, closingRows, FRICTION, STIFF, STIFF_AUTO, WORDS } from '../concepts/contact/sim.js';

let mj;
beforeAll(async () => { mj = await loadMujoco(); });

const run = sim => {
  sim.reset(0, START);
  const c = cruise(sim);
  let r;
  while (!(r = c.step()));
  return r;
};
const grid = ([lo, hi, step]) => Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => Math.round((lo + i * step) * 100) / 100);

describe('lesson 16, matching friction', () => {
  it('the lab at the yard friction needs the yard torque, 0.55 N m', () => {
    const yard = run(makeSim(mj, { drag: .17 })), lab = run(makeLab({ drag: .17 }));
    expect(yard.u).toBeCloseTo(.5529, 3);
    expect(Math.abs(lab.u - yard.u)).toBeLessThan(.001);
  });

  it('more friction needs more torque at every dial setting, and only 0.16 to 0.18 match the yard', () => {
    const yard = run(makeSim(mj, { drag: .17 }));
    const us = grid(FRICTION).map(d => ({ d, r: run(makeLab({ drag: d })) }));
    us.slice(1).forEach(({ r }, i) => expect(r.u).toBeGreaterThan(us[i].r.u));
    expect(us.filter(({ r }) => near(r, yard)).map(x => x.d)).toEqual([.16, .17, .18]);
  });

  it('the starting dial does not match, and the automatic step lands on a match in two lab runs', () => {
    const yard = run(makeSim(mj, { drag: .17 }));
    let fr = FRICTION[3], tries = 0, lab;
    do { lab = run(makeLab({ drag: fr })); tries++; if (!near(lab, yard)) fr = nextDrag(fr, yard, lab); } while (!near(lab, yard) && tries < 5);
    expect(tries).toBe(2);
    expect(fr).toBe(.18);
  });

  it('the torque trace has 24 quarter-second points and the yard starts to roll after the half second', () => {
    const r = run(makeSim(mj, { drag: .17 }));
    expect(r.pts).toHaveLength(24);
    expect(r.pts[0][0]).toBeCloseTo(.125);
    expect(Math.abs(r.pts[0][1])).toBeLessThan(.1);
  });
});

describe('lesson 16, the spring floor', () => {
  it('floors of 3.25 and 5.5 fail and 4.25 holds the wheel still, in the three sentences the lesson tells', () => {
    const [a, b, c] = STIFF_AUTO.map(e => drop(10 ** e));
    expect([soft(a), stiff(b), c.good]).toEqual([true, true, true]);
    expect(how(a)).toBe('sank 22 millimetres and stayed there');
    expect(how(b)).toBe('blew up');
    expect(how(c)).toBe('sank 2.2 millimetres and stayed still');
  });

  it('every dial setting is soft, good or stiff and only 4 to 4.75 are good, so each sentence is true wherever the dial sits', () => {
    const kind = e => { const r = drop(10 ** e); return [soft(r), r.good, stiff(r)].filter(Boolean).length === 1 ? (soft(r) ? 'soft' : r.good ? 'good' : 'stiff') : 'both'; };
    expect(grid(STIFF).map(kind)).toEqual([...Array(4).fill('soft'), ...Array(4).fill('good'), ...Array(5).fill('stiff')]);
    expect(grid(STIFF).filter(e => drop(10 ** e).good)).toEqual([4, 4.25, 4.5, 4.75]);
  });

  it('a stiff floor that does not blow up bounces the wheel into the air by whole millimetres', () => {
    const r = drop(10 ** 5);
    expect(r.blow).toBe(false);
    expect(how(r)).toMatch(/^bounced \d+ millimetres into the air$/);
  });

  it('the scene 2 sentence names the good floor and the soft and stiff floors tried', () => {
    const [a, b, c] = STIFF_AUTO.map(e => drop(10 ** e));
    expect(WORDS.dropTale(c, a, b)).toBe('At 18 kilonewtons per metre the wheel sank 2.2 millimetres and stayed still. On the soft floor of 1.8 kilonewtons per metre it sank 22 millimetres and stayed there. On the stiff floor of 316 kilonewtons per metre it blew up.');
    expect(WORDS.dropTale(c)).toBe('At 18 kilonewtons per metre the wheel sank 2.2 millimetres and stayed still.');
  });

  it('kN prints one decimal under 10 and whole numbers above', () => {
    expect([kN(1000), kN(1778), kN(17783), kN(316228)]).toEqual(['1.0', '1.8', '18', '316']);
  });
});

describe('lesson 16, the closing table', () => {
  it('names what the learner found for each setting', () => {
    const rows = closingRows({ drag: .17 }, drop(10 ** 4.25));
    expect(rows[0][4]).toBe('0.17 matched the yard');
    expect(rows[1][4]).toBe('18 kN/m settled in 2.2 mm');
  });
});
