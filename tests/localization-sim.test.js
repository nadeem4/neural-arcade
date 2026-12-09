import { describe, it, expect } from 'vitest';
import { makeRun, run, stats, resample, good, WORDS, CENTRE, AUTO_MISS, AUTO_HIT } from '../concepts/localization/sim.js';
import { mulberry32 } from '../engine/rng.js';

describe('lesson 8, the cloud of guesses', () => {
  const off = run(false), on = run(true, CENTRE);

  it('wheels alone end with a wider cloud, further from the robot, than the drive with the beacon in the middle', () => {
    expect(off.width).toBeGreaterThan(on.width);
    expect(off.error).toBeGreaterThan(on.error);
    expect(off.width).toBeGreaterThan(1);
  });

  it('stats is the guesses\' root-mean-square spread about their mean and the distance of that mean from the robot', () => {
    const P = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 3 }, { x: 4, y: 3 }];
    const s = stats(P, { x: 2, y: 1.5 });
    expect(s.width).toBeCloseTo(2.5, 12);
    expect(s.error).toBeCloseTo(0, 12);
    expect(stats(P, { x: 5, y: 1.5 }).error).toBeCloseTo(3, 12);
  });

  it('the sentences quote the width and error the run ended with', () => {
    expect(WORDS.wheelsTale(off)).toContain(`${off.width.toFixed(1)} metres wide`);
    expect(WORDS.wheelsTale(off)).toContain(`${off.error.toFixed(1)} metres from the robot`);
    const tale = WORDS.beaconTale(on, off);
    expect(tale).toContain(`${on.width.toFixed(1)} metres wide, against ${off.width.toFixed(1)} metres`);
    expect(tale).toContain(`${on.error.toFixed(1)} metres from the robot, against ${off.error.toFixed(1)} metres`);
  });

  it('a run keeps 300 guesses, and a reading drops the guesses at the wrong distance and copies the rest', () => {
    const r = makeRun(true, CENTRE);
    for (let i = 0; i < 40; i++) { r.step(); expect(r.P).toHaveLength(300); }
    const P = [{ x: 4, y: 3, h: 0 }, { x: 1, y: 3, h: 0 }, { x: 4.1, y: 3, h: 0 }];
    const kept = resample(P, { x: 5, y: 3 }, 1, mulberry32(3));
    expect(kept).toHaveLength(3);
    expect(kept.every(p => p.x > 3.5)).toBe(true);
  });

  it('a drive ends at the last corner and not before', () => {
    const r = makeRun(false, CENTRE);
    let n = 0, out;
    while (!(out = r.step())) n++;
    expect(r.done).toBe(true);
    expect(n).toBeGreaterThan(300);
    expect(Math.hypot(r.t.x - 8.5, r.t.y - 5)).toBeLessThan(0.3);
    expect(out.avg).toBeGreaterThan(0);
  });
});

describe('lesson 8, where the beacon goes', () => {
  it('the recorded first drive at (0.3, 3) does not stay under half a metre wide on average and the second at (5, 3.5) does', () => {
    const miss = run(true, AUTO_MISS), hit = run(true, AUTO_HIT);
    expect(miss.avg).toBeGreaterThan(0.5);
    expect(hit.avg).toBeLessThanOrEqual(0.5);
    expect(good(miss)).toBe(false);
    expect(good(hit)).toBe(true);
  });

  it('a spot near the middle wins and a spot at the edge loses, so a tap can find a win in a fair share of the yard', () => {
    const wins = [];
    for (const x of [1, 3, 5, 7, 9]) for (const y of [1, 3, 5]) if (good(run(true, { x, y }))) wins.push([x, y]);
    expect(wins.length).toBeGreaterThanOrEqual(2);
    expect(wins.length).toBeLessThanOrEqual(8);
    expect(wins).toContainEqual([5, 3]);
    expect(wins).not.toContainEqual([1, 1]);
  });

  it('after two drives the sentence names the best place and the worst of the drives, and after one it names only the best', () => {
    const miss = run(true, AUTO_MISS), hit = run(true, AUTO_HIT);
    const two = WORDS.placeTale([miss, hit]);
    expect(two).toContain('The best place was (5.0, 3.5)');
    expect(two).toContain('The worst of your 2 drives, at (0.3, 3.0)');
    expect(two).toContain(`${miss.avg.toFixed(1)} metres wide on average and ${miss.error.toFixed(1)} metres off at the end`);
    expect(WORDS.placeTale([hit])).not.toContain('worst');
    expect(WORDS.placeTale([hit, run(true, AUTO_HIT)])).not.toContain('worst');
  });

  it('the table lists a drive per row and the last scene compares the two recorded drives with the learner\'s last', () => {
    const miss = run(true, AUTO_MISS);
    expect(WORDS.placeRow(miss)).toEqual(['(0.3, 3.0)', `${miss.avg.toFixed(1)} metres`, `${miss.error.toFixed(1)} metres`]);
    expect(WORDS.endRows(off0(), off0(), miss).map(r => r[0])).toEqual(['Wheels alone', 'Beacon in the middle', 'Your beacon at (0.3, 3.0)']);
    expect(WORDS.endRows(off0(), off0()).map(r => r[0])).toEqual(['Wheels alone', 'Beacon in the middle']);
  });
});

const off0 = () => ({ width: 1, error: 1 });
