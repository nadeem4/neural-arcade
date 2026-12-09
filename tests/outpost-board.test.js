import { describe, it, expect } from 'vitest';
import { yardXZ, fit, metres, boardPoint } from '../worlds/outpost/board.js';

const AREA = { x: 0, y: 40, w: 408, h: 248 };
const YARD = [10, 6];

describe('the board maps', () => {
  it('yardXZ puts map (0, 0) at the near-left corner of the slab and (W, H) at the far-right, centred on x 0', () => {
    expect(yardXZ(0, 0, YARD)).toEqual([-5, 4.5]);
    expect(yardXZ(10, 6, YARD)).toEqual([5, -1.5]);
    expect(yardXZ(2, 1, [4, 2])).toEqual([0, 1.5]);
    expect(yardXZ(3, 0, [3, 8])).toEqual([1.5, 5.5]);
  });

  it('fit scales the yard to the clear area with 4 px to spare and centres it in the spare width', () => {
    const f = fit({ x: 0, y: 40, w: 808, h: 248 }, YARD);
    expect([f.s, f.ox, f.oy]).toEqual([40, 204, 44]);
    expect([f.X(10), f.Y(6)]).toEqual([604, 44]);
  });

  it('metres inverts fit at the four corners and the centre of the yard', () => {
    expect(metres({ x: 4, y: 284 }, AREA, YARD)).toEqual({ x: 0, y: 0 });
    expect(metres({ x: 404, y: 284 }, AREA, YARD)).toEqual({ x: 10, y: 0 });
    expect(metres({ x: 4, y: 44 }, AREA, YARD)).toEqual({ x: 0, y: 6 });
    expect(metres({ x: 404, y: 44 }, AREA, YARD)).toEqual({ x: 10, y: 6 });
    expect(metres({ x: 204, y: 164 }, AREA, YARD)).toEqual({ x: 5, y: 3 });
  });

  it('metres clamps a tap outside the yard to its edge', () => {
    expect(metres({ x: -50, y: 900 }, AREA, YARD)).toEqual({ x: 0, y: 0 });
    expect(metres({ x: 999, y: -10 }, AREA, YARD)).toEqual({ x: 10, y: 6 });
  });

  it('boardPoint maps the centre and corners of the yard with y up, and leaves a point outside the yard outside', () => {
    expect(boardPoint({ x: 204, y: 164 }, AREA, YARD)).toEqual({ x: 5, y: 3 });
    expect(boardPoint({ x: 4, y: 284 }, AREA, YARD)).toEqual({ x: 0, y: 0 });
    expect(boardPoint({ x: 404, y: 44 }, AREA, YARD)).toEqual({ x: 10, y: 6 });
    expect(boardPoint({ x: -36, y: 324 }, AREA, YARD)).toEqual({ x: -1, y: -1 });
    expect(boardPoint({ x: 444, y: 4 }, AREA, YARD)).toEqual({ x: 11, y: 7 });
  });
});
