import { describe, it, expect } from 'vitest';
import { lessonById, lessonLabel, lessonHref } from '../assets/tracks/model.js';
import { TRACKS } from '../assets/tracks/index.js';
import { levelFromUrl, navModel, assumesHtml } from '../games/treasure-room/levels.js';

const BUILT = ['value', 'mdp'];

describe('navModel', () => {
  it('takes each title from the caller and numbers the levels in the given order', () => {
    const nav = navModel(['state', 'return', 'mdp'], 'mdp', id => `T-${id}`);
    expect(nav.map(x => x.title)).toEqual(['T-state', 'T-return', 'T-mdp']);
    expect(nav.map(x => x.n)).toEqual([1, 2, 3]);
    expect(nav.map(x => x.href)).toEqual(['?level=state', '?level=return', '?level=mdp']);
    expect(nav.find(x => x.current).id).toBe('mdp');
  });
});

describe('levelFromUrl', () => {
  it('reads a lesson id from the query or the hash', () => {
    expect(levelFromUrl('?level=mdp', '', BUILT)).toBe('mdp');
    expect(levelFromUrl('', '#mdp', BUILT)).toBe('mdp');
  });
  it('the query beats the hash', () => {
    expect(levelFromUrl('?level=value', '#mdp', BUILT)).toBe('value');
  });
  it('numbers, the old triples slug and anything unknown land on the first built level', () => {
    for (const [s, h] of [['?level=3', ''], ['?level=state', ''], ['?level=abc', ''], ['', '#nonsense'], ['', ''], ['?level=', '']]) {
      expect(levelFromUrl(s, h, BUILT), `${s}${h}`).toBe('value');
    }
  });
  it('an invalid query falls back to a valid hash', () => {
    expect(levelFromUrl('?level=abc', '#mdp', BUILT)).toBe('mdp');
  });
  it('a lesson id with no built level is not a level', () => {
    expect(levelFromUrl('?level=bandit', '', ['return', 'mdp'])).toBe('return');
  });
});

describe('assumesHtml', () => {
  it('is empty with no assumes or no live lesson', () => {
    expect(assumesHtml({ assumes: [] }, TRACKS)).toBe('');
    expect(assumesHtml({}, TRACKS)).toBe('');
    expect(assumesHtml({ assumes: ['nope'] }, TRACKS)).toBe('');
  });
  it('links each lesson a level builds on, with its number', () => {
    const l = lessonById('policy');
    const h = assumesHtml({ assumes: ['policy'] }, TRACKS);
    expect(h).toContain('<p class="assumes">Builds on ');
    expect(h).toContain(lessonLabel(l));
    expect(h).toContain(`href="${lessonHref(l, '../../')}"`);
  });
  it('skips ids that are not live and keeps the rest', () => {
    const h = assumesHtml({ assumes: ['nope', 'loop'] }, TRACKS);
    expect(h).toContain(lessonLabel(lessonById('loop')));
    expect(h).not.toContain('nope');
  });
});
