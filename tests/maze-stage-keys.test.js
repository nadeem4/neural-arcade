import { describe, it, expect } from 'vitest';
import { arrowAction } from '../games/maze/stage-view.js';

describe('arrow keys on a maze stage', () => {
  it('press the pad button of the same direction and nothing else does', () => {
    expect(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].map(arrowAction)).toEqual([0, 1, 2, 3]);
    expect(arrowAction('a')).toBeUndefined();
  });
});
