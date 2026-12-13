import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { lessonById, flatLessons } from '../assets/tracks/model.js';
import { esc } from '../assets/tracks/shell.js';
import { expandBlocks } from '../assets/tracks/blocks.js';
import { GAMES } from '../assets/games.js';
import { crumbHtml, wayHtml, finishHtml, footHtml, videoSlotHtml, wildListHtml, ownLineHtml, markDoneHtml, lessonBodyHtml, bannerStageHtml, readHtml } from '../assets/tracks/lesson-view.js';

const B = '../../';
const w = (game, says) => ({ game, says, show: false });
const l = {
  ...lessonById('value'), question: undefined, game: 'city', video: null,
  wild: [w('maze', 'The lightness of each tile is its value.'), w('runner', 'The hero expects pay from each block onward.'), w('city', 'The value is the number on each tile.')],
};
const args = { games: GAMES, base: B, writeupHtml: '<section id="writeup">W</section>' };

describe('lesson view builders', () => {
  it('body has the number in the h1 and the three anchors the track rows link to', () => {
    const html = lessonBodyHtml(l, args);
    expect(html).toContain('<h1>Lesson 8: Value</h1>');
    for (const id of ['play', 'watch', 'read']) expect(html).toContain(`id="${id}"`);
    expect(html).toContain('<section id="writeup">W</section>');
    expect(html).toContain(l.says);
  });
  it('page order: lead, way line, stage, video, write-up, The lesson, other games, foot', () => {
    const html = lessonBodyHtml(l, args);
    const at = ['class="lead"', 'class="way"', 'id="play"', 'id="watch"', 'id="writeup"', 'class="take"', 'id="markDone"'].map(s => html.indexOf(s));
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(html.slice(html.indexOf('class="side"'), html.indexOf('id="read"'))).toContain('class="wild"');
    expect(html).not.toContain('done-row');
    expect(html).not.toContain('neighbours');
  });
  it('The lesson is plain text under its own heading, after the write-up', () => {
    expect(lessonBodyHtml(l, args)).toContain(`<section class="take"><h2>The lesson</h2><p class="takeaway">${esc(l.takeaway)}</p></section>`);
  });
  it('crumb links the track and names the part', () => {
    expect(crumbHtml(l, B)).toBe('<a href="../../reinforcement-learning/">Reinforcement learning</a> / Part 3: A chain of decisions');
    expect(lessonBodyHtml(lessonById('mdp'), args)).toContain('<h1>Lesson 9: The four rules of a task: the MDP</h1>');
  });
  it('way line counts the live lessons of the part and marks the current one', () => {
    const w = wayHtml(l);
    const part = flatLessons().filter(x => x.trackId === l.trackId && x.partIndex === l.partIndex && x.status === 'live');
    expect(w).toContain(`${part.findIndex(x => x.id === l.id) + 1} of ${part.length} in this part`);
    expect(w.match(/<i /g)).toHaveLength(part.length);
    expect(w.match(/class="cur"/g)).toHaveLength(1);
    expect(w).toContain(`data-id="${l.id}" class="cur"`);
  });
  it('finish block is hidden, holds the takeaway and links forward; the last live lesson links only back to the temple', () => {
    const f = finishHtml(l, B);
    expect(f).toMatch(/^<div class="finish" id="finish" hidden>/);
    expect(f).toContain('Lesson complete');
    expect(f).toContain(esc(l.takeaway));
    expect(f).toContain('href="../../concepts/mdp/"');
    expect(finishHtml(lessonById('map-of-rl'), B).match(/<a /g)).toHaveLength(1);
  });
  it('the last lesson of a stop names the next room on Next, in the finish block and the foot; inside a stop it names the lesson', () => {
    const last = lessonById('exploration');
    for (const html of [finishHtml(last, B), footHtml(last, B)]) {
      expect(html).toContain('href="../../concepts/state/"');
      expect(html).toContain('Next room: The tiled chamber, lesson 5');
    }
    const inside = lessonById('bandit');
    for (const html of [finishHtml(inside, B), footHtml(inside, B)]) {
      expect(html).toContain('Next: Lesson 4: ');
      expect(html).not.toContain('Next room');
    }
  });
  it('a lesson with its own stage carries the finish block inside #play; a banner lesson does not', () => {
    const own = lessonBodyHtml(l, { ...args, stageHtml: '<div class="own-stage">S</div>' });
    const play = own.slice(own.indexOf('id="play"'), own.indexOf('</section>', own.indexOf('id="play"')));
    expect(play).toContain('id="finish"');
    expect(lessonBodyHtml(l, args)).not.toContain('id="finish"');
  });
  it('a lesson of the temple track starts with Back to the temple, Lessons and an icon Share', () => {
    const head = lessonBodyHtml(l, args).match(/<section class="lhead">\s*([\s\S]*?)<div class="crumb">/)[1];
    expect(head).toContain('<a class="btn back" href="../../reinforcement-learning/#room-3"><svg');
    expect(head).toContain('Back to the temple</a>');
    expect(head).toMatch(/<button class="btn" type="button" id="openLessons" aria-haspopup="dialog"><svg[^]*?<\/svg>Lessons<\/button>/);
    expect(head).toMatch(/<button class="btn icon" type="button" id="share" aria-label="Share this lesson"><svg/);
    expect(head).toContain('<span id="shareSaid" role="status"></span>');
    expect(head.indexOf('Back to the temple')).toBeLessThan(head.indexOf('Lessons</button>'));
    expect(head.indexOf('Lessons</button>')).toBeLessThan(head.indexOf('id="share"'));
  });
  it('a lesson of another track starts with the Share icon alone: no temple link, no Lessons', () => {
    const basics = lessonBodyHtml(lessonById('learning-from-examples'), args);
    const head = basics.match(/<section class="lhead">\s*([\s\S]*?)<div class="crumb">/)[1];
    expect(head).toContain('id="share" aria-label="Share this lesson"');
    expect(head).not.toContain('Back to the temple');
    expect(head).not.toContain('Lessons');
  });
  it('foot: Previous, Mark as done, Next; the last lesson goes back to the temple', () => {
    const f = footHtml(l, B);
    expect(f).toContain('href="../../concepts/policy/"');
    expect(f.indexOf('id="markDone"')).toBeLessThan(f.indexOf('fnext'));
    expect(footHtml(lessonById('learning-by-reward'), B)).not.toContain('Previous');
    const last = footHtml(lessonById('map-of-rl'), B);
    expect(last).toContain('Back to the temple');
    expect(last).toContain('href="../../reinforcement-learning/"');
  });
  it('video slot: own video, else coming soon, never the game video', () => {
    const onMaze = { ...l, game: 'maze' };
    expect(GAMES.find(g => g.id === 'maze').youtube).toBeTruthy();
    expect(videoSlotHtml(onMaze, GAMES, B)).toContain('Video coming soon.');
    expect(videoSlotHtml(onMaze, GAMES, B)).not.toContain('data-youtube=');
    expect(videoSlotHtml({ ...l, video: 'drtqgVse4jo' }, GAMES, B)).toContain('data-youtube="drtqgVse4jo"');
  });
  it('video slot carries the chapter start only when above 0', () => {
    expect(videoSlotHtml({ ...l, video: { id: 'drtqgVse4jo', start: 95 } }, GAMES, B)).toContain('data-youtube="drtqgVse4jo" data-start="95"');
    expect(videoSlotHtml({ ...l, video: { id: 'drtqgVse4jo', start: 0 } }, GAMES, B)).not.toContain('data-start');
    expect(videoSlotHtml({ ...l, video: 'drtqgVse4jo' }, GAMES, B)).not.toContain('data-start');
  });
  it('wild list leaves out the own game and is empty without other entries', () => {
    const w = wildListHtml(l, GAMES, B);
    expect(w).toContain('<h2>Same idea in other games</h2><p class="wild-lead">');
    expect(w).toContain('Treasure Maze');
    expect(w).toContain('Coin Runner');
    expect(w).not.toContain('Reward City');
    expect(wildListHtml({ ...l, wild: [] }, GAMES, B)).toBe('');
    expect(wildListHtml(lessonById('mdp'), GAMES, B)).toBe('');
  });
  it('own line is the own-game entry', () => {
    expect(ownLineHtml(l, '<div></div>')).toContain('<p class="own">In this lesson: ');
    expect(ownLineHtml(l)).toContain('<p class="own">In this game: ');
    expect(ownLineHtml({ ...l, wild: [] })).toBe('');
  });
  it('mark done button carries its state', () => {
    expect(markDoneHtml(false)).toContain('aria-pressed="false"');
    expect(markDoneHtml(false)).toContain('Mark as done');
    expect(markDoneHtml(true)).toContain('aria-pressed="true"');
    expect(markDoneHtml(true)).toContain('Done');
  });
});

describe('a lesson with a question', () => {
  const q = { ...l, question: 'Who decides, and who answers?' };
  const html = lessonBodyHtml(q, args);
  it('leads with the question, then the room, the idea (says), the video and the write-up', () => {
    const at = ['class="question"', 'class="way"', 'id="play"', '<h2>The idea</h2>', 'id="watch"', 'id="writeup"'].map(s => html.indexOf(s));
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(html).not.toContain('class="lead"');
    expect(html.indexOf(l.says)).toBeGreaterThan(html.indexOf('<h2>The idea</h2>'));
  });
});

describe('the lesson shape of every live lesson with a question', () => {
  const shaped = flatLessons().filter(x => x.status === 'live' && x.question);
  it('there is at least one', () => expect(shaped.length).toBeGreaterThan(0));
  for (const x of shaped) {
    it(`${x.id}: question first, idea after the room, write-up in shape`, () => {
      const w = readFileSync(new URL(`../concepts/${x.id}/writeup.html`, import.meta.url), 'utf8');
      const html = lessonBodyHtml(x, { games: GAMES, base: B, writeupHtml: expandBlocks(w, { here: 'a', field: 'b' }) });
      expect(html.indexOf(esc(x.question))).toBeLessThan(html.indexOf('id="play"'));
      expect(html.indexOf('<h2>The idea</h2>')).toBeGreaterThan(html.indexOf('id="play"'));
      expect(html.indexOf('class="learn"')).toBeLessThan(html.indexOf('id="play"'));
      expect(html.indexOf('class="takeaway"')).toBeGreaterThan(html.indexOf('<details class="incode">'));
      const maze = existsSync(new URL(`../concepts/${x.id}/stage.html`, import.meta.url)) && !['learning-by-reward', 'loop', 'bandit', 'exploration'].includes(x.id);
      const blocks = maze ? ['data-words', 'data-code'] : ['data-words', '<h2>In numbers</h2>', '<table class="calc">', 'data-code'];
      const at = blocks.map(s => w.indexOf(s));
      expect(at).not.toContain(-1);
      if (maze) expect(w).not.toContain('In numbers');
      expect(at).toEqual([...at].sort((a, b) => a - b));
      expect(w).not.toContain('class="terms"');
      expect(w).not.toContain('class="incode"');
      expect(w.slice(0, w.indexOf('data-words'))).not.toContain('<h2');
      expect(w.match(/<div data-words>[\s\S]*?<\/div>/)[0].match(/<tr>/g).length).toBeLessThanOrEqual(4);
    });
  }

  it('return: In a picture, Why count later gold for less? and What comes next sit between the words table and the code', () => {
    const w = readFileSync(new URL('../concepts/return/writeup.html', import.meta.url), 'utf8');
    const at = ['data-words', '<h2>In a picture</h2>', '<h2>Why count later gold for less?</h2>', '<h2>What comes next</h2>', 'data-code'].map(s => w.indexOf(s));
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });
});

describe('whole-game lessons', () => {
  const pid = lessonById('pid');
  const racer = lessonById('learning-by-selection');
  it('a whole-game lesson: banner and Play to the game, no level', () => {
    const html = lessonBodyHtml(racer, args);
    expect(html).toContain('href="../../games/racer/"');
    expect(html).not.toContain('id="levelRoot"');
    expect(html).toContain('Video coming soon');
    expect(html).toContain('<section id="writeup">W</section>');
    expect(bannerStageHtml(racer, GAMES, B)).toContain('src="../../games/racer/share.png"');
    expect(bannerStageHtml(racer, GAMES, B)).toContain('class="banner-play"');
  });
  it('a basics lesson reads in the game how-it-works', () => {
    const basics = lessonById('learning-from-examples');
    const teach = lessonBodyHtml(basics, { games: GAMES, base: B, writeupHtml: '' });
    expect(teach).toContain('href="../../games/teach/how-it-works/"');
    expect(teach).not.toContain('id="writeup"');
    expect(readHtml(basics, GAMES, B, '')).toContain('Read how ');
  });
  it('reward design: Reward City banner, no video yet, wild list and own line', () => {
    const rd = lessonById('reward-design');
    const html = lessonBodyHtml(rd, args);
    expect(html).toContain('Video coming soon');
    expect(html).toContain('href="../../games/city/"');
    expect(wildListHtml(rd, GAMES, B)).toContain('Coin Runner');
    expect(ownLineHtml(rd)).toContain('In Reward City you write the pay of a taxi');
  });
  it('a lesson with its own stage puts it inside #play in place of the banner', () => {
    const html = lessonBodyHtml(pid, { ...args, stageHtml: '<div class="own-stage">S</div>' });
    expect(html).toMatch(/<section class="play own-stage" id="play"[^>]*>\s*<div class="own-stage">S<\/div>\s*<div class="finish"[\s\S]*?<\/section>/);
    expect(html).not.toContain('class="banner"');
    expect(html).not.toContain('banner-stage');
  });
  it('lesson.css styles the banner with a 44px primary button', () => {
    const css = readFileSync(new URL('../assets/lesson.css', import.meta.url), 'utf8');
    expect(css).toContain('.banner');
    expect(css).toMatch(/\.banner-play \.btn[^{]*\{[^}]*min-height: 44px/);
  });
});

describe('lesson.css', () => {
  const css = readFileSync(new URL('../assets/lesson.css', import.meta.url), 'utf8');
  it('uses tokens only, 44px targets, and reduced motion', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).toMatch(/#markDone[^{]*\{[^}]*min-height: 44px/);
    expect(css).toContain('prefers-reduced-motion');
    expect(css).toMatch(/\.finish[^{]*\{[^}]*animation/);
  });
  it('keeps the stage text unclipped', () => {
    expect(css).toContain('.lesson-page .play p { max-width: none; }');
  });
  it('the In code fold has a 44px summary and a focus ring', () => {
    expect(css).toMatch(/\.incode summary \{[^}]*min-height: (4[4-9]|[5-9]\d)px/);
    expect(css).toMatch(/\.incode summary:focus-visible \{[^}]*outline: 2px/);
  });
  it('the In this lesson caption has no side border', () => {
    expect(css.match(/^\.own \{[^}]*\}/m)[0]).not.toContain('border');
  });
});

describe('lesson.css', () => {
  const classes = f => new Set([...readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.([a-zA-Z][\w-]*)/g)].map(m => m[1]));
  it('shares class names with the other lesson-page sheets only for its overrides', () => {
    const own = classes('assets/lesson.css');
    const shared = new Set(['assets/studio.css', 'assets/concept.css']
      .flatMap(f => [...classes(f)].filter(c => own.has(c))));
    expect([...shared].sort()).toEqual(['btn']);
  });
});
