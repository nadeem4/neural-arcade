import { describe, it, expect } from 'vitest';
import { CARDS, COLS } from '../concepts/function-approximation/sim.js';
import { shownTry, R } from '../games/balance/stage-view.js';
const full = c => c.body() + (c.sums?.() ?? '');

describe('lesson 18 cards', () => {
  it('card 1 trains the table of 100 slices and shows its cells and its 0.7 seconds', () => {
    expect(CARDS[0].key).toBe('t100');
    const b = full(CARDS[0]);
    for (const s of ['100,000,000 cells', '6,034', '4,401', '0.7 seconds']) expect(b).toContain(s);
  });
  it('a card plays the last try when the cart held the pole, else the best try', () => {
    expect(shownTry('t100')).toBe(R.t100.best);
    expect(shownTry('both')).toBe(R.both.last);
  });
  it('card 2 shows the taught moment and the moment next to it move together', () => {
    const b = full(CARDS[1]);
    for (const s of ['\u22120.820', '\u22120.893', '\u22120.819']) expect(b).toContain(s);
  });
  it('the live table keeps 58 numbers for the network and 2 per cell for a table', () => {
    const cols = Object.fromEntries(COLS.map(([h, f]) => [h, f]));
    expect(cols['Numbers it keeps']('both')).toBe(58);
    expect(cols['Numbers it keeps']('t10')).toBe('20,000');
    expect(cols['Numbers it keeps']('t100')).toBe('200,000,000');  });
});
