import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { lessonById } from '../assets/tracks/model.js';

const read = f => readFileSync(new URL(`../concepts/reward-design/${f}`, import.meta.url), 'utf8');
const html = read('index.html');
const lesson = lessonById('reward-design');

describe('reward design lesson page', () => {
  it('plays on the temple stage and loads no game styles', () => {
    expect(html).toContain('../../assets/stage.css');
    expect(html).toContain('data-stage="temple"');
    expect(html).toContain('src="./page.js"');
    expect(html).not.toContain('game.css');
  });
  it('leads with the question, then the idea, and has one h1', () => {
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html).toContain('<h1>Lesson 25: Reward design</h1>');
    expect(html).toContain(`<p class="question">${lesson.question}</p>`);
    expect(html.match(/<meta name="description" content="([^"]*)"/)[1]).toBe(lesson.says);
  });
  it('shows no taxi, lawn or city block in the stage or the write-up', () => {
    const stage = html.slice(html.indexOf('id="play"'), html.indexOf('<p class="own"')) + read('writeup.html');
    expect(stage).not.toMatch(/taxi|lawn|city|fare/i);
  });
  it('has its own 1280x720 share image', () => {
    const b = readFileSync(new URL('../concepts/reward-design/share.png', import.meta.url));
    expect(b.readUInt32BE(16)).toBe(1280);
    expect(b.readUInt32BE(20)).toBe(720);
    expect(existsSync(new URL('../concepts/reward-design/play.js', import.meta.url))).toBe(false);
  });
});
