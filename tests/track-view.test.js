import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { trackById } from '../assets/tracks/index.js';
import { trackBodyHtml, lessonRowHtml, wildRowHtml } from '../assets/tracks/track-view.js';
import { lessonById } from '../assets/tracks/model.js';

const rl = trackById('reinforcement-learning');
const nn = trackById('neural-networks');

describe('track body', () => {
  const html = trackBodyHtml(rl, { done: ['learning-by-reward', 'loop'], base: '../' });
  it('shows progress and the continue button', () => {
    expect(html).toContain('2 of 10 lessons done');
    expect(html).toContain('Continue: Lesson 3, Which block pays best');
    expect(html).toContain('class="btn primary"');
  });
  it('done and next show an icon and keep the words for screen readers', () => {
    for (const [lesson, word] of [['loop', 'Done'], ['bandit', 'Up next']]) {
      const row = html.slice(html.indexOf(`data-lesson="${lesson}"`)).split('</li>')[0];
      const st = row.slice(row.indexOf('<span class="st"'));
      expect(st).toContain('<svg');
      expect(st).toContain(`<span class="sr">${word}</span>`);
    }
  });
  it('marks each row with its state', () => {
    expect(html).toMatch(/<li[^>]*data-lesson="loop"[^>]*data-state="done"/);
    expect(html).toMatch(/data-lesson="bandit"[^>]*data-state="next"/);
    expect(html).toMatch(/data-lesson="sarsa"[^>]*data-state="soon"[\s\S]*?Coming soon/);
  });
  it('gives soon lessons no links', () => {
    expect(html).not.toContain('concepts/sarsa/');
    expect(html).toContain('href="../concepts/loop/#play"');
  });
  it('names the game, the needs note and wild rows', () => {
    expect(html).toContain('Played in Treasure Maze');
    expect(html).toContain('Before Lesson 18: Function approximation');
    expect(html).toMatch(/class="wild"[\s\S]*Coin Runner/);
    expect(html).toContain('Lesson 6: Return');
  });
  it('renders show:true wild rows of soon lessons, never own-game or hidden ones', () => {
    expect(html.match(/class="wild"/g).length).toBe(1);   // lesson 20; lesson 16 is the track's own game
    expect(html).toContain('href="../games/runner/"');
    expect(trackBodyHtml(trackById('physical-ai'), {})).not.toContain('class="wild"');
  });
  it('starts at lesson 1 with no progress and omits the game line when there is none', () => {
    expect(trackBodyHtml(rl, { done: [] })).toContain('Start: Lesson 1, Learning by reward');
    expect(trackBodyHtml(nn, { done: [] })).not.toContain('Played in');
  });
  it('has no primary button when finished', () => {
    expect(trackBodyHtml(nn, { done: ['learning-from-examples', 'learning-by-selection'] })).not.toContain('class="btn primary"');
  });
  it('ignores stale ids', () => {
    expect(trackBodyHtml(nn, { done: ['gone', 'x'] })).toContain('0 of 2 lessons done');
  });
  it('has a progress bar with a text label', () => {
    expect(html).toMatch(/role="img"[^>]*aria-label="2 of 10 lessons done"/);
  });
  it('shows Watch only when a video exists', () => {
    const nnHtml = trackBodyHtml(nn, {});
    expect(nnHtml).toContain('#watch');
    expect(lessonRowHtml(lessonById('reward-design'), { state: '', base: '../' })).not.toContain('#watch');
    expect(lessonRowHtml(lessonById('learning-by-reward'), { state: '', base: '../' })).toContain('#watch');
  });
});

describe('rows', () => {
  it('lesson row has icon-only play and read links named for screen readers', () => {
    const row = lessonRowHtml(lessonById('return'), { state: '', base: '../' });
    for (const [hash, name] of [['play', 'Play'], ['read', 'Read']]) {
      const a = row.match(new RegExp(`<a href="[^"]*concepts/return/#${hash}"[^>]*>([\\s\\S]*?)</a>`));
      expect(a, hash).not.toBeNull();
      expect(a[0]).toContain(`aria-label="${name} Lesson 6: Return"`);
      expect(a[1]).toMatch(/^<svg[^>]*aria-hidden="true"[\s\S]*<\/svg>$/);
    }
  });
  it('start button leads with a play icon', () => {
    expect(trackBodyHtml(rl, { done: [] })).toMatch(/class="btn primary"[^>]*><svg[^>]*aria-hidden="true"[\s\S]*?<\/svg>Start: Lesson 1, Learning by reward/);
  });
  it('wild row links the game', () => {
    expect(wildRowHtml({ game: 'maze', says: 'x', show: true }, '../')).toContain('href="../games/maze/"');
  });
});

describe('track.css', () => {
  const css = readFileSync(new URL('../assets/track.css', import.meta.url), 'utf8');
  it('uses tokens only and fits a phone', () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/width:\s*\d{4}px/);
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(/max-width:\s*480px/);
  });
  it('keeps the facts box one column, overriding studio.css .facts', () => {
    expect(css).toMatch(/^\.facts \{[^}]*grid-template-columns: minmax\(0, 1fr\)/m);
  });
  it('pins the status to the last column, before the phone block', () => {
    const at = css.indexOf('.row .st { grid-column: 4; }');
    expect(at).toBeGreaterThan(-1);
    expect(at).toBeLessThan(css.indexOf('max-width: 480px'));
  });
});
