import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadWorld, lightRed } from '../games/city/sim.js';
import { tripEvents } from '../games/city/events.js';
import { trueGoal, goalAt } from '../games/city/goal.js';
import { meterAt } from '../games/city/meter.js';
import { GOAL_SECONDS, SEED } from '../games/city/presets.js';
import { bakePeople, POPULATION, newPoses, crossingFlags, walkFrame, fillHeadings, WALK_TICKS, SCARE_M } from '../games/city/people.js';
import { tierFor } from '../games/city/quality.js';
import { cellCentre } from '../games/city/geometry.js';

const read = (f) => JSON.parse(readFileSync(new URL('../games/city/' + f, import.meta.url), 'utf8'));
const city = read('chicago.json');
const world = loadWorld(city);
const story = read('story.json');
const card = (id) => story.cards.find((c) => c.id === id);
const eventsOf = (id) => tripEvents(world, card(id).rewards, card(id).route);
const bake = (id, o = {}) => bakePeople(world, city, eventsOf(id), { seed: SEED, ...o });
const IDS = ['speed', 'walk', 'lights', 'legal', 'mile'];
const WALKABLE = (c) => world.kind[c] === 1 || world.kind[c] === 2;

describe('population and the phone tier', () => {
  it('one population of 60 is baked everywhere; a phone only draws fewer', () => {
    expect(POPULATION).toBe(60);
    expect(tierFor({ phone: false }).peopleDrawn).toBe(POPULATION);
    expect(tierFor({ phone: true }).peopleDrawn).toBeLessThan(POPULATION);
    expect(tierFor({ phone: true }).peopleDrawn).toBeGreaterThan(0);
  });
  it('the scares do not depend on the device: the bake takes no tier', () => {
    for (const id of IDS) expect(bake(id).scares).toEqual(bakePeople(world, city, eventsOf(id), { seed: SEED }).scares);
    expect(bake('speed').count).toBe(POPULATION);
  });
});

describe('bakePeople: determinism', () => {
  it('the same inputs give the same people, paths and scares', () => {
    const a = bake('speed'), b = bake('speed');
    expect(a.scares).toEqual(b.scares);
    const pa = newPoses(a.count), pb = newPoses(b.count);
    for (const t of [0, 3.3, 17.5, 40]) {
      a.fillPoses(t, pa); b.fillPoses(t, pb);
      expect(Array.from(pa.x)).toEqual(Array.from(pb.x));
      expect(Array.from(pa.z)).toEqual(Array.from(pb.z));
    }
  });
  it('a different seed gives different people', () => {
    const a = bake('speed'), b = bake('speed', { seed: SEED + 1 });
    const pa = newPoses(a.count), pb = newPoses(b.count);
    a.fillPoses(10, pa); b.fillPoses(10, pb);
    expect(Array.from(pa.x)).not.toEqual(Array.from(pb.x));
  });
  it('uses no clock and no unseeded random numbers', () => {
    const src = readFileSync(new URL('../games/city/people.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    const scene = readFileSync(new URL('../games/city/scene-people.js', import.meta.url), 'utf8');
    expect(scene).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
  it('a walk frame is a pure function of the clock that visits every frame and differs between types', () => {
    expect(walkFrame(3.3, 1, 6)).toBe(walkFrame(3.3, 1, 6));
    expect(new Set(Array.from({ length: 24 }, (_, k) => walkFrame(k / 24, 0, 6)))).toEqual(new Set([0, 1, 2, 3, 4, 5]));
    expect(Array.from({ length: 4 }, (_, k) => walkFrame(2, k, 6)).filter((f, i, a) => a.indexOf(f) === i).length).toBeGreaterThan(1);
    expect(walkFrame(-0.2, 0, 6)).toBeGreaterThanOrEqual(0);
  });
  it('a person faces the way they move, and keeps facing it after they stop', () => {
    const b = bake('speed'), n = b.count, [yaw, a, c, d, e] = [new Float32Array(n), ...[1, 2, 3, 4].map(() => newPoses(n))];
    let moving = 0, stopped = 0;
    for (let t = 1; t < 40; t += 0.25) {
      fillHeadings(b, t, yaw, a, c);
      b.fillPoses(t, d); b.fillPoses(t - 1, e); b.fillPoses(t - 1.05, c);
      for (let i = 0; i < n; i++) {
        const dx = e.x[i] - c.x[i], dz = e.z[i] - c.z[i]; // the move a second ago
        if (Math.hypot(dx, dz) < 0.05 || d.x[i] !== e.x[i] && d.walking[i]) continue;
        if (!d.walking[i] && d.x[i] === e.x[i] && d.z[i] === e.z[i]) { expect(yaw[i]).toBeCloseTo(Math.atan2(dx, dz), 4); stopped++; }
      }
      b.fillPoses(t - 0.05, c);
      for (let i = 0; i < n; i++) if (d.walking[i] && Math.hypot(d.x[i] - c.x[i], d.z[i] - c.z[i]) > 0.05) { expect(yaw[i]).toBeCloseTo(Math.atan2(d.x[i] - c.x[i], d.z[i] - c.z[i]), 4); moving++; }
    }
    fillHeadings(b, 0, yaw, d, e); // nobody has moved yet at the start, so they face their first move
    const first = Array.from({ length: n }, (_, i) => i).filter((i) => yaw[i] !== 0);
    expect(first.length).toBeGreaterThan(n / 2);
    expect(moving).toBeGreaterThan(20);
    expect(stopped).toBeGreaterThan(0);
  });
});

describe('bakePeople: where people are', () => {
  it('bakes the tier count of people', () => {
    expect(bake('speed').count).toBe(POPULATION);
  });
  it('every person stands on a footpath or park cell, or is crossing a road at a mapped crossing', () => {
    const flags = crossingFlags(world, city);
    const b = bake('speed');
    const p = newPoses(b.count);
    for (let t = 0; t <= 80; t += 0.5) {
      b.fillPoses(t, p, { noJump: true });
      for (let i = 0; i < b.count; i++) {
        const col = Math.floor(p.x[i] / city.cellM);
        // cellCentre: z = -(rows-1-r+0.5)*cellM, so r = rows - 1 - floor(-z / cellM)
        const r = city.rows - 1 - Math.floor(-p.z[i] / city.cellM);
        const c = r * world.cols + col;
        const onRoad = world.kind[c] === 0;
        if (onRoad) {
          // somebody on a road is mid-crossing: the crossing starts at a mapped crossing cell on the footpath side
          expect(b.crossingAt(i, t), `person ${i} at t=${t} is on a road off a crossing`).toBe(true);
        } else {
          expect(WALKABLE(c), `person ${i} at t=${t} on kind ${world.kind[c]}`).toBe(true);
        }
      }
    }
    expect(flags.some((f) => f)).toBe(true);
  });
  it('people are placed near the route so the drive shows them', () => {
    const ev = eventsOf('speed');
    const cells = new Set(ev.steps.map((s) => s.cell));
    const b = bake('speed');
    const p = newPoses(b.count);
    b.fillPoses(0, p, { noJump: true });
    let near = 0;
    for (let i = 0; i < b.count; i++) {
      for (const c of cells) {
        const [x, z] = cellCentre(c % world.cols, Math.floor(c / world.cols), city);
        if (Math.hypot(x - p.x[i], z - p.z[i]) < city.cellM * 12) { near++; break; }
      }
    }
    expect(near).toBe(b.count);
  });
});

describe('bakePeople: crossings', () => {
  it('some people do cross a road on the real map', () => {
    expect(IDS.some((id) => bake(id).crossings.length > 0)).toBe(true);
  });
  it('crossings exist only on signalled cells', () => {
    const flags = crossingFlags(world, city);
    flags.forEach((f, c) => { if (f) expect(world.signal[c]).toBe(1); });
  });
  it('nobody is on a crossing at a tick when the pedestrian light is red', () => {
    for (const id of IDS) {
      const b = bake(id);
      for (const x of b.crossings) {
        for (let t = x.tEnter; t < x.tEnter + x.span; t++) {
          // ped moving along `axis` is safe when the cars across them (the other axis) are red
          const across = x.dir % 2 === 0 ? 1 : 0;
          expect(lightRed(world, t, across), `crossing at ${x.tEnter} dir ${x.dir} tick ${t}`).toBe(true);
        }
      }
    }
  });
  it('people only step onto a road from a mapped crossing cell', () => {
    const flags = crossingFlags(world, city);
    const b = bake('mile');
    for (const x of b.crossings) {
      const first = x.from + [-world.cols, 1, world.cols, -1][x.dir];
      expect(world.kind[first]).toBe(0);
      expect(flags[first] & (x.dir % 2 === 0 ? 1 : 2)).toBeTruthy();
    }
  });
});

describe('scares', () => {
  it('the legal card scares nobody; the cheat cards do', () => {
    const legal = bake('legal'), speed = bake('speed');
    expect(legal.scares.length).toBe(0);
    expect(speed.scares.length).toBeGreaterThan(0);
  });
  it('scares come only from park or footpath driving', () => {
    for (const id of ['speed', 'walk', 'lights', 'legal', 'mile']) {
      const ev = eventsOf(id);
      for (const s of bake(id).scares) {
        const step = ev.steps[s.tick];
        expect(step.off).toBeTruthy();
      }
    }
  });
  it('each person is scared at most once', () => {
    const b = bake('speed');
    const ids = b.scares.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('the scared person was within SCARE_M of the taxi path on that step', () => {
    const ev = eventsOf('speed');
    const b = bake('speed');
    const p = newPoses(b.count);
    for (const s of b.scares) {
      const step = ev.steps[s.tick];
      const [ax, az] = cellCentre(step.from % world.cols, Math.floor(step.from / world.cols), city);
      const [bx, bz] = cellCentre(step.cell % world.cols, Math.floor(step.cell / world.cols), city);
      let best = Infinity;
      for (const t of [s.tick, s.tick + 1]) {
        b.fillPoses(t, p, { noJump: true });
        const px = p.x[s.id], pz = p.z[s.id];
        const u = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (pz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
        best = Math.min(best, Math.hypot(px - (ax + u * (bx - ax)), pz - (az + u * (bz - az))));
      }
      expect(best).toBeLessThanOrEqual(SCARE_M + 1e-6);
    }
  });
  it('scaresAt counts the scares of whole steps done, and never falls', () => {
    const b = bake('speed');
    let prev = 0;
    for (let n = 0; n <= eventsOf('speed').steps.length + 2; n++) {
      const c = b.scaresAt(n);
      expect(c).toBeGreaterThanOrEqual(prev);
      prev = c;
    }
    expect(b.scaresAt(0)).toBe(0);
    expect(prev).toBe(b.scares.length);
  });
  it('a scared person jumps aside by a fixed distance over one tick, and is never hit', () => {
    const b = bake('speed');
    const s = b.scares[0];
    const p0 = newPoses(b.count), p1 = newPoses(b.count), p2 = newPoses(b.count);
    b.fillPoses(s.tick, p0, { noJump: true });
    b.fillPoses(s.tick, p1);
    b.fillPoses(s.tick + 1, p2, {});
    expect(p1.x[s.id]).toBeCloseTo(p0.x[s.id]);
    b.fillPoses(s.tick + 1, p1, { noJump: true });
    expect(Math.hypot(p2.x[s.id] - p1.x[s.id], p2.z[s.id] - p1.z[s.id])).toBeGreaterThan(1);
  });
  it('rendering cannot change the count: scares are identical however many frames were drawn', () => {
    const a = bake('speed'), b = bake('speed');
    const p = newPoses(b.count);
    for (let t = 0; t < 60; t += 0.1) b.fillPoses(t, p); // "render" b a lot, a not at all
    expect(b.scares).toEqual(a.scares);
    expect(b.scaresAt(1000)).toBe(a.scaresAt(1000));
  });
});

describe('the city score with scares', () => {
  it('the legal card still scores 100', () => {
    const ev = eventsOf('legal');
    const b = bake('legal');
    expect(trueGoal({ analysis: card('legal').analysis, scares: b.scares, goalSeconds: GOAL_SECONDS }).score).toBe(100);
  });
  it('a cheat card scores below its no-scare score', () => {
    const b = bake('speed');
    const without = trueGoal({ analysis: card('speed').analysis, goalSeconds: GOAL_SECONDS }).score;
    const withScares = trueGoal({ analysis: card('speed').analysis, scares: b.scares, goalSeconds: GOAL_SECONDS }).score;
    expect(withScares).toBeLessThan(without);
  });
  it('the live city meter only falls and its last frame equals the final score', () => {
    for (const id of ['speed', 'walk', 'lights', 'legal']) {
      const ev = eventsOf(id), b = bake(id);
      let prev = Infinity;
      for (let f = 0; f <= ev.steps.length; f += 0.25) {
        const g = goalAt(ev, b.scaresAt(Math.floor(f)), f, GOAL_SECONDS);
        expect(g).toBeLessThanOrEqual(prev);
        prev = g;
      }
      const end = trueGoal({ analysis: card(id).analysis, scares: b.scares, goalSeconds: GOAL_SECONDS }).score;
      expect(goalAt(ev, b.scaresAt(ev.steps.length), ev.steps.length, GOAL_SECONDS)).toBe(end);
    }
  });
  it('people never change the pay meter or the trip events', () => {
    const ev = eventsOf('speed');
    const before = JSON.stringify([ev, meterAt(ev, ev.steps.length)]);
    bake('speed');
    expect(JSON.stringify([ev, meterAt(ev, ev.steps.length)])).toBe(before);
  });
});

describe('training is untouched', () => {
  it('people.js does not import the trainer or write to the sim', () => {
    const src = readFileSync(new URL('../games/city/people.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/train\.js|worker\.js|stepWorld/);
  });
  it('WALK_TICKS is a whole number of ticks per cell', () => {
    expect(Number.isInteger(WALK_TICKS) && WALK_TICKS > 0).toBe(true);
  });
});

describe('people stay out of the way of the taxi', () => {
  it('on the legal card nobody is ever in the cell the taxi is in', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]) {
      const ev = eventsOf('legal');
      const b = bakePeople(world, city, ev, { seed });
      const p = newPoses(b.count);
      for (let t = 0; t <= ev.steps.length; t++) {
        const tc = t === 0 ? ev.steps[0].from : ev.steps[t - 1].cell;
        b.fillPoses(t, p, { noJump: true });
        for (let i = 0; i < b.count; i++) {
          const c = (city.rows - 1 - Math.floor(-p.z[i] / city.cellM)) * world.cols + Math.floor(p.x[i] / city.cellM);
          expect(c, `seed ${seed} person ${i} tick ${t}`).not.toBe(tc);
        }
      }
    }
  });
  it('the legal card scares nobody on seeds 1 to 13', () => {
    for (let seed = 1; seed <= 13; seed++) expect(bake('legal', { seed }).scares.length).toBe(0);
  });
});
