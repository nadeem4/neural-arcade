import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CHAMBER, START, LOST, TOUR, ALT, step, PLAIN, where, bestNames, tourLine, sameMoveTale, walkTale, CHEST_WORD } from '../concepts/state/sim.js';

const UP = 0, LEFT = 2, RIGHT = 3;

describe('lesson 5: the tiled chamber', () => {
  it('has 16 tiles, an explorer on tile 13, two chests and a pit', () => {
    expect(CHAMBER.nStates).toBe(16);
    expect(ALT).toBe('A tiled chamber of 16 numbered tiles. The explorer stands on tile 13, the big chest is on tile 4, the small chest is on tile 5 and a pit is on tile 16.');
    expect(CHEST_WORD).toBe('two');
  });

  it('settles on the best move for every tile, ties going to the lowest move', () => {
    expect(PLAIN.pol).toEqual([3, 3, 3, null, null, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, null]);
    expect(bestNames(START)).toBe('Up or Right');
    expect(bestNames(LOST)).toBe('Up');
  });

  it('says where a move leads', () => {
    expect(where(step(LOST, RIGHT))).toBe('reaches the pit');
    expect(where(step(START, RIGHT))).toBe('lands on tile 14');
    expect(where(step(START, LEFT))).toBe('bumps the wall and stays on tile 13');
  });

  it('lights three tiles and says why each best move is best', () => {
    expect(TOUR).toEqual([14, 2, 8]);
    expect(TOUR.map(tourLine)).toEqual([
      '<p><b>tile 15</b>, best move Up. Up keeps the way open to the big chest. Right would drop the explorer into the pit and lose 10.1 gold.</p>',
      '<p><b>tile 3</b>, best move Right. Right steps onto the big chest for 9.9 gold.</p>',
      '<p><b>tile 9</b>, best move Right. Right keeps the way open to the big chest. Up reaches the small chest, but for only 2.9 gold.</p>',
    ]);
  });

  it('the same move three times is fine twice and a fall on tile 15', () => {
    const steps = [START, 13, LOST].map(s => step(s, RIGHT));
    expect(sameMoveTale(steps)).toBe('The same move, Right, was fine on tiles 13 and 14: each press cost 0.1 gold of lantern oil. On tile 15 it dropped the explorer into the pit and cost 10.1 gold.');
  });

  it('tells the learner\'s walk to a chest', () => {
    const moves = [RIGHT, UP, UP, UP, RIGHT, RIGHT];
    let s = START, reward = 0;
    const steps = moves.map(a => { const r = step(s, a); s = r.s2; reward += r.r; return r; });
    expect(walkTale(steps, reward)).toBe('You sent the explorer Right, Up, Up, Up, Right, Right. It reached the big chest on tile 4 and collected 9.4 gold.');
  });
});

describe('The loop write-up', () => {
  it('has no figure', () => {
    expect(readFileSync(new URL('../concepts/loop/writeup.html', import.meta.url), 'utf8')).not.toContain('<figure');
  });
});
