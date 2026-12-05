import { describe, it, expect } from 'vitest';
import { RUN, TRAP, STUCK, runRow, curveSvg } from '../concepts/dqn/sim.js';
import { tile } from '../games/maze/lesson-room.js';

describe('lesson 19: a network in the cavern', () => {
  it('the table rows give the mean and the worst of the last 15 checks of each way of training', () => {
    expect(runRow('One step at a time', RUN.plain)).toEqual(['One step at a time', '120.7 of 134', '69 of 134']);
    expect(runRow('Journal', RUN.mem)).toEqual(['Journal', '130.9 of 134', '112 of 134']);
    expect(runRow('Older copy', RUN.frz)).toEqual(['Older copy', '120.2 of 134', '83 of 134']);
    expect(runRow('Journal and older copy', RUN.both)).toEqual(['Journal and older copy', '130.5 of 134', '107 of 134']);
  });
  it('the opening corner is tile 60 and the hand-picked clues bump the wall six times', () => {
    expect(tile(TRAP)).toBe('tile 60');
    expect(STUCK).toHaveLength(6);
    expect(STUCK.every(c => c.s2 === TRAP)).toBe(true);
  });
  it('a curve states where each run ends, and names the dashed and solid lines', () => {
    const svg = curveSvg([RUN.plain, RUN.mem], ['One step at a time', 'With the journal']);
    expect(svg).toContain('One step at a time: tiles that reach the chest at each of 30 checks, ending at 128 of 134.');
    expect(svg).toContain('With the journal: tiles that reach the chest at each of 30 checks, ending at 134 of 134.');
    expect(svg).toContain('Dashed: one step at a time. Solid: with the journal.');
  });
});
