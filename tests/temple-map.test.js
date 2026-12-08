import { describe, it, expect } from 'vitest';
import { sides } from '../worlds/temple/map/sides.js';
import { propSpots } from '../worlds/temple/map/props.js';
import { LAYOUT, PATH, DOORS_N, DOORS_W } from '../worlds/temple/map/layout.js';
import { mapState, enterLesson } from '../worlds/temple/map/state.js';
import { trackById } from '../assets/tracks/index.js';
import { trackPageHtml, lessonPageHtml } from '../assets/tracks/build.js';
import { GAMES } from '../assets/games.js';
import { lessonById } from '../assets/tracks/model.js';
import { finishHtml } from '../assets/tracks/lesson-view.js';
import { worldHtml, cardHtml, countHtml } from '../worlds/temple/map/menu.js';
import { drawerHtml } from '../worlds/temple/map/drawer.js';
import { STOPS } from '../worlds/temple/stops.js';
import { esc } from '../assets/tracks/shell.js';

const rl = trackById('reinforcement-learning');
const ids = rl.parts.flatMap(p => p.lessons).map(l => l.id);
const upTo = n => ids.slice(0, n);

const tileAt = (x, z) => {
  for (const s of LAYOUT) {
    const c = x - s.x, r = z - s.z;
    if (r >= 0 && r < s.rows.length && c >= 0 && c < s.rows[0].length) return s.rows[r][c];
  }
  return null;
};

describe('temple map layout', () => {
  it('every stop draws its room with the start tile and the corridor door as plain floor', () => {
    const drawn = {
      corridor: ['......P..', '...P.....'],
      chamber: ['...T', 'N...', '....', '...P'],
      hall: ['......', '......', '......', '......', '.....T', '.PPPP.'],
      cavern: ['............', '............', '............', '.....P....P.', '...P........', '...........P', '.....P......', '......P.....', '.........P..', '....P.......', '......P.....', '...........T'],
      mosaic: ['.......', '.#####.', '.gggggT'],
      'chest-room': ['C.C.C', '.....', '.....'],
      stairs: ['.....', '.....', '.....'],
    };
    expect(LAYOUT.map(s => s.room)).toEqual(['corridor', 'chest-room', 'chamber', 'hall', 'hall', 'cavern', 'chamber', 'hall', 'mosaic', 'stairs']);
    for (const s of LAYOUT) expect(s.rows, s.room).toEqual(drawn[s.room]);
  });

  it('the explorer walks one tile at a time, never twice on a tile, never over a pit or a pillar', () => {
    const seen = new Set();
    PATH.forEach(([x, z], i) => {
      const key = `${x},${z}`;
      expect(seen.has(key), `repeats ${key}`).toBe(false);
      seen.add(key);
      if (i) expect(Math.abs(x - PATH[i - 1][0]) + Math.abs(z - PATH[i - 1][1]), `step to ${key}`).toBe(1);
      expect(['P', '#'], `tile ${key}`).not.toContain(tileAt(x, z));
    });
  });

  it('the walk passes each stop stand in stop order', () => {
    const at = LAYOUT.map(s => PATH.findIndex(([x, z]) => x === s.stand[0] && z === s.stand[1]));
    expect(at.every(i => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it('every door tile is on the edge of the room that holds it', () => {
    const room = (x, z) => LAYOUT.find(s => x >= s.x && x < s.x + s.rows[0].length && z >= s.z && z < s.z + s.rows.length);
    for (const [x, z] of DOORS_N) expect(z, `north door ${x},${z}`).toBe(room(x, z).z);
    for (const [x, z] of DOORS_W) expect(x, `west door ${x},${z}`).toBe(room(x, z).x);
  });
});

describe('temple map props', () => {
  const onPath = new Set(PATH.map(([x, z]) => `${x},${z}`));
  const doors = new Set([...DOORS_N, ...DOORS_W].map(([x, z]) => `${x},${z}`));
  const all = () => { const p = propSpots(); return [...p.barrels, ...p.coins, ...p.story]; };

  it('the same tiles come back on every call, with some barrels and coins', () => {
    expect(propSpots()).toEqual(propSpots());
    expect(propSpots().barrels.length).toBeGreaterThan(0);
    expect(propSpots().coins.length).toBeGreaterThan(0);
  });

  it('no prop sits on the walk, a pit, a chest, a pillar, a door, the stairs or outside a room, or shares a tile', () => {
    const seen = new Set();
    for (const { x, z } of all()) {
      const k = `${x},${z}`;
      expect(onPath.has(k), `${k} on the walk`).toBe(false);
      expect(doors.has(k), `${k} at a door`).toBe(false);
      expect(tileAt(x, z), `${k} tile`).toBe('.');
      expect(LAYOUT.find(s => x >= s.x && x < s.x + s.rows[0].length && z >= s.z && z < s.z + s.rows.length).rise, `${k} on the stairs`).toBeUndefined();
      expect(seen.has(k), `${k} twice`).toBe(false);
      seen.add(k);
    }
  });

  it('the great hall gets a book, the hall without the rulebook an empty stand, the arrow chamber arrows and the map room a table', () => {
    const story = propSpots().story;
    const stopOf = ({ x, z }) => LAYOUT.findIndex(s => x >= s.x && x < s.x + s.rows[0].length && z >= s.z && z < s.z + s.rows.length);
    expect(story.map(p => [stopOf(p), p.kind]).sort((a, b) => a[0] - b[0])).toEqual([[3, 'book'], [4, 'stand'], [6, 'arrows'], [7, 'table']]);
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

describe('temple map page', () => {
  const page = trackPageHtml(rl, GAMES);

  it('a track with a world carries the screen, its import map and its stylesheet, and keeps the rows', () => {
    expect(page).toContain('worlds/temple/map/screen.css');
    expect(page).toContain('worlds/temple/map/drawer.css');
    const map = JSON.parse(page.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
    expect(map).toEqual({
      three: '../assets/vendor/three/three.module.min.js',
      'three/addons/': '../assets/vendor/three/addons/',
    });
    expect(page).toContain('data-lesson="sarsa"');
  });

  it('writes the site header into the page, so the screen is not pushed down when the page module runs', () => {
    expect(page).toMatch(/<header data-site="reinforcement-learning"><div class="wrap top">/);
    expect(trackPageHtml(trackById('neural-networks'), GAMES)).toContain('<header data-site="neural-networks"></header>');
  });

  it('starts the downloads the screen needs in the head, before any script runs', () => {
    const head = page.slice(0, page.indexOf('</head>'));
    for (const href of ['worlds/temple/map/screen.js', 'worlds/temple/map/scene.js', 'assets/vendor/three/three.module.min.js']) {
      expect(head).toContain(`<link rel="modulepreload" href="../${href}">`);
    }
    for (const href of ['worlds/temple/art/cinzel-latin-wght.woff2', 'assets/fonts/schibsted-grotesk-latin-wght-normal.woff2']) {
      expect(head).toContain(`<link rel="preload" as="font" type="font/woff2" crossorigin href="../${href}">`);
    }
    expect(head).not.toContain('as="image"');
    expect(head.indexOf('as="font"')).toBeLessThan(head.indexOf('rel="modulepreload"'));
    expect(trackPageHtml(trackById('neural-networks'), GAMES)).not.toContain('rel="preload"');
  });

  it('has one h1 in the title screen and one in the rows', () => {
    const world = page.slice(page.indexOf('<div id="world"'), page.indexOf('<div class="tk">'));
    expect(world.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(page.slice(page.indexOf('<div class="tk">')).match(/<h1[\s>]/g)).toHaveLength(1);
  });

  it('a lesson page carries the import map only when its stage is the temple', () => {
    const files = stage => ({ read: p => (p.endsWith('stage.html') ? stage : ''), exists: () => false });
    const lesson = lessonById('sarsa');
    const map = JSON.parse(lessonPageHtml(lesson, GAMES, files('<div class="st-root" data-stage="temple"></div>')).match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
    expect(map).toEqual({ three: '../../assets/vendor/three/three.module.min.js', 'three/addons/': '../../assets/vendor/three/addons/' });
    expect(lessonPageHtml(lesson, GAMES, files(undefined))).not.toContain('importmap');
  });

  it('a track without a world is as before', () => {
    const plain = trackPageHtml(trackById('neural-networks'), GAMES);
    expect(plain).not.toContain('id="world"');
    expect(plain).not.toContain('importmap');
    expect(plain).not.toContain('drawer.css');
  });
});

describe('temple map lesson links', () => {
  it('a finished lesson of the rl track offers Back to the temple, at its own room, after Next', () => {
    const html = finishHtml(lessonById('bandit'), '../../');
    const back = '<a class="btn" href="../../reinforcement-learning/#room-2">Back to the temple</a>';
    expect(html).toContain(back);
    expect(html.indexOf('Next')).toBeLessThan(html.indexOf(back));
  });

  it('a lesson of a track without a world has no temple button', () => {
    expect(finishHtml(lessonById('learning-from-examples'), '../../')).not.toContain('Back to the temple');
  });
});

describe('temple map drawer', () => {
  const done = upTo(5);
  const s = mapState(done, rl);
  const html = drawerHtml(s, done, '../');
  const rooms = html.split('<details').slice(1);
  const idsIn = part => [...part.matchAll(/href="\.\.\/concepts\/([\w-]+)\/"/g)].map(m => m[1]);
  const row = (page, id) => page.match(new RegExp(`<a class="tm-lr[^"]*" href="\\.\\./concepts/${id}/"[^>]*>[^]*?</a>`))[0];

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

describe('temple map bar', () => {
  const five = () => mapState(upTo(5), rl);
  it('the count says lessons done only from 861 px, and the bar holds Menu, sound, Lessons and the count', () => {
    expect(countHtml(five())).toBe('<b>5 / 26</b><span class="tm-w">lessons </span>done');
    const html = worldHtml(five(), '../');
    expect(html).toContain('<p class="tm-count"><b>5 / 26</b><span class="tm-w">lessons </span>done</p>');
    const bar = html.match(/<header class="tm-bar"[\s\S]*?<\/header>/)[0];
    expect(bar.indexOf('data-go="title"')).toBeLessThan(bar.indexOf('data-snd'));
    expect(bar.indexOf('data-snd')).toBeLessThan(bar.indexOf('data-drawer'));
    expect(bar.indexOf('data-drawer')).toBeLessThan(bar.indexOf('tm-count'));
  });

  it('the skip link opens the drawer', () => {
    expect(worldHtml(five(), '../')).toContain('<a class="tm-skip" href="#lessons" data-drawer>');
  });
});

