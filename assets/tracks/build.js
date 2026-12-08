// Pure page generator: config in, { published path: HTML } out. scripts/build-pages.mjs writes or checks the files.
import { TRACKS } from './index.js';
import { GAMES } from '../games.js';
import { pageHtml } from './shell.js';
import { trackBodyHtml } from './track-view.js';
import { lessonBodyHtml } from './lesson-view.js';
import { flatLessons, lessonLabel } from './model.js';
import { highlightPython } from './python.js';
import { typesetMath } from './math.js';
import { linkLessons } from './links.js';

const SITE_ALT = 'Neural Arcade: small browser games where tiny neural networks learn in front of you';

export function trackPageHtml(track, games) {
  return pageHtml({
    title: `${track.title} · Neural Arcade`,
    description: track.blurb,
    path: `${track.id}/`,
    depth: 1,
    styles: ['assets/track.css', ...(track.world ? ['worlds/temple/map/drawer.css', 'worlds/temple/map/screen.css'] : [])],
    importMap: track.world ? { three: 'assets/vendor/three/three.module.min.js', 'three/addons/': 'assets/vendor/three/addons/' } : null,
    siteKey: track.id,
    bodyAttrs: `data-track="${track.id}"`,
    mainAttrs: 'id="track" class="wrap"',
    mainHtml: trackBodyHtml(track, { done: [], base: '../', games }),
    scripts: ['assets/track-page.js'],
    imageAlt: SITE_ALT,
  });
}

// A live lesson: the shell plus concepts/<id>/writeup.html, with page.js beside it when there is one.
// Sums marked data-math in the write-up become MathML (math.js).
// The lesson shows the game's banner (or its own concepts/<id>/stage.html), loads no game CSS, and may have no write-up
// (its Read link goes to the game's How it works).
export function lessonPageHtml(lesson, games, files) {
  const writeup = files.read(`concepts/${lesson.id}/writeup.html`);
  const inTrack = flatLessons().filter(l => l.trackId === lesson.trackId);
  const writeupHtml = linkLessons(typesetMath((writeup ?? '').replace(/\s+$/, '')
    .replace(/(<pre class="code"><code>)([\s\S]*?)(<\/code><\/pre>)/g, (_, a, code, b) => a + highlightPython(code) + b)), inTrack, lesson.id, '../');
  const own = files.exists(`concepts/${lesson.id}/share.png`);
  const image = own ? `concepts/${lesson.id}/share.png` : `games/${lesson.game}/share.png`;
  const stageHtml = files.read(`concepts/${lesson.id}/stage.html`)?.replace(/\s+$/, '');
  const body = lessonBodyHtml(lesson, { games, base: '../../', writeupHtml, stageHtml });
  return pageHtml({
    title: `${lessonLabel(lesson)} · Neural Arcade`,
    description: lesson.says,
    path: `concepts/${lesson.id}/`,
    depth: 2,
    styles: ['assets/concept.css', 'assets/lesson.css',
      ...(stageHtml?.includes('data-stage="temple"') ? ['assets/stage.css'] : []),
      ...(TRACKS.find(t => t.id === lesson.trackId)?.world === 'temple' ? ['worlds/temple/map/drawer.css'] : [])],
    siteKey: lesson.trackId,
    bodyAttrs: `data-lesson="${lesson.id}"`,
    mainAttrs: 'class="wrap concept-page lesson-page"',
    mainHtml: body,
    scripts: ['assets/lesson-page.js', ...(files.exists(`concepts/${lesson.id}/page.js`) ? ['./page.js'] : [])],
    image,
    imageAlt: lesson.shareAlt ?? `${lessonLabel(lesson)}, a Neural Arcade lesson`,
  });
}

// `files` (read, exists) looks at the hand-made files beside the generated pages.
export function buildPages({ tracks = TRACKS, games = GAMES, files = { read: () => null, exists: () => false } } = {}) {
  const out = {};
  for (const track of tracks) out[`${track.id}/index.html`] = trackPageHtml(track, games);
  for (const lesson of flatLessons(tracks)) {
    if (lesson.status === 'live') out[`concepts/${lesson.id}/index.html`] = lessonPageHtml(lesson, games, files);
  }
  return out;
}
