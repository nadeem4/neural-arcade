// Lesson page HTML builders. Pure strings; the generator uses them and the page runtime fills in progress, Done and the finish block.
// `lesson` is a flat lesson from model.js (flatLessons / lessonById).
import { GAMES } from '../games.js';
import { videoHtml } from '../concept-page.js';
import { flatLessons, lessonLabel, lessonHref, neighbours, trackHref } from './model.js';
import { esc } from './shell.js';
import { trackById } from './index.js';
import { STOPS, stopOf } from '../../worlds/temple/stops.js';

export const crumbHtml = (lesson, base) =>
  `<a href="${trackHref(lesson.trackId, base)}">${esc(lesson.trackTitle)}</a> / Part ${lesson.partIndex + 1}: ${esc(lesson.partTitle)}`;

// One segment per live lesson of the part; the page script marks the finished ones.
export function wayHtml(lesson) {
  const part = flatLessons().filter(x => x.trackId === lesson.trackId && x.partIndex === lesson.partIndex && x.status === 'live');
  const at = part.findIndex(x => x.id === lesson.id) + 1;
  return `<p class="way"><span>${at} of ${part.length} in this part</span><span class="segs" aria-hidden="true">${part.map(x => `<i data-id="${x.id}"${x.id === lesson.id ? ' class="cur"' : ''}></i>`).join('')}</span></p>`;
}

export function videoSlotHtml(lesson) {
  return lesson.video
    ? videoHtml({ youtube: lesson.video, title: lessonLabel(lesson) })
    : '<p class="video-soon">Video coming soon.</p>';
}

// "Same idea in other games": what other games show of this lesson. The lesson's own game is the caption under the stage instead.
export function wildListHtml(lesson, games = GAMES, base = '') {
  const items = (lesson.wild ?? []).filter(w => w.game !== lesson.game).map(w => {
    const g = games.find(x => x.id === w.game);
    return `<li><a href="${base}games/${esc(w.game)}/">${esc(g?.title ?? w.game)}</a><span>${esc(w.says)}</span></li>`;
  });
  return items.length ? `<h2>Same idea in other games</h2><p class="wild-lead">Each of these games shows this idea in a different world.</p><ul class="wild-list">${items.join('')}</ul>` : '';
}

export function ownLineHtml(lesson, stageHtml) {
  const own = (lesson.wild ?? []).find(w => w.game === lesson.game);
  return own ? `<p class="own">${stageHtml ? 'In this lesson' : 'In this game'}: ${esc(own.says)}</p>` : '';
}

const inTemple = l => trackById(l.trackId).world === 'temple';

const templeLink = (l, base, cls, toRoom) => `<a class="${cls}" href="${trackHref(l.trackId, base)}${toRoom ? `#room-${stopOf(l.n) + 1}` : ''}">Back to the temple</a>`;

const ICONS = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 8 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
};

const topHtml = (lesson, base) => {
  const temple = inTemple(lesson);
  const back = temple ? `<a class="btn back" href="${trackHref(lesson.trackId, base)}#room-${stopOf(lesson.n) + 1}">${ICONS.back}Back to the temple</a><button class="btn" type="button" id="openLessons" aria-haspopup="dialog">${ICONS.list}Lessons</button>` : '';
  return `<p class="ltop">${back}<button class="btn icon" type="button" id="share" aria-label="Share this lesson">${ICONS.share}</button><span id="shareSaid" role="status"></span></p>`;
};

// On a track with a temple world, the last lesson of a stop names the room that follows.
const nextLabel = (l, from) => inTemple(l) && stopOf(l.n) !== stopOf(from.n)
  ? `<span class="n-s">Next room</span><span class="n-l">Next room: ${esc(STOPS[stopOf(l.n)])}, lesson ${l.n}</span>`
  : `<span class="n-s">Next lesson</span><span class="n-l">Next: ${esc(lessonLabel(l))}</span>`;

// Shown by lesson-page.js once the stage dispatches lesson-finish.
export function finishHtml(lesson, base) {
  const { next } = neighbours(lesson.id);
  return `<div class="finish" id="finish" hidden><p class="fin-label">Lesson complete</p><p class="fin-take">${esc(lesson.takeaway)}</p><p class="fin-go">${next ? `<a class="btn primary" href="${lessonHref(next, base)}">${nextLabel(next, lesson)}</a>` : ''}${inTemple(lesson) ? templeLink(lesson, base, 'btn', true) : ''}</p></div>`;
}

export function footHtml(lesson, base) {
  const { prev, next } = neighbours(lesson.id);
  const back = prev ? `<a class="btn quiet fprev" href="${lessonHref(prev, base)}">Previous<span class="sr"> lesson</span></a>` : '';
  const fwd = next ? `<a class="btn primary fnext" href="${lessonHref(next, base)}">${nextLabel(next, lesson)}</a>`
    : (inTemple(lesson) ? templeLink(lesson, base, 'btn primary fnext') : `<a class="btn primary fnext" href="${trackHref(lesson.trackId, base)}">Back to all lessons</a>`);
  return `${back ? `<p class="prev-up">${back}</p>` : ''}<div class="foot" id="foot">${back}${markDoneHtml(false)}${fwd}</div>`;
}

export const markDoneLabel = done => (done ? 'Done<span class="sr"> (undo)</span>' : 'Mark as done');

export const markDoneHtml = done =>
  `<button class="btn" id="markDone" type="button" aria-pressed="${done}">${markDoneLabel(done)}</button>`;

// A whole-game lesson's default stage: the game's banner as a link, and the way into the game.
export function bannerStageHtml(lesson, games = GAMES, base = '') {
  const title = games.find(g => g.id === lesson.game)?.title ?? lesson.game;
  const href = `${base}games/${esc(lesson.game)}/`;
  return `<a class="banner" href="${href}"><img src="${base}games/${esc(lesson.game)}/share.png" width="1280" height="720" alt="${esc(title)}: ${esc(lesson.title)}"></a>
  <p class="banner-play"><a class="btn primary" href="${href}">Play ${esc(title)}</a></p>`;
}

// Read: the lesson's write-up when it has one, else a link to the game's How it works.
export function readHtml(lesson, games, base, writeupHtml) {
  if (writeupHtml) return `<div id="read">
${writeupHtml}
</div>`;
  const g = games.find(x => x.id === lesson.game);
  return `<div id="read"><p><a href="${base}${esc(g?.writeup ?? '')}">Read how ${esc(g?.title ?? lesson.game)} works</a></p></div>`;
}

// The inside of <main> for one lesson: everything from config baked in.
export function lessonBodyHtml(lesson, { games = GAMES, base, writeupHtml, stageHtml }) {
  const wild = wildListHtml(lesson, games, base);
  const [cls, inner] = stageHtml ? ['play own-stage', `${stageHtml}
  ${finishHtml(lesson, base)}`]
    : ['play banner-stage', bannerStageHtml(lesson, games, base)];
  const stage = `<section class="${cls}" id="play" aria-label="Play this lesson">
  ${inner}
</section>`;
  const lead = lesson.question ? `<p class="question">${esc(lesson.question)}</p>` : `<p class="lead">${esc(lesson.says)}</p>`;
  const idea = lesson.question ? `<section class="idea"><h2>The idea</h2><p>${esc(lesson.says)}</p></section>
` : '';
  return `<section class="lhead">
  ${topHtml(lesson, base)}
  <div class="crumb">${crumbHtml(lesson, base)}</div>
  <h1>${esc(lessonLabel(lesson))}</h1>
  ${lead}
  <p class="learn">${esc(lesson.learn)}</p>
  ${wayHtml(lesson)}
</section>

${stage}
${ownLineHtml(lesson, stageHtml)}
${idea}
<div class="side">
  <section id="watch" aria-label="Watch">${videoSlotHtml(lesson)}</section>
  ${wild ? `<section class="wild">${wild}</section>` : ''}
</div>
${readHtml(lesson, games, base, writeupHtml)}

<section class="take"><h2>The lesson</h2><p class="takeaway">${esc(lesson.takeaway)}</p></section>

${footHtml(lesson, base)}`;
}
