import { describe, it, expect } from 'vitest';
import runs from '../games/maze/cavern-runs.js';
import { recordCavern } from '../games/maze/cavern-data.js';
import { CFLOOR, CAVERN, greedyWalk } from '../games/maze/cavern.js';
import { NAMES } from '../games/maze/lesson-room.js';

const { fa, dqn } = runs;
const printed = tiles => tiles.map(s => s + 1);

describe('the recorded cavern runs behind lessons 18 and 19', () => {
  it('cavern-runs.js matches a fresh recording (re-run node games/maze/cavern-data.js if the learners changed)', () => {
    expect(JSON.parse(JSON.stringify(recordCavern()))).toEqual(runs);
  }, 60000);

  it('lesson 18 learns the weights 1.03, 5.57 and -3.63 from 40 walks: 206 moves tried on 107 tiles of 134', () => {
    expect(fa.w.map(x => +x.toFixed(2))).toEqual([1.03, 5.57, -3.63]);
    expect([CFLOOR.length, CAVERN.cells.filter(c => c === 'P').length, CFLOOR.length * 4]).toEqual([134, 9, 536]);
    expect([fa.tried, fa.seen]).toEqual([206, 107]);
  });
  it('lesson 18 arrows reach the chest from 126 tiles; the 8 lost tiles are 11, 12, 23, 24, 35, 36, 48 and 60 as printed', () => {
    expect(fa.ok).toHaveLength(126);
    expect(printed(fa.lost)).toEqual([11, 12, 23, 24, 35, 36, 48, 60]);
  });
  it('lesson 19 walks out of tile 60 with Left, Down four times, Right, then Down to the chest', () => {
    const walk = greedyWalk(s => dqn.both.act[s], 59);
    expect(walk.map(c => NAMES[c.a])).toEqual(['Left', 'Down', 'Down', 'Down', 'Down', 'Right', 'Down', 'Down', 'Down']);
    expect(walk.at(-1).outcome).toBe('big');
  });
});
