import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PRESETS } from '../games/runner/sim.js';
import { createSession, finish, shown, meanScores, TARGET } from '../concepts/learning-by-reward/sim.js';

const learnAll = s => { while (s.trainer.tries < TARGET) s.learnBatch(); };

describe('learning by reward on Coin Runner', () => {
  it('watched tries before learning: three fall in pit 1, the fourth runs out of time', () => {
    const s = createSession();
    const seen = [1, 2, 3, 4].map(() => shown(finish(s.watch())));
    expect(seen.map(x => x.score)).toEqual([3.5, 3.9, 3.8, 12.9]);
    expect(seen.slice(0, 3).map(x => x.what)).toEqual(Array(3).fill('fell in pit 1'));
    expect(seen[3].what).toBe('ran out of time');
  });

  it('after 3,000 tries the hero reaches the flag with the same score on every replay, watched or not', () => {
    const plain = createSession();
    learnAll(plain);
    const watched = createSession();
    for (let i = 0; i < 3; i++) finish(watched.watch());
    learnAll(watched);
    for (const s of [plain, watched]) {
      for (let i = 0; i < 2; i++) {
        const r = finish(s.watch());
        expect(r.outcome).toBe('finished');
        expect(shown(r).score).toBe(72.5);
        expect(r.coins).toBe(3);
      }
    }
    expect(watched.trainer.history).toEqual(plain.trainer.history);
  });

  it('learns in batches of 12 and stops at 3,000', () => {
    const s = createSession();
    s.learnBatch(); s.learnBatch();
    expect(s.trainer.tries).toBe(24);
    learnAll(s);
    s.learnBatch();
    expect(s.trainer.tries).toBe(TARGET);
  });

  it('the chart is the mean score of each 20 tries and rises from about 7 to about 72', () => {
    const s = createSession();
    learnAll(s);
    const line = meanScores(s.trainer.history);
    expect(line).toHaveLength(150);
    expect(line[0]).toBeLessThan(15);
    expect(line.at(-1)).toBeGreaterThan(68);
    expect(Math.max(...line)).toBeLessThan(80);
    expect(meanScores(s.trainer.history, 100)).toEqual(line.slice(100));
  });

  it('the points on the page are the Balanced points', () => {
    const html = readFileSync(new URL('../concepts/learning-by-reward/stage.html', import.meta.url), 'utf8');
    const shownPoints = [...html.matchAll(/<b( class="rs-neg")?>\+?([\d.]+) points?<\/b>/g)].map(m => (m[1] ? -1 : 1) * Number(m[2]));
    const r = PRESETS.balanced.rules;
    expect(shownPoints).toEqual([r.flag, r.progress, r.coin, r.second, -r.death]);
  });
});
