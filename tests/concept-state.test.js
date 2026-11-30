import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stepEnv } from '../games/maze/sim.js';
import { ROOM, afterMove } from '../concepts/state/sim.js';

const UP = 0, LEFT = 2, RIGHT = 3;

describe('what the explorer says after one move you chose', () => {
  const move = (from, a, steps = 3, reward = 9.7) => afterMove({ from, a, res: stepEnv(ROOM, from, a), steps, reward });
  it('says the state, the action and the new state', () => {
    expect(move(12, RIGHT).say).toBe('The state was tile 13. The action was Right. The new state is tile 14.');
    expect(move(12, RIGHT).result).toBeNull();
  });
  it('says a wall keeps the state and still costs a step', () => {
    expect(move(12, LEFT).say).toBe('Left is a wall on tile 13. The state did not change, and the step still cost 0.1.');
  });
  it('reaching the treasure on tile 3 is a finished try', () => {
    expect(move(2, RIGHT, 6, 5.5)).toEqual({
      result: 'You reached the treasure in 6 steps. The reward was 5.5.',
      say: 'You reached the treasure in 6 steps, and the reward is 5.5. Look at the arrows you left behind. The best move depended on the tile you were on.',
    });
  });
  it('falling into the pit from tile 15 is a finished try and says the state made the difference', () => {
    const r = move(14, RIGHT, 3, -10.3);
    expect(r.result).toBe('On tile 15, Right fell into the pit. The reward was \u221210.3.');
    expect(r.say).toContain('The move is the same and the result is different, because the state is different. Now walk to the treasure.');
  });
});

describe('The loop write-up', () => {
  it('has no figure', () => {
    expect(readFileSync(new URL('../concepts/loop/writeup.html', import.meta.url), 'utf8')).not.toContain('<figure');
  });
});
