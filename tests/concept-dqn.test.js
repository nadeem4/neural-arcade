import { describe, it, expect } from 'vitest';
import { CARDS, settingKey } from '../concepts/dqn/sim.js';
import { shownTry, tryLabel, R } from '../games/balance/stage-view.js';
const full = c => c.body() + (c.sums?.() ?? '');

describe('lesson 19 cards', () => {
  it('card 1 trains the network alone and shows its best try and its 0.3 seconds', () => {
    expect(CARDS[0].key).toBe('plain');
    const b = full(CARDS[0]);
    for (const s of ['3.0 seconds', '279', '0.3 seconds']) expect(b).toContain(s);
  });
  it('card 1 replays the luckiest try of the plain run and its label says so', () => {
    expect(shownTry('plain')).toBe(R.plain.best);
    expect(tryLabel('plain')).toBe('Luckiest try: 3.0 s');
    expect(tryLabel('both')).toBe('Last try: 20.0 s');
  });
  it('card 2 shows the push and its target with and without the frozen copy', () => {
    const b = full(CARDS[1]);
    for (const s of ['\u22120.820', '\u22120.725', '\u22120.712', '\u22120.699', '\u22120.728', '0.012 apart', 'within 0.003']) expect(b).toContain(s);
  });
  it('the two switches pick one of the four recorded settings', () => {
    expect(settingKey(false, false)).toBe('plain');
    expect(settingKey(true, false)).toBe('mem');
    expect(settingKey(false, true)).toBe('frz');
    expect(settingKey(true, true)).toBe('both');
  });
});
