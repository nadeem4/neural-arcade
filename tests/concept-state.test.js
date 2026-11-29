import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stepEnv } from '../games/maze/sim.js';
import { ROOM, repeatMove, sayMove } from '../concepts/state/sim.js';
import { flatLessons } from '../assets/tracks/model.js';

const UP = 0, LEFT = 2, RIGHT = 3;

describe('one move, every tile', () => {
  it('Right on tile 3 gives 9.9 and Right on tile 15 gives -10.1, as the write-up says', () => {
    const w = readFileSync(new URL('../concepts/state/writeup.html', import.meta.url), 'utf8');
    for (const [from, sum] of [[2, '-0.1 + 10 = 9.9'], [14, '-0.1 - 10 = -10.1']]) {
      expect(stepEnv(ROOM, from, RIGHT).r).toBeCloseTo(+sum.split('= ')[1]);
      expect(w).toContain(`<td data-math>${sum}</td>`);
    }
  });
  it('repeating Right falls into the pit after three steps', () => {
    const r = repeatMove(RIGHT);
    expect(r.outcome).toBe('pit');
    expect(r.say).toContain('It repeated Right and fell into the pit after 3 steps.');
    expect(r.result).toBe('Always Right fell into the pit after 3 steps. The reward was −10.3.');
  });
  it('repeating Up ends against the wall on tile 1, and Left never moves', () => {
    expect(repeatMove(UP).say).toContain('It repeated Up and now it stands against the wall on tile 1.');
    expect(repeatMove(LEFT).say).toContain('Left is a wall on tile 13, so the explorer does not move at all.');
  });
});

describe('one move at a time', () => {
  const step = (from, a, policy = []) => sayMove({ from, a, res: stepEnv(ROOM, from, a), steps: 3, reward: 9.7, policy });
  it('says the state, the action and the new state', () => {
    expect(step(12, RIGHT)).toBe('The state was tile 13. The action was Right. The new state is tile 14.');
  });
  it('says a wall keeps the state and still costs a step', () => {
    expect(step(12, LEFT)).toBe('Left is a wall on tile 13. The state did not change, and the step still cost 0.1.');
  });
  it('names the moves left behind when the treasure is reached', () => {
    const policy = Array(16).fill(null); policy[1] = UP; policy[0] = RIGHT; policy[2] = RIGHT;
    expect(step(2, RIGHT, policy)).toContain('you used Right and Up. The best move depended on the tile you were on.');
  });
  it('says the pit ended the try', () => {
    expect(step(14, RIGHT)).toContain('The explorer fell into the pit. On tile 15, Right ends the try');
  });
});

describe('Treasure Room lesson write-ups', () => {
  const lessons = flatLessons().filter((l) => l.status === 'live' && l.level);
  it.each(lessons.map((l) => l.id))('%s shows its idea in one code block after the first h2', (id) => {
    const w = readFileSync(new URL(`../concepts/${id}/writeup.html`, import.meta.url), 'utf8');
    expect(w.match(/<pre class="code">/g)).toHaveLength(1);
    expect(w.indexOf('<h2>')).toBeGreaterThan(-1);
    expect(w.indexOf('<pre class="code">')).toBeGreaterThan(w.indexOf('<h2>'));
  });
  it('The loop has no figure', () => {
    expect(readFileSync(new URL('../concepts/loop/writeup.html', import.meta.url), 'utf8')).not.toContain('<figure');
  });
});

describe('state page file', () => {
  const html = readFileSync(new URL('../concepts/state/index.html', import.meta.url), 'utf8');
  it('is a maze lesson: no three.js, no import map', () => {
    expect(html).toContain('maze-stage');
    expect(html).not.toContain('importmap');
  });
});
