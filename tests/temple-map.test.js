import { describe, it, expect } from 'vitest';
import { sides } from '../worlds/temple/map/sides.js';
import { LAYOUT, PATH, DOORS_N, DOORS_W } from '../worlds/temple/map/layout.js';
import { mapState, enterLesson } from '../worlds/temple/map/state.js';
import { trackById } from '../assets/tracks/index.js';
import { trackPageHtml } from '../assets/tracks/build.js';
import { GAMES } from '../assets/games.js';
import { lessonById } from '../assets/tracks/model.js';
import { finishHtml, footHtml } from '../assets/tracks/lesson-view.js';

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
    expect(LAYOUT.map(s => s.at)).toEqual(at);
  });

  it('every door tile is on the edge of the room that holds it', () => {
    const room = (x, z) => LAYOUT.find(s => x >= s.x && x < s.x + s.rows[0].length && z >= s.z && z < s.z + s.rows.length);
    for (const [x, z] of DOORS_N) expect(z, `north door ${x},${z}`).toBe(room(x, z).z);
    for (const [x, z] of DOORS_W) expect(x, `west door ${x},${z}`).toBe(room(x, z).x);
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
    expect(s.at).toBe(LAYOUT[2].at);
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
    expect(page).toMatch(/<main[^>]*>\s*<div id="world" data-world="temple" hidden><\/div>/);
    expect(page).toContain('worlds/temple/map/screen.css');
    const map = JSON.parse(page.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
    expect(map).toEqual({
      three: '../assets/vendor/three/three.module.min.js',
      'three/addons/': '../assets/vendor/three/addons/',
    });
    expect(page).toContain('data-lesson="sarsa"');
    expect(page).toContain('All lessons');
  });

  it('a track without a world is as before', () => {
    const plain = trackPageHtml(trackById('neural-networks'), GAMES);
    expect(plain).not.toContain('id="world"');
    expect(plain).not.toContain('importmap');
    expect(plain).not.toContain('All lessons');
  });
});

describe('temple map lesson links', () => {
  it('a finished lesson of the rl track offers Back to the temple, at its own room, after Next', () => {
    const html = finishHtml(lessonById('bandit'), '../../');
    const back = '<a class="btn" href="../../reinforcement-learning/#room-2">Back to the temple</a>';
    expect(html).toContain(back);
    expect(html.indexOf('Next')).toBeLessThan(html.indexOf(back));
  });

  it('the last lesson ends on Back to the temple instead of Back to all lessons', () => {
    const html = footHtml(lessonById('map-of-rl'), '../../');
    expect(html).toContain('Back to the temple');
    expect(html).not.toContain('Back to all lessons');
  });

  it('a lesson of a track without a world has no temple button', () => {
    expect(finishHtml(lessonById('learning-from-examples'), '../../')).not.toContain('Back to the temple');
  });
});
