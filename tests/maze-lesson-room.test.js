import { describe, it, expect } from 'vitest';
import { makeRoom, run, NAMES, tile } from '../games/maze/lesson-room.js';

const ROOM = makeRoom(['...T', '....', '....', 'S..P']);
const RIGHT = 3, UP = 0, LEFT = 2;

describe('makeRoom', () => {
  it('reads the start from S and turns S into floor', () => {
    expect(ROOM).toMatchObject({ nRows: 4, nCols: 4, nStates: 16, start: 12 });
    expect(ROOM.cells[12]).toBe('.');
    expect(ROOM.cells[3]).toBe('T');
  });
});

describe('run', () => {
  it('follows a policy to the treasure and adds the rewards, discounted', () => {
    const r = run(ROOM, s => (s % 4 === 0 && s > 0 ? UP : RIGHT), { g: 0.9 });
    expect(r.outcome).toBe('big');
    expect(r.steps).toHaveLength(6);
    expect(r.ret).toBeCloseTo(5.44, 2);
  });
  it('Right on tile 3 gives 9.9 and Right on tile 15 gives -10.1', () => {
    expect(run({ ...ROOM, start: 2 }, () => RIGHT, { g: 1 }).ret).toBeCloseTo(9.9);
    expect(run({ ...ROOM, start: 14 }, () => RIGHT, { g: 1 }).ret).toBeCloseTo(-10.1);
  });
  it('repeating a move that hits a wall ends as a loop, after one step', () => {
    const r = run(ROOM, () => LEFT, { g: 1 });
    expect(r.outcome).toBe('loop');
    expect(r.steps).toHaveLength(1);
  });
  it('ends as a loop when the policy has no action for a tile', () => {
    expect(run(ROOM, () => null).outcome).toBe('loop');
  });
  it('stops at the cap', () => {
    expect(run(ROOM, () => LEFT, { cap: 3, slip: true, rng: () => 0.9 }).outcome).toBe('cap');
  });
  it('with slip, a move slides to a side when the first draw is under 0.2 and the second picks the side', () => {
    const draws = [0.1, 0.1];
    const r = run(ROOM, () => RIGHT, { slip: true, rng: () => draws.shift() ?? 0.9, cap: 1 });
    expect(r.steps[0].a).toBe(UP);
  });
});

describe('labels', () => {
  it('names the tiles from 1 and the four moves', () => {
    expect(tile(12)).toBe('tile 13');
    expect(NAMES).toEqual(['Up', 'Down', 'Left', 'Right']);
  });
});
