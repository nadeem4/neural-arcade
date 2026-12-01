import { describe, it, expect } from 'vitest';
import { CARDS, NAMES, COLS, HINT, PICK_HTML, settingKey } from '../concepts/dqn/sim.js';

describe('lesson 19 cards', () => {
  it('card 1 trains the network alone and shows its best try and its 0.3 seconds', () => {
    expect(CARDS[0].key).toBe('plain');
    const b = CARDS[0].body();
    for (const s of ['3.0 seconds', '279', '0.3 seconds']) expect(b).toContain(s);
  });
  it('card 2 shows the push and its target with and without the frozen copy', () => {
    const b = CARDS[1].body();
    for (const s of ['\u22120.820', '\u22120.725', '\u22120.712', '\u22120.699', '\u22120.728', '0.012 apart', 'within 0.003']) expect(b).toContain(s);
  });
  it('card 3 is the live card with two switches that start off, and a row for each of the four settings', () => {
    expect(CARDS[2].key).toBeUndefined();
    expect(CARDS[2].body()).toContain('Memory: off');
    expect(CARDS[2].body()).toContain('Frozen copy: off');
    expect(PICK_HTML).not.toContain('aria-pressed="true"');
    expect(Object.keys(NAMES)).toEqual(['plain', 'mem', 'frz', 'both']);
    expect(NAMES.both).toBe('With the memory and the frozen copy');
    expect(COLS).toEqual([]);
    expect(HINT).toBe('Both switches are off. Turn one on, or press Train 300 tries.');
  });
  it('the two switches pick one of the four recorded settings', () => {
    expect(settingKey(false, false)).toBe('plain');
    expect(settingKey(true, false)).toBe('mem');
    expect(settingKey(false, true)).toBe('frz');
    expect(settingKey(true, true)).toBe('both');
  });
});
