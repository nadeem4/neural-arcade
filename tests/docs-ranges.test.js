import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { flatLessons } from '../assets/tracks/model.js';

const last = Math.max(...flatLessons().filter(l => l.trackId === 'reinforcement-learning' && l.status === 'live').map(l => l.n));
const DOCS = ['CLAUDE.md', 'DESIGN.md', 'docs/internals.md', 'docs/layout.md'];

describe('docs lesson ranges', () => {
  it.each(DOCS)('%s has no range ending at the lesson before the last live one', f => {
    const text = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    expect(text.match(new RegExp(`(?<!Physical AI lessons )\\b[15] to ${last - 1}\\b`, 'g'))).toBeNull();
  });
});
