import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mapState, enterLesson } from '../assets/world-map/state.js';
import { cardHtml, countHtml } from '../assets/world-map/card.js';
import { drawerHtml, rowHtml } from '../assets/world-map/drawer.js';
import { trackPageHtml, lessonPageHtml } from '../assets/tracks/build.js';
import { trackBodyHtml } from '../assets/tracks/track-view.js';
import { trackById } from '../assets/tracks/index.js';
import { flatLessons } from '../assets/tracks/model.js';
import { GAMES } from '../assets/games.js';
import { ROUTE, routeOf, leg, wears } from '../worlds/outpost/map/layout.js';
import { makeRobot } from '../worlds/outpost/robot-view.js';

const real = trackById('physical-ai');
const pai = { ...real, world: 'outpost' };
const all = flatLessons([pai]);
const NAMES = ['The drop pad', 'The balance rig', 'The sensor mast', 'The cargo maze', 'The workshop', 'The lab', 'The training floor', 'The proving ground', 'The lookout'];
const LIVE = ['body-in-the-world', 'open-loop', 'feedback', 'pid', 'real-motors', 'sensor-fusion', 'kalman-filter', 'localization', 'path-planning', 'path-following', 'arm-kinematics', 'behaviour-cloning', 'compounding-error', 'multimodal-actions', 'physics-step', 'contact', 'environment', 'continuous-actions', 'reward-for-a-body', 'observations', 'parallel-training', 'reality-gap', 'domain-randomization', 'system-identification', 'teacher-student', 'ready-to-ship', 'camera-to-action', 'vision-language-action', 'map-of-physical-ai'];
const card = (i, done = []) => cardHtml(mapState(done, pai), i, done, '../', enterLesson(i, done, pai));

describe('outpost map state', () => {
  it('counts every lesson of the track in the total, and only done live lessons as done', () => {
    expect(countHtml(mapState([], pai))).toBe('<b>0 / 29</b><span class="tm-w">lessons </span>done');
    expect(countHtml(mapState(['pid', 'camera-to-action'], pai))).toBe('<b>2 / 29</b><span class="tm-w">lessons </span>done');
  });

  it('starts at the drop pad on Start, then Continue; with every live lesson done the robot waits at the last live lesson and the line offers the stations again', () => {
    expect(mapState([], pai)).toMatchObject({ line: 'Start', here: 0 });
    expect(mapState(['body-in-the-world'], pai)).toMatchObject({ line: 'Continue', here: 0, next: { id: 'open-loop' } });
    expect(mapState(['body-in-the-world', 'open-loop'], pai)).toMatchObject({ here: 1, next: { id: 'feedback' } });
    expect(mapState(LIVE, pai)).toMatchObject({ line: 'Visit the stations again', here: 8, next: null });
  });
});

describe('outpost drawer', () => {
  const done = ['body-in-the-world', 'open-loop'];
  const html = drawerHtml(mapState(done, pai), done, '../');
  const stations = html.split('<details').slice(1);

  it('holds all 29 lessons once, in order, under the nine stations, and the feedback row is next', () => {
    expect(stations.map(x => x.match(/class="tm-rn">([^<]*)</)[1])).toEqual(NAMES);
    expect(stations.map(x => x.match(/class="tm-n"/g).length)).toEqual([2, 3, 3, 3, 3, 3, 4, 5, 3]);
    expect([...html.matchAll(/class="tm-n" aria-hidden="true">(\d+)</g)].map(m => +m[1])).toEqual(all.map(l => l.n));
    expect(html).toContain('Your robot is here.');
    expect(html).toMatch(/<a class="tm-lr tm-next" href="\.\.\/concepts\/feedback\/"/);
    expect(html).toContain('<span>Continue</span><b>Lesson 3: Feedback</b>');
  });

  it('a lesson that is not live says Coming soon and is not a link', () => {
    const d = rowHtml({ id: 'later', n: 30, title: 'Later', status: 'soon' }, [], null, '../');
    expect(d).toContain('Coming soon');
    expect(d).not.toContain('<a ');
  });

  it('every lesson is live, so every lesson is a link and none says Coming soon', () => {
    expect(LIVE).toHaveLength(all.length);
    expect(html.match(/href="\.\.\/concepts\//g)).toHaveLength(LIVE.length + 1);
    expect(html).not.toContain('Coming soon');
  });

  it('with no live lesson left to do, has no Continue block', () => {
    const d = drawerHtml(mapState(LIVE, pai), LIVE, '../');
    expect(d).not.toContain('class="tm-go"');
  });
});

describe('the camera pod', () => {
  it('is three shapes on the head when asked for and absent otherwise', () => {
    expect(makeRobot({ camera: true }).eye.children).toHaveLength(3);
    expect(makeRobot().eye.children).toHaveLength(0);
  });
});

describe('outpost station card', () => {
  it('a station enters its first lesson that is not done', () => {
    const html = card(8);
    expect(html).toContain('<span>Enter</span><b>Lesson 27: From camera to action</b>');
    expect(html).not.toContain('Coming soon');
    expect(html).toContain('<h2>The lookout</h2>');
  });

  it('station 2 names lesson 3, shows what the robot gains and its job line', () => {
    const html = card(1, ['body-in-the-world', 'open-loop']);
    expect(html).toContain('<span>Enter</span><b>Lesson 3: Feedback</b>');
    expect(html).toContain('The robot gains: <b>A controller</b>');
    expect(html).toContain('A controls engineer tunes the feedback that keeps a machine steady.');
    expect(html).toContain('Your robot is here.');
  });

  it('a finished station with no replay word still says Enter', () => {
    const html = card(0, ['body-in-the-world', 'open-loop']);
    expect(html).toContain('<span>Enter</span>');
    expect(html).not.toContain('undefined');
  });

  it('names the stations either side on its arrows, disabled at station 1 and station 9', () => {
    expect(card(4)).toContain('aria-label="Previous station: The cargo maze" data-tip="The cargo maze" data-room="3"');
    expect(card(4)).toContain('aria-label="Next station: The lab" data-tip="The lab" data-room="5"');
    expect(card(0)).toContain('aria-label="Previous station" disabled');
    expect(card(8)).toContain('aria-label="Next station" disabled');
    expect(card(0).match(/ disabled/g)).toHaveLength(1);
    expect(card(8).match(/ disabled/g)).toHaveLength(1);
  });
});

describe('outpost track page', () => {
  const page = trackPageHtml(pai, GAMES);

  it('carries the title screen, the rows, the gl2 script and the outpost styles, and a Sound button in the bar and on the title', () => {
    expect(page).toMatch(/<div id="world" data-world="outpost">\s*<a class="tm-skip"/);
    expect(page).toContain('<p class="tm-label">Physical AI · 29 lessons</p>');
    expect(page).toContain('<h1>The Outpost</h1>');
    expect(page).toContain('data-lesson="pid"');
    expect(page).toContain("d.classList.add('gl2')");
    for (const css of ['worlds/outpost/map/theme.css', 'worlds/outpost/map/screen.css', 'assets/world-map/map.css']) expect(page).toContain(css);
    expect(page).not.toContain('worlds/temple/map');
    expect(page.match(/data-snd/g)).toHaveLength(2);
    expect(page).not.toContain('Watch the intro');
  });

  it('starts the Chakra Petch title font in the head, before any module', () => {
    const head = page.slice(0, page.indexOf('</head>'));
    for (const w of [600, 700]) {
      expect(head).toContain(`<link rel="preload" as="font" type="font/woff2" crossorigin href="../worlds/outpost/art/chakra-petch-latin-${w}.woff2">`);
    }
    expect(head.indexOf('as="font"')).toBeLessThan(head.indexOf('rel="modulepreload"'));
  });

  it('the loader says the outpost lines, and the bar and strip say stations', () => {
    expect(page).toContain('Switching on the lamps.');
    expect(page).toContain('&quot;Laying the path.&quot;');
    expect(page).toContain('aria-label="Stations"');
    expect(page).toContain('aria-label="Previous station"');
  });

  it('with every live lesson done the gold button opens the map instead of a lesson', () => {
    const html = trackBodyHtml(pai, { done: LIVE, base: '../' });
    expect(html).toContain('<button class="tm-item tm-first" type="button" data-go="map"><span>Visit the stations again');
    expect(html.match(/data-go="map"/g)).toHaveLength(1);
  });

  it('the Start button names the next lesson and Explore the outpost opens the map', () => {
    expect(page).toContain('<a class="tm-item tm-first" href="../concepts/body-in-the-world/"><span>Start<small>Lesson 1: A body in the world, at the drop pad.</small></span></a>');
    expect(page).toContain('<button class="tm-item" type="button" data-go="map"><span>Explore the outpost');
  });
});

describe('outpost lesson page', () => {
  beforeEach(() => { real.world = 'outpost'; });
  afterEach(() => { delete real.world; });
  const pidPage = () => lessonPageHtml(flatLessons([real]).find(l => l.id === 'pid'), GAMES, { read: () => '', exists: () => false });

  it('has Back to the outpost at its station, Lessons and Share', () => {
    const page = pidPage();
    expect(page).toContain('<a class="btn back" href="../../physical-ai/#room-2">');
    expect(page).toContain('Back to the outpost</a><button class="btn" type="button" id="openLessons" aria-haspopup="dialog">');
    expect(page).toContain('id="share"');
    expect(page).not.toContain('temple');
    expect(page).toContain('worlds/outpost/map/theme.css');
  });

  it('lesson 6 goes back to station 3', () => {
    const page = lessonPageHtml(flatLessons([real]).find(l => l.id === 'sensor-fusion'), GAMES, { read: () => '', exists: () => false });
    expect(page).toContain('href="../../physical-ai/#room-3"');
  });

  it('the last lesson of a station names the next station', () => {
    const page = lessonPageHtml(flatLessons([real]).find(l => l.id === 'open-loop'), GAMES, { read: () => '', exists: () => false });
    expect(page).toContain('Next station: The balance rig, lesson 3');
  });
});

describe('outpost lesson order', () => {
  const foot = id => {
    const page = lessonPageHtml(flatLessons([pai]).find(l => l.id === id), GAMES, { read: () => '', exists: () => false });
    return [page.match(/class="btn quiet fprev" href="\.\.\/\.\.\/concepts\/([^/]+)\//)?.[1], page.match(/class="btn primary fnext" href="\.\.\/\.\.\/concepts\/([^/]+)\//)?.[1]];
  };

  it('lessons 3 to 7 follow in order in Previous and Next', () => {
    expect(foot('open-loop')[1]).toBe('feedback');
    expect(foot('feedback')).toEqual(['open-loop', 'pid']);
    expect(foot('pid')).toEqual(['feedback', 'real-motors']);
    expect(foot('real-motors')).toEqual(['pid', 'sensor-fusion']);
    expect(foot('sensor-fusion')).toEqual(['real-motors', 'kalman-filter']);
    expect(foot('kalman-filter')).toEqual(['sensor-fusion', 'localization']);
    expect(foot('localization')[0]).toBe('kalman-filter');
  });

  it('lessons 24 to 26 follow in order in Previous and Next', () => {
    expect(foot('system-identification')[1]).toBe('teacher-student');
    expect(foot('teacher-student')).toEqual(['system-identification', 'ready-to-ship']);
    expect(foot('ready-to-ship')[0]).toBe('teacher-student');
  });

  it('lesson 27 follows lesson 26', () => {
    expect(foot('camera-to-action')[0]).toBe('ready-to-ship');
  });
});

describe('outpost route', () => {
  it('a station is found in the route past the bends that come before it', () => {
    expect([0, 5, 6, 7, 8].map(routeOf)).toEqual([0, 5, 7, 10, 11]);
  });

  it('a leg lists the route points the robot drives through, forward or back, and none when it stays', () => {
    const at = i => ROUTE.findIndex(p => p[2] === i);
    expect(leg(at(5), at(7))).toEqual([at(5) + 1, at(5) + 2, at(5) + 3, at(5) + 4, at(5) + 5]);
    expect(leg(at(7), at(6))).toEqual([at(7) - 1, at(7) - 2, at(7) - 3]);
    expect(leg(at(2), at(2))).toEqual([]);
  });
});

describe('what the robot wears', () => {
  it('nothing with nothing done, the arm after Joints and the hand, the camera after From camera to action', () => {
    expect(wears([])).toEqual({ arm: false, camera: false });
    expect(wears(['arm-kinematics'])).toEqual({ arm: true, camera: false });
    expect(wears(['camera-to-action'])).toEqual({ arm: false, camera: true });
  });

  it('depends on which lessons are done, not how many', () => {
    expect(wears(['pid', 'feedback', 'open-loop', 'body-in-the-world'])).toEqual({ arm: false, camera: false });
  });
});
