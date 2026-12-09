import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { lessonById } from '../assets/tracks/model.js';
import * as cp from '../assets/concept-page.js';

const { videoHtml } = cp;
const pid = { id: 'pid', title: 'PID control', youtube: 'abcdef12345', related: ['mdp'] };

describe('concept-page exports', () => {
  it('keeps only what the lesson pages and the Concepts list use', () => {
    expect(Object.keys(cp).sort()).toEqual(['esc', 'videoHtml']);
  });
});

describe('videoHtml', () => {
  it('is empty without a youtube id', () => expect(videoHtml({ ...pid, youtube: null })).toBe(''));
  it('renders the facade with the id and thumbnail', () => {
    const h = videoHtml(pid);
    expect(h).toContain('data-youtube="abcdef12345"');
    expect(h).toContain('abcdef12345/hqdefault.jpg');
  });
});

describe('every concept page', () => {
  const read = (id, f) => readFileSync(new URL(`../concepts/${id}/${f}`, import.meta.url), 'utf8');
  const WITH_WRITEUP = ['bandit', 'exploration', 'loop', 'state', 'return', 'policy', 'value', 'mdp', 'pid', 'reward-design'];
  it('the ten concept pages are generated shells with the shared sections and the lesson says as lead', () => {
    for (const id of WITH_WRITEUP) {
      const html = read(id, 'index.html');
      for (const s of [...(lessonById(id).question ? [] : ['tries']), 'writeup', 'play', 'watch', 'read']) expect(html, `${id} #${s}`).toContain(`id="${s}"`);
      for (const a of ['assets/studio.css', 'assets/concept.css', 'assets/lesson.css', 'assets/lesson-page.js']) expect(html, `${id} ${a}`).toContain(a);
      const unesc = t => t.replace(/&#39;/g, "'").replace(/&quot;/g, '"');
      const lesson = lessonById(id);
      if (lesson.question) expect(unesc(html.match(/<p class="question">(.*?)<\/p>/s)[1]), id).toBe(lesson.question);
      else expect(unesc(html.match(/<p class="lead">(.*?)<\/p>/s)[1]), id).toBe(lesson.says);
      expect(read(id, 'writeup.html'), id).toContain('id="writeup"');
    }
  });
});
