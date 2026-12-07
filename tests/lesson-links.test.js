import { describe, it, expect } from 'vitest';
import { linkLessons } from '../assets/tracks/links.js';

const lessons = [
  { id: 'alpha', n: 1, status: 'live' }, { id: 'beta', n: 2, status: 'live' }, { id: 'gamma', n: 3, status: 'live' },
  { id: 'delta', n: 4, status: 'soon' },
];
const link = (html, self = 'alpha') => linkLessons(html, lessons, self, '../');

describe('linkLessons', () => {
  it('turns a mention into a link to that lesson folder', () => {
    expect(link('See lesson 2 first.')).toBe('See <a href="../beta/">lesson 2</a> first.');
    expect(link('Lesson 3 begins.')).toBe('<a href="../gamma/">Lesson 3</a> begins.');
  });
  it('links both ends of a range and of an "and" pair', () => {
    expect(link('lessons 2 to 3')).toBe('<a href="../beta/">lessons 2</a> to <a href="../gamma/">3</a>');
    expect(link('lessons 2 and 3')).toBe('<a href="../beta/">lessons 2</a> and <a href="../gamma/">3</a>');
  });
  it('leaves the lesson\'s own number, a lesson that is not live and an unknown number plain', () => {
    expect(link('lesson 1, lesson 4 and lesson 9')).toBe('lesson 1, lesson 4 and lesson 9');
    expect(link('lessons 1 to 2')).toBe('lessons 1 to <a href="../beta/">2</a>');
  });
  it('leaves text inside a tag, a link, code and pre alone', () => {
    const html = '<p title="lesson 2"><a href="x">lesson 2</a> <code>lesson 2</code></p><pre>lesson 2</pre>';
    expect(link(html)).toBe(html);
  });
  it('changes nothing when run twice', () => {
    const once = link('Lessons 2 to 3, then lesson 2 again.');
    expect(link(once)).toBe(once);
  });
});
