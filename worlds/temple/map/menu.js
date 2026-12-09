import { STOPS } from '../stops.js';
import { lessonHref } from '../../../assets/tracks/model.js';
import { esc } from '../../../assets/tracks/shell.js';
import { loaderHtml } from '../../../assets/stage/loader.js';
import { full, countHtml } from '../../../assets/world-map/card.js';

const SPEAKER = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2z"/><path class="tm-x" d="M11 6l4 4M15 6l-4 4"/></svg>';
const LIST = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12"/></svg>';
const sound = bar => `<button class="tm-btn" type="button" data-snd${bar ? ' aria-label="Sound"' : ''}>${SPEAKER}<span${bar ? ' class="tm-w"' : ''}>Sound: off</span></button>`;

export const worldHtml = (s, base) => `<a class="tm-skip" href="#lessons" data-drawer>Skip to the list of lessons</a>
<canvas class="tm-cv" role="img" aria-label="The temple seen from above: ten rooms joined by passages, with the explorer standing in one of them."></canvas>
<div class="tm-vig"></div>
<div class="tm-pins" hidden></div>
<section class="tm-title" id="tm-title">${titleHtml(s, base)}</section>
<header class="tm-bar" hidden><div class="tm-row"><button class="tm-btn" type="button" data-go="title">Menu</button>${sound(true)}<button class="tm-btn" type="button" data-drawer>${LIST}Lessons</button></div><p class="tm-count">${countHtml(s)}</p></header>
<nav class="tm-strip" hidden aria-label="Rooms"><button class="tm-btn" type="button" data-step="-1" aria-label="Previous room">&lsaquo;</button><button class="tm-btn tm-name" type="button" data-open></button><button class="tm-btn" type="button" data-step="1" aria-label="Next room">&rsaquo;</button></nav>
<section class="tm-panel" id="tm-panel" hidden tabindex="-1" aria-label="Room"></section>
<div class="tm-film" hidden><div class="tm-cap off" aria-live="polite"><p class="tm-label"></p><h2></h2><p></p></div><div class="tm-top">${sound()}<button class="tm-btn" type="button" data-go="map">Skip the intro</button></div></div>
<p class="tm-fps" hidden></p>
${loaderHtml({ label: 'Reinforcement learning', name: 'The Sunken Temple', sub: 'One explorer, ten rooms.', link: { href: '#lessons', text: 'See all lessons' } })}`;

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
