import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BANK } from '../worlds/temple/sound.js';

const dir = fileURLToPath(BANK.base);
const played = ['step', 'coins', 'pit', 'tick', 'stone', 'chime', 'creak'];

describe('temple sound bank', () => {
  it('has a file on disk for every cue the stage and the map play, and for the bed', () => {
    expect(Object.keys(BANK.cues).sort()).toEqual([...played].sort());
    for (const f of [...Object.values(BANK.cues), BANK.bed]) expect(existsSync(dir + f), f).toBe(true);
  });

  it('lists every file in the licence note', () => {
    const note = readFileSync(dir + 'LICENSE-sound.txt', 'utf8');
    for (const f of [...Object.values(BANK.cues), BANK.bed]) expect(note, f).toContain(f);
  });
});
