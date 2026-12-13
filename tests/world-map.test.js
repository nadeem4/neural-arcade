import { describe, it, expect } from 'vitest';
import { sides } from '../assets/world-map/sides.js';
import { mapState, enterLesson } from '../assets/world-map/state.js';
import { cardHtml, countHtml } from '../assets/world-map/card.js';
import { drawerHtml } from '../assets/world-map/drawer.js';
import { trackById } from '../assets/tracks/index.js';
import { lessonById } from '../assets/tracks/model.js';
import { STOPS } from '../worlds/temple/stops.js';
import { shellHtml } from '../assets/world-map/shell.js';
import { esc } from '../assets/tracks/shell.js';

const rl = trackById('reinforcement-learning');
const ids = rl.parts.flatMap(p => p.lessons).map(l => l.id);
const upTo = n => ids.slice(0, n);

describe('map count', () => {
  it('says lessons done only from 861 px', () => {
    expect(countHtml(mapState(upTo(5), rl))).toBe('<b>5 / 26</b><span class="tm-w">lessons </span>done');
  });
});

describe('temple map pin labels', () => {
  it('a label that would cover another pin or label flips left; clear ones stay right', () => {
    const w = 100;
    expect(sides([{ x: 100, y: 100, w }, { x: 150, y: 110, w }, { x: 100, y: 400, w }, { x: 600, y: 300, w }])).toEqual([true, false, false, false]);
  });
});

describe('temple map state', () => {
  const lit = s => s.lit.flatMap((on, i) => (on ? [i] : []));

  it('with nothing done the explorer is in the corridor and the line says Begin the descent', () => {
    const s = mapState([], rl);
    expect(s).toMatchObject({ line: 'Begin the descent', count: 0, total: 26, here: 0 });
    expect(s.next.n).toBe(1);
    expect(lit(s)).toEqual([0]);
  });

  it('after three lessons Continue names lesson 4 and the explorer is in the chest room', () => {
    const s = mapState(upTo(3), rl);
    expect(s).toMatchObject({ line: 'Continue', count: 3, here: 1, done: [2, 1, 0, 0, 0, 0, 0, 0, 0, 0] });
    expect(s.next.n).toBe(4);
    expect(lit(s)).toEqual([0, 1]);
  });

  it('a room half done keeps the explorer in it, and the walk reaches its stand', () => {
    const s = mapState(upTo(6), rl);
    expect(s.here).toBe(2);
    expect(s.next.n).toBe(7);
  });

  it('progress is a set: lesson 20 alone lights its room and moves Continue to lesson 21', () => {
    const s = mapState(['policy-gradient'], rl);
    expect(s.next.n).toBe(21);
    expect(s.here).toBe(6);
    expect(lit(s)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('a lesson left behind sends the explorer back to it while every room with a done lesson stays lit', () => {
    const s = mapState(ids.slice(1), rl);
    expect(s.next.n).toBe(1);
    expect(s.here).toBe(0);
    expect(lit(s)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('with everything done the explorer is on the stairs and the line says Walk it again', () => {
    const s = mapState(ids, rl);
    expect(s).toMatchObject({ line: 'Walk it again', count: 26, here: 9, next: null });
    expect(s.done).toEqual([2, 2, 4, 4, 5, 2, 3, 2, 1, 1]);
  });

  it('Enter opens the first lesson of a room not done, else its first lesson', () => {
    expect(enterLesson(2, upTo(6), rl).n).toBe(7);
    expect(enterLesson(2, upTo(8), rl).n).toBe(5);
    expect(enterLesson(6, [], rl).n).toBe(20);
  });
});

describe('temple map drawer', () => {
  const done = upTo(5);
  const s = mapState(done, rl);
  const html = drawerHtml(s, done, '../');
  const rooms = html.split('<details').slice(1);
  const idsIn = part => [...part.matchAll(/href="\.\.\/concepts\/([\w-]+)\/"/g)].map(m => m[1]);
  const row = (page, id) => page.match(new RegExp(`<a class="tm-lr[^"]*" href="\\.\\./concepts/${id}/"[^>]*>[^]*?</a>`))[0];

  it('carries its world, so the world theme reaches it', () => {
    expect(html).toContain('<dialog class="tm-drawer" data-world="temple"');
  });

  it('holds every lesson of the track once, in order, under its room name', () => {
    expect(rooms.map(x => x.match(/class="tm-rn">([^<]*)</)[1])).toEqual(STOPS);
    expect(rooms.map(x => idsIn(x).length)).toEqual([2, 2, 4, 4, 5, 2, 3, 2, 1, 1]);
    expect(rooms.flatMap(idsIn)).toEqual(ids);
  });

  it('opens the explorer room with Your explorer is here, and no other room', () => {
    expect(html.match(/Your explorer is here\./g)).toHaveLength(1);
    expect(rooms.map(x => x.startsWith(' open'))).toEqual(STOPS.map((_, i) => i === 2));
    expect(rooms[2]).toContain('Your explorer is here.');
    expect(rooms[0]).toContain(', 2 of 2 lessons done');
  });

  it('with a current lesson, marks its row, opens its room, and ends with a link back to that room', () => {
    const page = drawerHtml(s, done, '../', ids[0]);
    expect(page.match(/aria-current="page"/g)).toHaveLength(1);
    expect(row(page, ids[0])).toContain('aria-current="page"');
    expect(row(page, ids[0])).toContain('This page');
    const first = page.split('<details').slice(1)[0];
    expect(first.startsWith(' open')).toBe(true);
    expect(first).toContain('This lesson is in this room.');
    expect(page).toContain('<a href="../reinforcement-learning/#room-1">');
    expect(page).toContain('Back to the temple');
  });

  it('on the temple page, with no current lesson, there is no footer and no This page', () => {
    expect(html).not.toContain('Back to the temple');
    expect(html).not.toContain('This page');
    expect(html).not.toContain('aria-current');
  });

  it('a row tells a screen reader its number, title and state', () => {
    expect(row(html, ids[0])).toMatch(/Lesson 1: <\/span>[^<]*<span class="tm-sr"> Done\.<\/span>/);
    expect(row(html, ids[5])).toContain(' Next lesson.');
    expect(row(html, ids[5])).toContain('Next</span>');
    expect(row(html, ids[6])).toContain(' Not started.');
  });

  it('shows the count and a Continue block for the next lesson; with all done it offers lesson 1 again', () => {
    expect(html).toContain('<b>5 of 26</b> lessons done');
    expect(html).toContain(`<a class="tm-go" href="../concepts/${ids[5]}/"><span>Continue</span><b>Lesson 6: ${esc(lessonById(ids[5]).title)}</b></a>`);
    const all = drawerHtml(mapState(ids, rl), ids, '../');
    expect(all).toContain(`<a class="tm-go" href="../concepts/${ids[0]}/"><span>Play it again</span><b>Lesson 1: ${esc(lessonById(ids[0]).title)}</b></a>`);
  });
});

describe('temple map room card', () => {
  const done = upTo(5);
  const s = mapState(done, rl);
  const withVideo = { ...rl, parts: rl.parts.map(p => ({ ...p, lessons: p.lessons.map(l => (l.id === ids[4] ? { ...l, video: 'abcdefghijk' } : l)) })) };
  const card = (track, i, d = done) => cardHtml(mapState(d, track), i, d, '../', enterLesson(i, d, track));

  it('gives each lesson its learn line under the title', () => {
    const html = card(rl, 2);
    for (const id of ids.slice(4, 8)) expect(html).toContain(`<p class="tm-learn">${esc(lessonById(id).learn)}</p>`);
  });

  it('shows Play video only on a lesson that has a video, outside the row link', () => {
    expect(card(rl, 2)).not.toContain('data-video');
    const html = card(withVideo, 2);
    expect(html.match(/data-video=/g)).toHaveLength(1);
    expect(html).toMatch(new RegExp(`<button class="tm-vid" type="button" data-video="abcdefghijk" data-title="Lesson 5: ${esc(lessonById(ids[4]).title)}" aria-label="Play the video for lesson 5"><svg[^]*?</svg>Play video</button>`));
    expect(html).not.toMatch(/<a [^>]*>(?:(?!<\/a>).)*data-video/);
  });

  it('carries the chapter start on Play video when the lesson video has one', () => {
    const started = { ...rl, parts: rl.parts.map(p => ({ ...p, lessons: p.lessons.map(l => (l.id === ids[4] ? { ...l, video: { id: 'abcdefghijk', start: 95 } } : l)) })) };
    expect(card(started, 2)).toContain('data-video="abcdefghijk" data-start="95"');
  });

  it('names the rooms either side on its arrows, and disables them at room 1 and room 10', () => {
    const mid = card(rl, 6);
    expect(mid).toContain('aria-label="Previous room: The cavern" data-tip="The cavern" data-room="5"');
    expect(mid).toContain('aria-label="Next room: The map room" data-tip="The map room" data-room="7"');
    const first = card(rl, 0);
    expect(first).toContain('aria-label="Previous room" disabled');
    expect(first).toContain('Next room: The chest room');
    const last = card(rl, 9);
    expect(last).toContain('aria-label="Next room" disabled');
    expect(last).toContain('Previous room: The mosaic room');
    expect(first.match(/ disabled/g)).toHaveLength(1);
    expect(last.match(/ disabled/g)).toHaveLength(1);
  });

  it('Enter names the first lesson of the room not done, or reads Play it again when all are done', () => {
    const t = lessonById(ids[5]).title;
    expect(card(rl, 2)).toContain(`<a class="tm-go" href="../concepts/${ids[5]}/"><span>Enter</span><b>Lesson 6: ${esc(t)}</b></a>`);
    expect(card(rl, 2, upTo(8))).toContain(`<span>Play it again</span><b>Lesson 5: `);
  });

  it('says where the explorer is and how many of the room are done, only the explorer room saying the first', () => {
    expect(card(rl, 2)).toContain('Your explorer is here. <span class="tm-dim">You have done 1 of 4 lessons.</span>');
    expect(card(rl, 0)).toContain('<p class="tm-sub"><span class="tm-dim">You have done 2 of 2 lessons.</span></p>');
  });
});

describe('map shell', () => {
  const html = shellHtml({ unit: 'room', alt: 'A.', title: '<h1>T</h1>', count: '3 / 9', barExtra: '<b id="x"></b>', film: '', loader: '<div class="st-ld"></div>' });
  it('the bar holds Menu, own buttons, Lessons and the count, in that order', () => {
    const bar = html.match(/<header class="tm-bar"[\s\S]*?<\/header>/)[0];
    const at = k => bar.indexOf(k);
    const order = ['data-go="title"', 'id="x"', 'data-drawer', '3 / 9'].map(at);
    expect(order[0]).toBeGreaterThan(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('the skip link opens the drawer and the title and loader are in the page', () => {
    expect(html).toContain('<a class="tm-skip" href="#lessons" data-drawer>');
    expect(html).toContain('<section class="tm-title" id="tm-title"><h1>T</h1></section>');
    expect(html).toContain('<div class="st-ld"></div>');
  });
});
