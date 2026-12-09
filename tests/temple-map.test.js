import { describe, it, expect } from 'vitest';
import { propSpots } from '../worlds/temple/map/props.js';
import { LAYOUT, PATH, DOORS_N, DOORS_W } from '../worlds/temple/map/layout.js';
import { mapState } from '../assets/world-map/state.js';
import { trackById } from '../assets/tracks/index.js';
import { trackPageHtml, lessonPageHtml } from '../assets/tracks/build.js';
import { GAMES } from '../assets/games.js';
import { lessonById } from '../assets/tracks/model.js';
import { finishHtml } from '../assets/tracks/lesson-view.js';
import { worldHtml } from '../worlds/temple/map/menu.js';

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

describe('temple map page', () => {
  const page = trackPageHtml(rl, GAMES);

  it('a track with a world carries the screen, its import map and its stylesheet, and keeps the rows', () => {
    expect(page).toContain('worlds/temple/map/screen.css');
    expect(page).toContain('assets/world-map/drawer.css');
    expect(page).toContain('assets/world-map/map.css');
    expect(page).toContain('worlds/temple/map/theme.css');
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

  it('a temple lesson page links the shared drawer and the temple theme', () => {
    const page = lessonPageHtml(lessonById('sarsa'), GAMES, { read: () => '', exists: () => false });
    expect(page).toContain('assets/world-map/drawer.css');
    expect(page).toContain('worlds/temple/map/theme.css');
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

describe('temple map bar', () => {
  const five = () => mapState(upTo(5), rl);
  it('the bar holds Menu, sound, Lessons and the count', () => {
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

