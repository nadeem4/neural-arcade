import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { lessonById } from '../assets/tracks/model.js';

describe('every concept page', () => {
  const read = (id, f) => readFileSync(new URL(`../concepts/${id}/${f}`, import.meta.url), 'utf8');
  const WITH_WRITEUP = ['bandit', 'exploration', 'loop', 'state', 'return', 'policy', 'value', 'mdp', 'pid', 'reward-design'];
  it('the ten concept pages are generated shells with the shared sections and the lesson says as lead', () => {
    for (const id of WITH_WRITEUP) {
      const html = read(id, 'index.html');
      for (const s of [...(lessonById(id).question ? [] : ['tries']), 'writeup', 'play', 'read']) expect(html, `${id} #${s}`).toContain(`id="${s}"`);
      for (const a of ['assets/studio.css', 'assets/concept.css', 'assets/lesson.css', 'assets/lesson-page.js']) expect(html, `${id} ${a}`).toContain(a);
      const unesc = t => t.replace(/&#39;/g, "'").replace(/&quot;/g, '"');
      const lesson = lessonById(id);
      if (lesson.question) expect(unesc(html.match(/<p class="question">(.*?)<\/p>/s)[1]), id).toBe(lesson.question);
      else expect(unesc(html.match(/<p class="lead">(.*?)<\/p>/s)[1]), id).toBe(lesson.says);
      expect(read(id, 'writeup.html'), id).toContain('id="writeup"');
    }
  });
});
