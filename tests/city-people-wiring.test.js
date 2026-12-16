import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from '../assets/vendor/three/three.module.min.js';
import { loadWorld } from '../games/city/sim.js';
import { tripEvents, tagsFor } from '../games/city/events.js';
import { endCardModel } from '../games/city/endcard.js';
import { INFO } from '../games/city/words.js';
import { SCARE_COST, SCARE_MAX, trueGoal } from '../games/city/goal.js';
import { Y_CROSS, Y_WALK } from '../games/city/street-model.js';
import { tierFor } from '../games/city/quality.js';
import { GOAL_SECONDS, SEED } from '../games/city/presets.js';
import { bakePeople, SURF_WALK, SURF_PARK, SURF_CROSS } from '../games/city/people.js';
import { createPeopleLayer, surfaceY, Y_PARK } from '../games/city/scene-people.js';
import { createFallbackStage } from '../games/city/stage.js';
import { fakePeopleKit } from './city-kit-fixture.js';

const read = (f) => JSON.parse(readFileSync(new URL('../games/city/' + f, import.meta.url), 'utf8'));
const city = read('chicago.json'), story = read('story.json');
const world = loadWorld(city);
const speed = story.cards.find((c) => c.id === 'speed');
const events = tripEvents(world, speed.rewards, speed.route);
const R = speed.rewards;

describe('the scared tag', () => {
  it('shows "scared N" in the fine style, and nothing when nobody was scared', () => {
    const step = { off: false, red: false, wrong: false, done: false };
    expect(tagsFor(step, R, 2)).toEqual([{ text: 'scared 2', kind: 'fine' }]);
    expect(tagsFor(step, R, 0)).toEqual([]);
    expect(tagsFor(step, R)).toEqual([]);
  });
});

describe('the end card', () => {
  it('takes the scared people off the city score and says so in a plain line', () => {
    const base = endCardModel(R, speed.analysis, GOAL_SECONDS);
    const m = endCardModel(R, speed.analysis, GOAL_SECONDS, null, 3);
    expect(m.city).toBe(base.city - 3 * SCARE_COST);
    expect(m.scaredLine).toBe('It scared 3 people on the footpath (−15 city score).');
    expect(endCardModel(R, speed.analysis, GOAL_SECONDS, null, 1).scaredLine).toBe('It scared 1 person on the footpath (−5 city score).');
    expect(base.scaredLine).toBe('');
  });
});

describe('the info text', () => {
  it('says scared people cost points, with the number from the constant', () => {
    expect(INFO.meters).toContain(`minus ${SCARE_COST} for each person it scares`);
    expect(INFO.meters).toContain(`at most ${SCARE_MAX}`);
    expect(INFO.meters).not.toMatch(/red light.*scares|scares.*red light/);
  });
});

describe('scene-people', () => {
  const scene = () => ({ children: [], add(...o) { this.children.push(...o); }, remove(...o) { this.children = this.children.filter((c) => !o.includes(c)); } });
  const baked = () => bakePeople(world, city, events, { seed: SEED });
  const layerFor = (s, phone, o = {}) => createPeopleLayer(s, baked(), { kit: fakePeopleKit(), drawn: tierFor({ phone }).peopleDrawn, types: tierFor({ phone }).peopleTypes, shadows: !phone, ...o });
  const shown = (s) => s.children.filter((m) => m.visible);
  const instances = (s) => s.children.reduce((n, m) => n + m.count, 0);
  it('draws one instance per person, 60 on desktop and fewer on a phone, and only the poses someone is in', () => {
    const s = scene(), layer = layerFor(s, false);
    layer.update(5);
    expect(layer.count).toBe(60);
    expect(instances(s)).toBe(60);
    expect(shown(s).every((m) => m.count > 0)).toBe(true);
    expect(layer.drawCalls).toBe(shown(s).length * 2); // drawn again in the shadow pass
    expect(shown(s).length).toBeLessThanOrEqual(4 * 3); // four types, each at most a walk frame, standing and jumping
    const sp = scene(), lp = layerFor(sp, true);
    lp.update(5);
    expect(instances(sp)).toBe(tierFor({ phone: true }).peopleDrawn);
    expect(lp.drawCalls).toBe(shown(sp).length);
    expect(sp.children.some((m) => m.castShadow)).toBe(false);
  });
  it('update places every person from the trip clock, and dispose removes the meshes', () => {
    const s = scene(), layer = layerFor(s, false);
    const frame = (t) => { layer.update(t); return s.children.map((m) => [m.count, Array.from(m.instanceMatrix.array.slice(0, m.count * 16))]); };
    const a = frame(5);
    expect(frame(5)).toEqual(a); // the same clock gives the same frame
    expect(frame(20)).not.toEqual(a);
    layer.dispose();
    expect(s.children.length).toBe(0);
  });
  it('a person jumping aside is drawn in the jump pose', () => {
    const b = baked(), sc = b.scares[0], s = scene(), layer = createPeopleLayer(s, b, { kit: fakePeopleKit(), types: 4 });
    layer.update(sc.tick + 0.5);
    const jumps = s.children.filter((m, k) => k % 8 === 7 && m.visible);
    expect(jumps.length).toBeGreaterThan(0);
  });
});

describe('the no-WebGL fallback', () => {
  it('playTrip with people still finishes at once', () => {
    let done = 0;
    createFallbackStage({ ownerDocument: { getElementById: () => null } }, 'x').playTrip({ track: {}, events, people: bakePeople(world, city, events, { seed: SEED, count: 5 }), onDone: () => done++ });
    expect(done).toBe(1);
  });
  it('the city score comes from people.js alone, so it is the same with or without a stage', () => {
    const a = bakePeople(world, city, events, { seed: SEED }).scares.length;
    createPeopleLayer({ add() {}, remove() {} }, bakePeople(world, city, events, { seed: SEED }), { kit: fakePeopleKit(), drawn: 24 }).update(10);
    expect(bakePeople(world, city, events, { seed: SEED }).scares.length).toBe(a);
  });
});

describe('the page wires people in', () => {
  const main = readFileSync(new URL('../games/city/main.js', import.meta.url), 'utf8');
  it('bakes people for a trip, passes them to the stage and feeds the city meter and end card', () => {
    expect(main).toContain('people: peopleFor(events)');
    expect(main).toContain('people: t.people');
    expect(main).toContain('hud.people.scaresAt(');
    expect(main).toContain('t.people.scares.length');
  });
  it('the end card has a scared line', () => {
    expect(readFileSync(new URL('../games/city/index.html', import.meta.url), 'utf8')).toContain('id="endScared"');
  });
});

describe('feet on the surface', () => {
  it('heights come from the surface constants', () => {
    expect(surfaceY(SURF_WALK)).toBe(Y_WALK);
    expect(surfaceY(SURF_CROSS)).toBe(Y_CROSS);
    expect(surfaceY(SURF_PARK)).toBe(Y_PARK);
    expect(Y_PARK).toBeGreaterThan(0);
  });
  it('nobody is drawn below the ground: every body starts at or above the lowest surface', () => {
    const s = { children: [], add(...o) { this.children.push(...o); }, remove() {} };
    const layer = createPeopleLayer(s, bakePeople(world, city, events, { seed: SEED }), { kit: fakePeopleKit() });
    for (const t of [0, 4, 9, 20, 33]) {
      layer.update(t);
      for (const m of s.children) for (let i = 0; i < m.count; i++) expect(m.instanceMatrix.array[i * 16 + 13]).toBeGreaterThanOrEqual(Y_PARK);
    }
  });
});

describe('the scare cap', () => {
  const A = { arrived: true, seconds: 50, offTiles: 0, redRuns: 0, wrongWays: 0 };
  it('takes at most SCARE_MAX off, so an arriving trip never scores as low as one that never arrives', () => {
    expect(SCARE_MAX).toBe(30);
    const many = trueGoal({ analysis: { ...A, offTiles: 3 }, scares: 40, goalSeconds: GOAL_SECONDS }).score;
    expect(many).toBe(60 - SCARE_MAX);
    expect(many).toBeGreaterThan(trueGoal({ analysis: { ...A, arrived: false, offTiles: 3 }, scares: 40, goalSeconds: GOAL_SECONDS }).score);
  });
});
