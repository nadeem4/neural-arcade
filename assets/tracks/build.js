// Pure page generator: config in, { published path: HTML } out. scripts/build-pages.mjs writes or checks the files.
import { TRACKS } from './index.js';
import { GAMES } from '../games.js';
import { pageHtml } from './shell.js';
import { trackBodyHtml } from './track-view.js';
import { worldOfLesson, lessonBodyHtml } from './lesson-view.js';
import { flatLessons, lessonLabel } from './model.js';
import { highlightPython } from './python.js';
import { typesetMath } from './math.js';
import { linkLessons } from './links.js';
import { expandBlocks } from './blocks.js';
import { headerHtml } from '../site.js';
import { loaderHtml } from '../stage/loader.js';
import { stageHtml as stageSkeleton } from '../stage/skeleton.js';
import { STOPS, stopOf } from '../../worlds/temple/stops.js';
import { STOPS as OUTPOST_STOPS } from '../../worlds/outpost/stops.js';
import { SAYS as OUTPOST_SAYS } from '../../worlds/outpost/says.js';

const THREE_MAP = { three: 'assets/vendor/three/three.module.min.js', 'three/addons/': 'assets/vendor/three/addons/' };
const FONTS = ['worlds/temple/art/cinzel-latin-wght.woff2', 'assets/fonts/schibsted-grotesk-latin-wght-normal.woff2'];
const preload = (base, fonts, modules) => [
  ...fonts.map(h => `<link rel="preload" as="font" type="font/woff2" crossorigin href="${base}${h}">`),
  ...modules.map(h => `<link rel="modulepreload" href="${base}${h}">`),
].map(l => `${l}
`).join('');
const templePreload = (base, modules) => preload(base, FONTS, [...modules, 'worlds/temple/map/scene.js', THREE_MAP.three]);
// What a track page writes in the head for each world's map screen.
const MAPS = {
  temple: { head: base => templePreload(base, ['worlds/temple/map/screen.js']) },
  outpost: { head: base => preload(base, ['worlds/outpost/art/chakra-petch-latin-600.woff2', 'worlds/outpost/art/chakra-petch-latin-700.woff2'], ['worlds/outpost/map/screen.js', 'worlds/outpost/map/scene.js', THREE_MAP.three]) },
};
// The last temple stop is the stairs, drawn as map cards in a taller box (`.st-tall`).
const WORLDS = {
  temple: { where: 'the temple', here: 'In this room', field: 'In reinforcement learning', stops: STOPS, place: l => stopOf(l.n), tall: place => place === STOPS.length - 1, preload: true },
  outpost: { where: 'the outpost', here: 'At this station', field: 'In Physical AI', stops: OUTPOST_STOPS, place: l => l.partIndex, says: OUTPOST_SAYS, css: ['worlds/outpost/outpost.css'] },
};
const SITE_ALT = 'Neural Arcade: small browser games where tiny neural networks learn in front of you';

export function trackPageHtml(track, games) {
  return pageHtml({
    title: `${track.title} · Neural Arcade`,
    description: track.blurb,
    path: `${track.id}/`,
    depth: 1,
    styles: ['assets/track.css', ...(track.world ? ['assets/stage/loader.css', 'assets/world-map/drawer.css', 'assets/world-map/map.css', `worlds/${track.world}/map/theme.css`, `worlds/${track.world}/map/screen.css`] : [])],
    importMap: track.world ? THREE_MAP : null,
    head: track.world ? MAPS[track.world].head('../') : '',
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
  const stageFile = files.read(`concepts/${lesson.id}/stage.html`)?.replace(/\s+$/, '');
  const w = WORLDS[stageFile?.match(/data-stage="([a-z]+)"/)?.[1]];
  const writeupHtml = linkLessons(typesetMath(expandBlocks((writeup ?? '').replace(/\s+$/, ''), w ?? {})
    .replace(/(<pre class="code"><code>)([\s\S]*?)(<\/code><\/pre>)/g, (_, a, code, b) => a + highlightPython(code) + b)), inTrack, lesson.id, '../');
  const own = files.exists(`concepts/${lesson.id}/share.png`);
  const image = own ? `concepts/${lesson.id}/share.png` : `games/${lesson.game}/share.png`;
  let stageHtml = stageFile;
  if (w) {
    const place = w.place(lesson);
    const loader = loaderHtml({ label: `Lesson ${lesson.n}`, name: w.stops[place], sub: lesson.title, says: w.says });
    stageHtml = stageFile.replace(/data-stage="[a-z]+">/, m => m + stageSkeleton({ where: w.where, stops: w.stops, place, tall: !!w.tall?.(place), loader }));
  }
  const body = lessonBodyHtml(lesson, { games, base: '../../', writeupHtml, stageHtml });
  return pageHtml({
    title: `${lessonLabel(lesson)} · Neural Arcade`,
    description: lesson.says,
    path: `concepts/${lesson.id}/`,
    depth: 2,
    head: w?.preload ? templePreload('../../', []) : '',
    header: headerHtml('../../', lesson.trackId),
    styles: ['assets/concept.css', 'assets/lesson.css',
      ...(w ? ['assets/stage/loader.css', 'assets/stage.css', ...(w.css ?? [])] : []),
      ...(worldOfLesson(lesson) ? ['assets/world-map/drawer.css', `worlds/${worldOfLesson(lesson).id}/map/theme.css`] : [])],
    importMap: w ? THREE_MAP : null,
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
