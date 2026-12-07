import { STOPS, STOP_LESSONS, stopOf } from '../stops.js';
import { LAYOUT } from './layout.js';
import { flatLessons, lessonHref, lessonLabel } from '../../../assets/tracks/model.js';
import { esc } from '../../../assets/tracks/shell.js';

const lessonsOf = (track, i) => flatLessons([track]).filter(l => stopOf(l.n) === i);
const range = i => { const [a, b] = STOP_LESSONS[i]; return a === b ? `Lesson ${a}` : `Lessons ${a} to ${b}`; };
export const partLine = (track, i) => [...new Map(lessonsOf(track, i).map(l => [l.partIndex, `Part ${l.partIndex + 1}: ${l.partTitle}`])).values()].join('; ');
const full = (s, i) => s.done[i] === s.totals[i];

const SPEAKER = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2z"/><path class="tm-x" d="M11 6l4 4M15 6l-4 4"/></svg>';
const LIST = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12"/></svg>';
const PLAY = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>';
const sound = bar => `<button class="tm-btn" type="button" data-snd${bar ? ' aria-label="Sound"' : ''}>${SPEAKER}<span${bar ? ' class="tm-w"' : ''}>Sound: off</span></button>`;

export const countHtml = s => `<b>${s.count} / ${s.total}</b><span class="tm-w">lessons </span>done`;

export const worldHtml = (s, base, done) => `<a class="tm-skip" href="#lessons" data-drawer>Skip to the list of lessons</a>
<picture><source media="(max-width: 860px)" srcset="${base}worlds/temple/art/map-poster-narrow.jpg"><img class="tm-poster" fetchpriority="high" src="${base}worlds/temple/art/map-poster.jpg" alt="" width="1600" height="696"></picture>
<canvas class="tm-cv" role="img" aria-label="The temple seen from above: ten rooms joined by passages, with the explorer standing in one of them."></canvas>
<div class="tm-vig"></div>
<div class="tm-pins" hidden></div>
<section class="tm-title" id="tm-title">${titleHtml(s, base)}</section>
<header class="tm-bar" hidden><div class="tm-row"><button class="tm-btn" type="button" data-go="title">Menu</button>${sound(true)}<button class="tm-btn" type="button" data-drawer>${LIST}Lessons</button></div><p class="tm-count">${countHtml(s)}</p></header>
<nav class="tm-strip" hidden aria-label="Rooms"><button class="tm-btn" type="button" data-step="-1" aria-label="Previous room">&lsaquo;</button><button class="tm-btn tm-name" type="button" data-open></button><button class="tm-btn" type="button" data-step="1" aria-label="Next room">&rsaquo;</button></nav>
<section class="tm-panel" id="tm-panel" hidden tabindex="-1" aria-label="Room"></section>
${drawerHtml(s, done, base)}
<div class="tm-film" hidden><div class="tm-cap off" aria-live="polite"><p class="tm-label"></p><h2></h2><p></p></div><div class="tm-top">${sound()}<button class="tm-btn" type="button" data-go="map">Skip the intro</button></div></div>
<p class="tm-fps" hidden></p>`;

export function titleHtml(s, base) {
  const n = s.next;
  const sub = n ? `Lesson ${n.n}: ${esc(n.title)}, in ${esc(STOPS[s.here].toLowerCase())}.` : 'You finished all 26 lessons. Start again from the corridor.';
  const go = n ?? s.first;
  return `<div class="tm-crest"><p class="tm-label">Reinforcement learning</p><h1>The Sunken Temple</h1><p>One explorer, ten rooms, 26 lessons. Every room teaches one more way to learn from reward.</p></div>
<div class="tm-lower"><nav class="tm-menu" aria-label="Main menu">
<a class="tm-item tm-first" href="${lessonHref(go, base)}"><span>${esc(s.line)}<small>${sub}</small></span></a>
<button class="tm-item tm-intro" type="button" data-go="intro"><span>Watch the intro<small>A walk through all ten rooms, about a minute and a half.</small></span></button>
<button class="tm-item" type="button" data-go="map"><span>Choose a room<small>Open the map and enter any room you like.</small></span></button>
</nav>
<div class="tm-foot"><span class="tm-pips" aria-hidden="true">${STOPS.map((_, i) => `<i class="${full(s, i) ? 'done' : i === s.here && n ? 'here' : ''}"></i>`).join('')}</span><span>${s.count} of ${s.total} lessons done</span>${sound()}</div></div>`;
}

export const pinsHtml = s => STOPS.map((name, i) => {
  const ok = full(s, i), doneHere = s.done[i];
  return `<button class="tm-pin${ok ? ' done' : i === s.here ? ' here' : ''}" type="button" data-room="${i}" aria-label="Room ${i + 1}: ${esc(name)}, ${doneHere} of ${s.totals[i]} lessons done"><i>${ok ? '&#10003;' : i + 1}</i><span>${i === s.here && !ok ? '<strong>You are here</strong>' : ''}${esc(name)}<em>${range(i)}</em></span></button>`;
}).join('');

export const stripNameHtml = (s, i) => `${i === s.here ? '<strong>You are here</strong>' : ''}${i + 1}. ${esc(STOPS[i])}<em>${range(i)}</em>`;

const rowHtml = (l, done, next, base) => {
  const ok = done.includes(l.id), nxt = next?.id === l.id;
  return `<a class="${ok ? 'done' : ''}" href="${lessonHref(l, base)}"><b>${l.n}</b>${esc(l.title)}<u>${ok ? 'Done' : nxt ? 'Next' : ''}</u></a>`;
};

export function drawerHtml(s, done, base) {
  const go = s.next
    ? `<a class="tm-btn tm-go" href="${lessonHref(s.next, base)}">Continue: lesson ${s.next.n}</a>`
    : `<a class="tm-btn tm-go" href="${lessonHref(s.first, base)}">Play it again</a>`;
  const rooms = STOPS.map((name, i) => `<h3${i === s.here ? ' class="here"' : ''}>${esc(name)}<small>${i === s.here ? 'You are here' : `Room ${i + 1}`}</small></h3>
<ol>${lessonsOf(s.track, i).map(l => `<li>${rowHtml(l, done, s.next, base)}</li>`).join('')}</ol>`).join('');
  return `<dialog class="tm-drawer" aria-label="All lessons"><div class="tm-db"><div class="tm-dh"><h2>All lessons</h2><button class="tm-btn" type="button" data-drawer-close>Close</button></div>
<div class="tm-pr"><span>${s.count} / ${s.total} done</span>${go}</div>
${rooms}</div></dialog>`;
}

export function cardHtml(s, i, done, base, enter) {
  const ls = lessonsOf(s.track, i);
  const row = l => `<li>${rowHtml(l, done, s.next, base)}<p class="tm-learn">${esc(l.learn)}</p>${l.video ? `<button class="tm-btn tm-play" type="button" data-video="${esc(l.video)}" data-title="${esc(lessonLabel(l))}">${PLAY}Play video</button>` : ''}</li>`;
  return `<p class="tm-label">${esc(partLine(s.track, i))}</p><h2>${esc(STOPS[i])}</h2><p>${esc(LAYOUT[i].beat)}</p>
<div class="tm-row"><a class="tm-btn tm-go" href="${lessonHref(enter, base)}">${full(s, i) ? 'Play it again' : `Enter: lesson ${enter.n}`}</a><button class="tm-btn" type="button" data-room="-1">Back to the map</button></div>
<div class="tm-row">${i > 0 ? `<button class="tm-btn" type="button" data-room="${i - 1}">Previous room</button>` : ''}${i < STOPS.length - 1 ? `<button class="tm-btn" type="button" data-room="${i + 1}">Next room</button>` : ''}</div>
<ol>${ls.map(row).join('')}</ol>`;
}
