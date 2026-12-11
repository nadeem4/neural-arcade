import { lessonHref } from '../../../assets/tracks/model.js';
import { esc } from '../../../assets/tracks/shell.js';
import { loaderHtml } from '../../../assets/stage/loader.js';
import { shellHtml } from '../../../assets/world-map/shell.js';
import { full, countHtml } from '../../../assets/world-map/card.js';

const SPEAKER = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2z"/><path class="tm-x" d="M11 6l4 4M15 6l-4 4"/></svg>';
const sound = bar => `<button class="tm-btn" type="button" data-snd${bar ? ' aria-label="Sound"' : ''}>${SPEAKER}<span${bar ? ' class="tm-w"' : ''}>Sound: off</span></button>`;

export const worldHtml = (s, base) => shellHtml({
  unit: 'station',
  alt: 'The outpost: a base on a red mesa at dusk, with nine stations joined by a lit path and the robot standing at one of them.',
  title: titleHtml(s, base),
  barExtra: sound(true),
  film: '',
  loader: loaderHtml({ label: 'Physical AI', name: 'The Outpost', sub: 'One robot, nine stations.', says: s.world.loading, link: { href: '#lessons', text: 'See all lessons' } }),
  count: countHtml(s),
});

export function titleHtml(s, base) {
  const n = s.next;
  const first = n
    ? `<a class="tm-item tm-first" href="${lessonHref(n, base)}"><span>${esc(s.line)}<small>Lesson ${n.n}: ${esc(n.title)}, at ${esc(s.world.stops[s.here].toLowerCase())}.</small></span></a>`
    : `<button class="tm-item tm-first" type="button" data-go="map"><span>${esc(s.line)}<small>Every lesson that is ready is done. More are coming.</small></span></button>`;
  const explore = n ? '<button class="tm-item" type="button" data-go="map"><span>Explore the outpost<small>Open the map and visit any station you like.</small></span></button>' : '';
  return `<div class="tm-crest"><p class="tm-label">Physical AI · ${s.total} lessons</p><h1>The Outpost</h1><p>One robot arrives in a crate and cannot stand up. Nine stations later it balances, sees, plans, learns in a simulator it built, and works by itself.</p></div>
<div class="tm-lower"><nav class="tm-menu" aria-label="Main menu">
${first}
${explore}
</nav>
<div class="tm-foot"><span class="tm-pips" aria-hidden="true">${s.world.stops.map((_, i) => `<i class="${full(s, i) ? 'done' : i === s.here && n ? 'here' : ''}"></i>`).join('')}</span><span>${s.count} of ${s.total} lessons done</span>${sound()}</div></div>`;
}
