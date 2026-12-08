import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { trackById } from '../assets/tracks/index.js';
import { trackBodyHtml } from '../assets/tracks/track-view.js';

const rl = trackById('reinforcement-learning');
const nn = trackById('neural-networks');
const SOON = 'later';
const later = { ...rl, parts: [...rl.parts, { title: 'Later', lessons: [{ id: SOON, title: 'Later', status: 'soon', says: 'Later.' }] }] };

const rowOf = (html, id) => html.slice(html.indexOf(`data-lesson="${id}"`)).split('</li>')[0];

describe('a track with a world', () => {
  const run = (html, gl) => {
    const cls = new Set(), vars = {};
    const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    const world = { getBoundingClientRect: () => ({ top: 72 }), style: { setProperty: (k, v) => { vars[k] = v; } } };
    new Function('document', 'scrollY', script)({
      documentElement: { classList: { add: c => cls.add(c) } },
      getElementById: id => (id === 'world' ? world : null),
      createElement: () => ({ getContext: () => gl }),
    }, 0);
    return { cls, vars };
  };
  it('marks a browser with WebGL 2 before the rows, so they never paint under the temple', () => {
    const html = trackBodyHtml(rl, { done: [], base: '../' });
    expect(html.indexOf('<script>')).toBeLessThan(html.indexOf('class="tk"'));
    expect(run(html, { getExtension: () => null }).cls).toEqual(new Set(['gl2']));
    expect(run(html, null).cls).toEqual(new Set());
  });
  it('sets the top offset in the same script, so the screen does not resize once the page module runs', () => {
    const html = trackBodyHtml(rl, { done: [], base: '../' });
    expect(run(html, { getExtension: () => null }).vars).toEqual({ '--tm-top': '72px' });
  });
  it('writes the title screen for a learner with no progress into the page, shown from the first paint', () => {
    const html = trackBodyHtml(rl, { done: [], base: '../' });
    expect(html).toMatch(/<div id="world" data-world="temple">\s*<a class="tm-skip"/);
    expect(html).toContain('<div class="st-ld" role="status" aria-live="polite"><p class="st-ld-k">Reinforcement learning</p><h2>The Sunken Temple</h2><p class="st-ld-sub">One explorer, ten rooms.</p>');
    expect(html).toContain('<a href="#lessons" data-drawer>See all lessons</a>');
    expect(html).not.toContain('poster');
    expect(html).toContain('The Sunken Temple');
    expect(html).toContain('Begin the descent');
    expect(html).toContain('Watch the intro');
  });
  it('a track with no world has no such mark', () => {
    expect(trackBodyHtml(nn, { done: [], base: '../' })).not.toContain('<script>');
  });
});

describe('track body', () => {
  const html = trackBodyHtml(rl, { done: ['learning-by-reward', 'loop'], base: '../' });
  it('shows progress and the continue button', () => {
    expect(html).toContain('2 of 26 lessons done');
    expect(html).toContain('Continue: Lesson 3, What is a chest worth?');
    expect(html).toContain('class="btn primary"');
  });
  it('a row is one link to the lesson, with no icon links', () => {
    const row = html.slice(html.lastIndexOf('<li', html.indexOf('data-lesson="bandit"')), html.indexOf('</li>', html.indexOf('data-lesson="bandit"')));
    expect(row.match(/<a /g)).toHaveLength(1);
    expect(row).toContain('href="../concepts/bandit/"');
    expect(row).toContain('What is a chest worth?');
    for (const gone of ['#play', '#read', '#watch', 'class="do"', 'class="wild"', 'Also in']) expect(html).not.toContain(gone);
  });
  it('done shows a check, the Continue target a pill, other live rows nothing, soon rows Coming soon', () => {
    expect(rowOf(html, 'loop')).toMatch(/data-state="done"[\s\S]*<svg[\s\S]*Done/);
    expect(rowOf(html, 'bandit')).toMatch(/data-state="next"[\s\S]*class="pill">Continue</);
    const plain = rowOf(html, 'exploration');
    expect(plain).toContain('data-state=""');
    expect(plain).not.toMatch(/<svg|pill|Done|Coming soon/);
    expect(rowOf(trackBodyHtml(later, { done: [], base: '../' }), SOON)).toMatch(/data-state="soon"[\s\S]*Coming soon/);
  });
  it('gives soon lessons no links', () => {
    expect(trackBodyHtml(later, { done: [], base: '../' })).not.toContain(`concepts/${SOON}/`);
    expect(html).toContain('href="../concepts/loop/"');
  });
  it('names the game and the needs note', () => {
    expect(html).toContain('Played in Treasure Maze');
    expect(html).toContain('Before Lesson 19: DQN: a network that finds its own clues');
  });
  it('labels the button Start with nothing done, Continue otherwise, and says so when finished', () => {
    expect(trackBodyHtml(rl, { done: [] })).toContain('Start: Lesson 1, Learning by reward');
    expect(trackBodyHtml(nn, { done: [] })).not.toContain('Played in');
    const finished = trackBodyHtml(nn, { done: ['learning-from-examples', 'learning-by-selection'] });
    expect(finished).not.toContain('class="btn primary"');
    expect(finished).toContain('Every lesson is done.');
  });
  it('ignores stale ids', () => {
    expect(trackBodyHtml(nn, { done: ['gone', 'x'] })).toContain('0 of 2 lessons done');
  });
  it('has a progress bar with a text label', () => {
    expect(html).toMatch(/role="img"[^>]*aria-label="2 of 26 lessons done"/);
  });
});

describe('outline', () => {
  const html = trackBodyHtml(rl, { done: ['learning-by-reward', 'loop'], base: '../' });
  const nav = html.slice(html.indexOf('<nav class="outline"'), html.indexOf('</nav>', html.indexOf('<nav class="outline"')));
  it('has one link per part to that part, with its count', () => {
    expect(nav).toContain('In this track');
    expect(nav.match(/<a /g)).toHaveLength(rl.parts.length);
    expect(nav).toContain('href="#part-1"');
    expect(html).toContain('id="part-1"');
    expect(nav).toMatch(/What is reinforcement learning\?[\s\S]*?2 of 2/);
  });
  it('says Soon for a part with no live lesson', () => {
    const out = trackBodyHtml(later, { done: [], base: '../' });
    expect(out.slice(out.indexOf('<nav class="outline"'), out.indexOf('</nav>', out.indexOf('<nav class="outline"')))).toContain('Soon');
  });
});

describe('track.css', () => {
  const css = readFileSync(new URL('../assets/track.css', import.meta.url), 'utf8');
  it('uses tokens only and fits a phone', () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/width:\s*\d{4}px/);
    expect(css).toMatch(/min-height:\s*44px/);
  });
  it('sticks the card and shows the outline from 861px only', () => {
    expect(css).toMatch(/@media \(min-width: 861px\)[\s\S]*position: sticky/);
    expect(css).toMatch(/\.outline \{[^}]*display: none/);
    expect(css).not.toContain('max-width: 820px');
  });
  it('rows are at least 64px high', () => {
    expect(css).toMatch(/\.lrow \{[^}]*min-height: 64px/);
  });
});
