import { describe, it, expect } from 'vitest';
import { trackById } from '../assets/tracks/index.js';
import { LAYERS, CARDS, ORDER, need, neededBy, span, differ, tagOf, WORDS } from '../concepts/map-of-physical-ai/sim.js';

const track = trackById('physical-ai');
const ids = track.parts.flatMap(p => p.lessons).map(l => l.id);
const byName = n => CARDS.findIndex(c => c.name === n);
const guessOf = ls => LAYERS.map((_, i) => ls.includes(i));

describe('lesson 29, the six layers', () => {
  it('hold lessons 1 to 28 exactly once each', () => {
    const all = LAYERS.flatMap(l => l.ls).sort((a, b) => a - b);
    expect(all).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
  });

  it('span writes runs of lessons in words', () => {
    expect(span([12, 13, 14, 18, 19, 20, 21])).toBe('12 to 14, 18 to 21');
    expect(span([27, 28])).toBe('27 and 28');
    expect(span([15, 16, 17, 22])).toBe('15 to 17, 22');
  });
});

describe('lesson 29, the six tasks', () => {
  it('every task needs the control layer', () => {
    for (let c = 0; c < CARDS.length; c++) expect(need(c)).toContain(0);
  });

  it('the home robot needs all six layers and the delivery robot needs control, sensing and planning', () => {
    expect(need(byName('A home robot that tidies up'))).toEqual([0, 1, 2, 3, 4, 5]);
    expect(need(byName('A delivery robot on a sidewalk'))).toEqual([0, 1, 2]);
  });

  it('the scene 2 order visits each task once', () => {
    expect([...ORDER].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('control is needed by 6 of 6 tasks and vision and language by 1', () => {
    expect(neededBy(0)).toBe(6);
    expect(neededBy(5)).toBe(1);
    expect(WORDS.threeTale()).toBe('Control is needed by 6 of the 6 tasks and vision and language by 1.');
  });

  it('each task starts a lesson the track holds, named by the track\'s own title', () => {
    const expected = ['pid', 'arm-kinematics', 'reality-gap', 'localization', 'vision-language-action', 'path-planning'];
    const starts = expected.map(id => ids.indexOf(id) + 1);
    expect(CARDS.map(c => c.start)).toEqual(starts);
    CARDS.forEach((c, i) => {
      const title = track.parts.flatMap(p => p.lessons).find(l => l.id === expected[i]).title;
      expect(WORDS.oneTale(i)).toContain(`lesson ${c.start}, ${title}.`);
    });
  });
});

describe('lesson 29, matching layers to a task', () => {
  const legs = byName('A legged robot on stairs');

  it('a guess that matches the task differs nowhere', () => {
    expect(differ(legs, guessOf([0, 1, 3, 4]))).toEqual([]);
    expect(WORDS.twoChip([])).toBe('');
  });

  it('a different guess returns exactly the layers that differ and names them without calling anything wrong', () => {
    const d = differ(legs, guessOf([0, 1, 2, 3]));
    expect(d).toEqual([2, 4]);
    const chip = WORDS.twoChip(d);
    expect(chip).toBe('Not matching yet: Planning, Simulator');
    expect(chip.toLowerCase()).not.toContain('wrong');
    expect(WORDS.twoFloat(false)).toBe('Not matching yet');
  });

  it('a layer is tagged needed when left off and not needed when switched on without need', () => {
    const g = guessOf([0, 1, 2, 3]);
    expect([0, 1, 2, 3, 4, 5].map(i => tagOf(legs, g, i))).toEqual(['', '', 'not needed', '', 'needed', '']);
  });

  it('the finish tale names the first two tasks matched and the layers of the last', () => {
    const won = [legs, byName('A robot arm that packs boxes')];
    expect(WORDS.twoTale(won)).toBe('Your layers match for a legged robot on stairs and for a robot arm that packs boxes. For the last one, a robot arm that packs boxes, the layers are control, sensing, planning and learned skills.');
  });
});
