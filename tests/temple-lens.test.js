import { describe, it, expect } from 'vitest';
import { LAYOUT, clampTurn, MAX_TURN } from '../worlds/temple/map/layout.js';
import { cellOf, makeLens } from '../worlds/temple/lens.js';
import { ROOMS } from '../worlds/temple/rooms.js';

const GRID_STOPS = [[2, 'chamber'], [3, 'hall'], [4, 'hall'], [5, 'cavern'], [6, 'chamber'], [7, 'hall'], [8, 'mosaic']];

describe('lesson tiles on the temple floor', () => {
  for (const [stop, room] of GRID_STOPS) {
    it(`stop ${stop} (${room}): every tile lands on the same kind of cell of the map, and neighbours stay neighbours`, () => {
      const rows = ROOMS[room].rows, at = LAYOUT[stop];
      expect(at.room).toBe(room);
      rows.forEach((row, r) => [...row].forEach((ch, c) => {
        const [x, z] = cellOf(at, r, c), cell = at.rows[z - at.z][x - at.x];
        if (ch === 'P' || ch === '#' || ch === 'g') expect(cell, `${room} ${r},${c}`).toBe(ch);
        else expect(['.', 'T', 'N'], `${room} ${r},${c}`).toContain(cell);
        const [x2, z2] = cellOf(at, r, c + 1);
        if (c + 1 < row.length) expect(Math.abs(x2 - x) + Math.abs(z2 - z)).toBe(1);
        const [x3, z3] = cellOf(at, r + 1, c);
        if (r + 1 < rows.length) expect(Math.abs(x3 - x) + Math.abs(z3 - z)).toBe(1);
      }));
    });
  }
});

describe('turning the view', () => {
  it('clamps at 0.7 rad either way', () => {
    expect(MAX_TURN).toBe(0.7);
    expect(clampTurn(5)).toBe(0.7);
    expect(clampTurn(-5)).toBe(-0.7);
    expect(clampTurn(0.3)).toBe(0.3);
  });
});

describe('no WebGL 2', () => {
  it('makeLens gives nothing, so the view stays the 2D room', async () => {
    const gl = { getContext: () => null };
    expect(await makeLens(gl, 2, { nCols: 4, nRows: 4 })).toBeNull();
  });
});
