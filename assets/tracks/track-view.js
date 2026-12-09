// Track page HTML builders. Pure strings; the generator and the page runtime both use them.
import { GAMES } from '../games.js';
import { TRACKS } from './index.js';
import { flatLessons, lessonLabel, lessonHref, trackHref } from './model.js';
import { trackProgress, nextLesson } from './progress.js';
import { esc } from './shell.js';
import { mapState } from '../world-map/state.js';
import { worldHtml as templeHtml } from '../../worlds/temple/map/menu.js';
import { worldHtml as outpostHtml } from '../../worlds/outpost/map/menu.js';

const WORLD_HTML = { temple: templeHtml, outpost: outpostHtml };

// Phosphor icons (MIT), as in game-page.js.
const icon = d => `<svg aria-hidden="true" focusable="false" viewBox="0 0 256 256" fill="currentColor"><path d="${d}"/></svg>`;
const CHECK = icon('M173.66,98.34a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35A8,8,0,0,1,173.66,98.34ZM232,128A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z');
const CHEVRON = '<svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3l5 5-5 5"/></svg>';

// `verb` is the label of the Continue target's pill: Start with nothing done, else Continue.
function lessonRowHtml(lesson, { state, base, verb }) {
  const body = `<span class="num">${lesson.n}</span>
  <span class="what"><b>${esc(lesson.title)}</b><span class="says">${esc(lesson.says ?? '')}</span></span>`;
  const attrs = `data-lesson="${esc(lesson.id)}" data-state="${state}"`;
  if (state === 'soon') return `<li ${attrs}><div class="lrow">${body}<span class="st">Coming soon</span></div></li>`;
  const st = { done: `<span class="st">${CHECK}Done</span>`, next: `<span class="pill">${verb}</span>`, '': '' }[state];
  return `<li ${attrs}><a class="lrow" href="${lessonHref(lesson, base)}">${body}${st}</a></li>`;
}

const plural = (n, one, many) => (n === 1 ? one : many);

// The progress bar both the track page and the home rows use; `prog` is trackProgress().
export function barHtml(prog, label) {
  const pct = prog.live ? Math.round((prog.done / prog.live) * 100) : 0;
  return `<div class="bar" role="img" aria-label="${label}"><i style="width:${pct}%"></i></div>`;
}

// The inside of <main> for one track, with the saved progress applied.
export function trackBodyHtml(track, { done = [], base = '../', games = GAMES } = {}) {
  const lessons = flatLessons([track]);
  const prog = trackProgress(done, track);
  const next = nextLesson(done, track);
  const label = `${prog.done} of ${prog.live} ${plural(prog.live, 'lesson', 'lessons')} done`;
  const game = track.game ? games.find(g => g.id === track.game) : null;
  const verb = prog.done === 0 ? 'Start' : 'Continue';

  const needs = (track.needs ?? []).map(n => {
    const before = lessons.find(l => l.id === n.before);
    const other = TRACKS.find(t => t.id === n.track);
    return before && other
      ? `<p class="needs">Before ${esc(lessonLabel(before))}, you will want <a href="${trackHref(other.id, base)}">${esc(other.title)}</a>.</p>`
      : '';
  }).join('');

  const button = next
    ? `<a class="btn primary" href="${lessonHref(next, base)}">${verb}: ${esc(lessonLabel(lessons.find(l => l.id === next.id), ', '))}${CHEVRON}</a>`
    : '<p>Every lesson is done.</p>';

  const outline = track.parts.map((part, i) => {
    const p = trackProgress(done, { parts: [part] });
    return `<a href="#part-${i + 1}"><span>Part ${i + 1}: ${esc(part.title)}</span><small>${p.live ? `${p.done} of ${p.live}` : 'Soon'}</small></a>`;
  }).join('\n');

  const parts = track.parts.map((part, i) => {
    const rows = lessons.filter(l => l.partIndex === i).map(l => {
      const state = l.status === 'soon' ? 'soon' : done.includes(l.id) ? 'done' : next?.id === l.id ? 'next' : '';
      return lessonRowHtml(l, { state, base, verb });
    }).join('\n');
    return `<section class="part" id="part-${i + 1}">
  <h2><span class="num">Part ${i + 1}</span> ${esc(part.title)}</h2>
  <ol class="rows">
${rows}
  </ol>
</section>`;
  }).join('\n');

  // Runs before the rows are parsed, so a browser that will show the 3D screen never paints them first, and sizes the screen so it does not resize later.
  const gl2 = '<script>try { const g = document.createElement(\'canvas\').getContext(\'webgl2\'); if (g) { g.getExtension(\'WEBGL_lose_context\')?.loseContext(); const d = document.documentElement, w = document.getElementById(\'world\'); d.classList.add(\'gl2\'); w.style.setProperty(\'--tm-top\', `${w.getBoundingClientRect().top + scrollY}px`); } } catch {}</script>\n';
  return `${track.world ? `<div id="world" data-world="${track.world}">${WORLD_HTML[track.world](mapState(done, track), base)}</div>\n${gl2}` : ''}<div class="tk">
<div class="tkh">
  <h1>${esc(track.title)}</h1>
  <p class="lead">${esc(track.blurb)}</p>
</div>
<aside class="tkc">
  <div class="card">
    <div class="prog"><span class="count">${label}</span>${barHtml(prog, label)}</div>
    ${game ? `<p>Played in ${esc(game.title)}</p>` : ''}
    ${needs}
    ${button}
  </div>
  <nav class="outline" aria-label="Parts of this track">
    <p class="lbl">In this track</p>
${outline}
  </nav>
</aside>
<div class="tkparts">
${track.world ? '<h2 class="tk-all" id="lessons">All lessons</h2>\n' : ''}${parts}
</div>
</div>`;
}
