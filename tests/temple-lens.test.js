import { describe, it, expect } from 'vitest';
import { LAYOUT, clampTurn, lessonDist } from '../worlds/temple/map/layout.js';
import { cellOf, tileCell, chestCols, makeLens, whenLoaded } from '../worlds/temple/lens.js';
import { makeRoom } from '../games/maze/lesson-room.js';
import { turnCell } from '../worlds/temple/draw.js';
import { ROOMS } from '../worlds/temple/rooms.js';

const GRID_STOPS = [[2, 'chamber'], [3, 'hall'], [4, 'hall'], [5, 'cavern'], [6, 'chamber'], [7, 'hall'], [8, 'mosaic']];

describe('lesson tiles on the temple floor', () => {
  for (const [stop, room] of GRID_STOPS) {
    it(`stop ${stop} (${room}): every tile lands on the same kind of cell of the map`, () => {
      const rows = ROOMS[room].rows, at = LAYOUT[stop];
      expect(at.room).toBe(room);
      rows.forEach((row, r) => [...row].forEach((ch, c) => {
        const [x, z] = cellOf(at, r, c), cell = at.rows[z - at.z][x - at.x];
        if (ch === 'P' || ch === '#' || ch === 'g') expect(cell, `${room} ${r},${c}`).toBe(ch);
        else expect(['.', 'T', 'N'], `${room} ${r},${c}`).toContain(cell);
      }));
    });
  }
});

describe('corridor tiles on the temple floor', () => {
  it('stop 0: each tile lands on a floor cell of the map and each pit on a pit cell', () => {
    const at = LAYOUT[0];
    expect(at.room).toBe('corridor');
    ROOMS.corridor.rows.forEach((row, r) => [...row].forEach((ch, c) => {
      const [x, z] = cellOf(at, r, c), cell = at.rows[z - at.z][x - at.x];
      expect(cell, `corridor ${r},${c}`).toBe(ch === 'P' ? 'P' : '.');
    }));
  });
});

describe('chest room tiles on the temple floor', () => {
  it('stop 1: chest i of the lesson is the i-th chest cell of the map, left to right', () => {
    const at = LAYOUT[1];
    expect(at.room).toBe('chest-room');
    expect(chestCols(1)).toEqual([0, 2, 4]);
    for (const c of chestCols(1)) { const [x, z] = cellOf(at, 0, c); expect(at.rows[z - at.z][x - at.x]).toBe('C'); }
  });
});

describe('room view tiles on the temple floor', () => {
  for (const [stop, room] of GRID_STOPS) {
    it(`stop ${stop} (${room}): the tile in lesson row R, column C is the map cell [x + C, z + R]`, () => {
      const rows = ROOMS[room].rows, map = makeRoom(rows), at = LAYOUT[stop];
      rows.forEach((row, R) => [...row].forEach((ch, C) => {
        const { r, c } = turnCell(map, R * row.length + C);
        expect(tileCell(at, map.nCols, r, c), `${room} ${R},${C}`).toEqual([at.x + C, at.z + R]);
      }));
    });
  }
});

describe('turning the view', () => {
  it('clamps at 0.7 rad either way', () => {
    expect(clampTurn(5)).toBe(0.7);
    expect(clampTurn(-5)).toBe(-0.7);
    expect(clampTurn(0.3)).toBe(0.3);
  });
});

describe('fitting a lesson room', () => {
  it('the floor corners fill 85% of the limiting side of the free rectangle', () => {
    const yaw = 0.678, tilt = 0.898, tx = 0.9, ty = 0.5, W = 12, D = 8;
    const dist = lessonDist(W, D, yaw, tilt, tx, ty, 0.85);
    const dir = [Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)];
    const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = [-Math.sin(yaw) * Math.sin(tilt), Math.cos(tilt), -Math.cos(yaw) * Math.sin(tilt)];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const xs = [], ys = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = [sx * W / 2, 0, sz * D / 2], depth = dist - dot(p, dir);
      xs.push(dot(p, right) / depth); ys.push(dot(p, up) / depth);
    }
    const worst = Math.max(...xs.map(Math.abs)) / tx, worstY = Math.max(...ys.map(Math.abs)) / ty;
    expect(Math.max(worst, worstY)).toBeCloseTo(0.85, 3);
  });
});

describe('no WebGL 2', () => {
  it('makeLens gives nothing, so the view stays the 2D room', async () => {
    const gl = { getContext: () => null };
    expect(await makeLens(gl, 2, { nCols: 4, nRows: 4 })).toBeNull();
  });
});

describe('whenLoaded', () => {
  it('settles at once, with nothing counted, when no view asked for the scene', async () => {
    const seen = [];
    await whenLoaded((d, t) => seen.push([d, t]));
    expect(seen).toEqual([[0, 1]]);
  });
});
