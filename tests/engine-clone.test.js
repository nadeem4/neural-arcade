import { describe, it, expect } from 'vitest';
import { makeNet, fit, act } from '../engine/clone.js';

const data = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => ({ input: [a, b], target: [a - b, (a + b) / 2 - .25] }));

describe('engine/clone', () => {
  it('fit lowers the loss and act then gives the move for a place it was trained on', () => {
    const net = makeNet([2, 8, 2], 5), loss = fit(net, data, 300, { seed: 3, lr: .1 });
    expect(loss).toHaveLength(300);
    expect(loss.at(-1)).toBeLessThan(loss[0] / 10);
    const [x, y] = act(net, [1, 0]);
    expect(x).toBeCloseTo(1, 1);
    expect(y).toBeCloseTo(.25, 1);
  });

  it('the same seeds give the same net, and another seed gives another', () => {
    const a = makeNet([2, 4, 2], 7), b = makeNet([2, 4, 2], 7), c = makeNet([2, 4, 2], 8);
    fit(a, data, 5, { seed: 1, lr: .1 }); fit(b, data, 5, { seed: 1, lr: .1 });
    expect(act(a, [1, 1])).toEqual(act(b, [1, 1]));
    expect(act(c, [1, 1])).not.toEqual(act(makeNet([2, 4, 2], 7), [1, 1]));
  });
});
