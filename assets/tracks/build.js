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
import { headerHtml } from '../site.js';
import { loaderHtml } from '../stage/loader.js';
import { STOPS, stopOf } from '../../worlds/temple/stops.js';

const THREE_MAP = { three: 'assets/vendor/three/three.module.min.js', 'three/addons/': 'assets/vendor/three/addons/' };
const TEMPLE_PRELOAD = [
  ...['worlds/temple/art/cinzel-latin-wght.woff2', 'assets/fonts/schibsted-grotesk-latin-wght-normal.woff2'].map(h => `<link rel="preload" as="font" type="font/woff2" crossorigin href="../${h}">`),
  ...['worlds/temple/map/screen.js', 'worlds/temple/map/scene.js', THREE_MAP.three].map(h => `<link rel="modulepreload" href="../${h}">`),
].map(l => `${l}\n`).join('');
const CINZEL_PRELOAD = '<link rel="preload" as="font" type="font/woff2" crossorigin href="../../worlds/temple/art/cinzel-latin-wght.woff2">\n';
const SITE_ALT = 'Neural Arcade: small browser games where tiny neural networks learn in front of you';

export function trackPageHtml(track, games) {
  return pageHtml({
    title: `${track.title} · Neural Arcade`,
    description: track.blurb,
    path: `${track.id}/`,
    depth: 1,
    styles: ['assets/track.css', ...(track.world ? ['assets/stage/loader.css', 'worlds/temple/map/screen.css'] : [])],
    importMap: track.world ? THREE_MAP : null,
    head: track.world ? TEMPLE_PRELOAD : '',
    header: track.world ? headerHtml('../', track.id) : '',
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
  const stageFile = files.read(`concepts/${lesson.id}/stage.html`)?.replace(/\s+$/, '');
  const temple = !!stageFile?.includes('data-stage="temple"');
  const stageHtml = temple ? stageFile.replace('data-stage="temple">', m => m + loaderHtml({ label: `Lesson ${lesson.n}`, name: STOPS[stopOf(lesson.n)], sub: lesson.title })) : stageFile;
  const body = lessonBodyHtml(lesson, { games, base: '../../', writeupHtml, stageHtml });
  return pageHtml({
    title: `${lessonLabel(lesson)} · Neural Arcade`,
    description: lesson.says,
    path: `concepts/${lesson.id}/`,
    depth: 2,
    head: temple ? CINZEL_PRELOAD : '',
    styles: ['assets/concept.css', 'assets/lesson.css', ...(temple ? ['assets/stage/loader.css', 'assets/stage.css'] : [])],
    importMap: temple ? THREE_MAP : null,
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
