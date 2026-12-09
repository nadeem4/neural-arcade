import { describe, it, expect } from 'vitest';
import { search, toggle, centre, tileAt, longer, FIX, GATE, START, GOAL, WORDS } from '../concepts/path-planning/sim.js';

// 5 by 3 tiles, numbered along each row from the top left: start 5 (left, middle row), goal 9 (right, middle row).
const ROOM = { W: 5, H: 3, start: 5, goal: 9 };
const room = (blocked, guess) => search(new Set(blocked), guess, ROOM);

describe('lesson 9, the search', () => {
  it('finds a shortest way, and goes round a crate in the middle', () => {
    expect(room([], false).path).toEqual([5, 6, 7, 8, 9]);
    const r = room([7], false);
    expect(r.len).toBe(6);
    expect(r.path).toEqual([5, 6, 11, 12, 13, 14, 9]);
  });

  it('with the goal first it finds a way of the same length and opens fewer tiles', () => {
    expect(room([7], true).len).toBe(6);
    expect(room([7], true).n).toBe(7);
    expect(room([7], false).n).toBe(14);
  });

  it('in the lesson room the goal-first search opens fewer tiles, so the sentence says "instead of"', () => {
    const bfs = search(new Set(FIX), false), astar = search(new Set(FIX), true);
    expect([bfs.n, bfs.len, astar.n, astar.len]).toEqual([81, 13, 14, 13]);
    expect(WORDS.goalTale(astar, bfs)).toBe('With "Goal first" the search opened 14 tiles instead of 81. The way it found is 13 steps long, the same length as before.');
  });

  it('with the GATE crates the way is longer, so scene 3 can finish', () => {
    const r = search(new Set([...FIX, ...GATE]), true);
    expect([r.n, r.len, longer(r)]).toEqual([48, 19, true]);
    expect(longer(search(new Set(FIX), true))).toBe(false);
    expect(WORDS.blockTale({ ...r, added: 3 })).toContain('48 tiles and found a new way that is 19 steps long, instead of 13 steps');
  });

  it('with both gaps in the middle wall blocked there is no way through, and the sentences say so', () => {
    const r = search(new Set([...FIX, 4 * 12 + 6, 3 * 12 + 6, 8 * 12 + 6]), true);
    expect(r.path).toBeNull();
    expect(WORDS.blockTask(r)).toContain('so there is no way through');
    expect(WORDS.none).toBe('No way through');
    expect(room([2, 7, 12], true).path).toBeNull();
  });

  it('the task asks for a longer way, notes crates that are not in the way, and calls the longer way longer', () => {
    expect(WORDS.blockTask(null)).toContain('at least 3 crates');
    expect(WORDS.blockTask({ path: [], len: 13 })).toContain('The new way is still 13 steps long');
    expect(WORDS.blockTask({ path: [], len: 19 })).toBe('Your crates forced a longer way.');
  });
});

describe('lesson 9, the crates', () => {
  it('a tap adds a crate, and a tap on one of your crates takes it away', () => {
    const a = toggle([], 10);
    expect(a.mine).toEqual([10]);
    expect(toggle(a.mine, 10).mine).toEqual([]);
  });

  it('a tap on a fixed crate, the start or the goal changes nothing', () => {
    for (const i of [6, 51, 48, 59]) expect(toggle([10], i)).toEqual({ mine: [10] });
  });

  it('a twenty-first crate is refused, with the sentence "No more crates", and the twentieth is placed', () => {
    const nineteen = [0, 1, 2, 3, 4, 5, 7, 8, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106];
    expect(nineteen).toHaveLength(19);
    const full = toggle(nineteen, 107);
    expect(full.mine).toHaveLength(20);
    const refused = toggle(full.mine, 9);
    expect(refused).toEqual({ mine: full.mine, full: true });
    expect(WORDS.full).toBe('No more crates');
    expect(WORDS.crates(20)).toBe('Your crates: 20 of 20');
  });

  it('a tile and the map metres of its middle are the same place', () => {
    expect(centre(START)).toEqual([.5, 4.5]);
    expect(centre(GOAL)).toEqual([11.5, 4.5]);
    expect(tileAt({ x: .5, y: 4.5 })).toBe(48);
    expect(tileAt({ x: 11.9, y: .1 })).toBe(8 * 12 + 11);
  });
});

describe('lesson 9, the table', () => {
  it('has three rows, the last named for the crates added', () => {
    const rows = WORDS.endRows({ n: 81, len: 13 }, { n: 14, len: 13 }, { n: 48, len: 19, added: 1 });
    expect(rows).toEqual([['Plain outward', 81, 13], ['Goal first', 14, 13], ['Goal first, with 1 new crate', 48, 19]]);
  });
});
