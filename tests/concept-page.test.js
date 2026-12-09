import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { lessonById } from '../assets/tracks/model.js';
import * as cp from '../assets/concept-page.js';

const { videoHtml, triesHtml, wireTries } = cp;
const pid = { id: 'pid', title: 'PID control', youtube: 'abcdef12345', related: ['mdp'] };

describe('concept-page exports', () => {
  it('keeps only what the lesson pages and the Concepts list use', () => {
    expect(Object.keys(cp).sort()).toEqual(['esc', 'triesHtml', 'videoHtml', 'wireTries']);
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

describe('triesHtml', () => {
  const presets = [{ label: 'Only P', text: 'It <wobbles>.', state: { p: 1 } }, { label: 'Add D', text: 'Calmer.', state: { p: 1, d: 1 } }];
  it('renders an ordered list with a button per preset', () => {
    const h = triesHtml(presets);
    expect(h).toContain('data-preset="0"');
    expect(h).toContain('data-preset="1"');
    expect(h).toContain('>Only P<');
    expect(h).toContain('Calmer.');
    expect(h.match(/<li/g)).toHaveLength(2);
  });
  it('escapes text', () => expect(triesHtml(presets)).toContain('It &lt;wobbles&gt;.'));
});

describe('DOM helpers', () => {
  it('wireTries applies the clicked preset state', () => {
    const presets = [{ state: { p: 1 } }, { state: { p: 2 } }];
    let handler;
    const root = { addEventListener: (_t, fn) => { handler = fn; } };
    const apply = vi.fn();
    wireTries(root, presets, apply);
    handler({ target: { closest: () => ({ dataset: { preset: '1' } }) } });
    expect(apply).toHaveBeenCalledWith({ p: 2 });
    handler({ target: { closest: () => null } });
    expect(apply).toHaveBeenCalledTimes(1);
  });
});

describe('concept.css', () => {
  const css = readFileSync(new URL('../assets/concept.css', import.meta.url), 'utf8');

  it('defines the classes the lesson pages use', () => {
    for (const sel of ['.stage', '.tries', '.part', '.fig']) expect(css).toContain(sel);
    expect(css).toContain('prefers-reduced-motion');
  });
  it('has no rules for the removed game cards, where lines, play-level link or chips', () => {
    for (const sel of ['.game ', '.where', '.play-level', '.chip']) expect(css).not.toContain(sel);
  });

  it('uses tokens only, no raw hex colours', () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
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
