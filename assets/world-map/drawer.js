import { worldOf } from './worlds.js';
import { flatLessons, lessonHref, lessonLabel, trackHref } from '../tracks/model.js';
import { esc } from '../tracks/shell.js';

export const lessonsOf = (track, i) => flatLessons([track]).filter(l => worldOf(track).stopOf(l.n) === i);

const svg = (cls, body) => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
export const ICON = {
  ok: svg('tm-ok', '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.5 2.5 5.5-5.5"/>'),
  nx: svg('tm-nx', '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"/>'),
  todo: svg('tm-todo', '<circle cx="12" cy="12" r="9"/>'),
  chev: svg('tm-chev', '<path d="m9 6 6 6-6 6"/>'),
  left: svg('', '<path d="m15 6-6 6 6 6"/>'),
  right: svg('', '<path d="m9 6 6 6-6 6"/>'),
  close: svg('', '<path d="M6 6l12 12M18 6 6 18"/>'),
};

// One lesson as a link: state icon, number, title, and the word Next or This page. `cur` is the lesson id of the page it sits on.
export function rowHtml(l, done, next, base, cur) {
  if (l.status !== 'live') return `<div class="tm-lr tm-soon">${ICON.todo}<span class="tm-n" aria-hidden="true">${l.n}</span><span><span class="tm-sr">Lesson ${l.n}: </span>${esc(l.title)}</span><span class="tm-tag">Coming soon</span></div>`;
  const ok = done.includes(l.id), nx = next?.id === l.id, here = l.id === cur;
  const state = ok ? 'Done.' : nx ? 'Next lesson.' : 'Not started.';
  const tag = here ? '<span class="tm-tag">This page</span>' : nx ? '<span class="tm-tag" aria-hidden="true">Next</span>' : '';
  return `<a class="tm-lr${nx ? ' tm-next' : ''}${here ? ' tm-cur' : ''}" href="${lessonHref(l, base)}"${here ? ' aria-current="page"' : ''}>${ok ? ICON.ok : nx ? ICON.nx : ICON.todo}<span class="tm-n" aria-hidden="true">${l.n}</span><span><span class="tm-sr">Lesson ${l.n}: </span>${esc(l.title)}<span class="tm-sr"> ${state}</span></span>${tag}</a>`;
}

export const goHtml = (label, l, base) => `<a class="tm-go" href="${lessonHref(l, base)}"><span>${label}</span><b>${esc(lessonLabel(l))}</b></a>`;

export function drawerHtml(s, done, base, cur) {
  const { stops, stopOf, words } = s.world;
  const here = cur && flatLessons([s.track]).find(l => l.id === cur);
  const mine = here ? stopOf(here.n) : -1;
  const rooms = stops.map((name, i) => {
    const ls = lessonsOf(s.track, i), n = s.done[i];
    const sub = i === s.here ? words.here : i === mine ? `This lesson is in this ${words.unit}.` : '';
    return `<details${i === s.here || i === mine ? ' open' : ''} class="tm-room${n === ls.length ? ' tm-full' : ''}${i === s.here ? ' tm-at' : ''}"><summary><span class="tm-num" aria-hidden="true">${i + 1}</span><span class="tm-rn">${esc(name)}${sub ? `<span class="tm-subl">${sub}</span>` : ''}<span class="tm-sr">, ${n} of ${ls.length} lessons done</span></span><span class="tm-of" aria-hidden="true">${n} of ${ls.length}</span>${ICON.chev}</summary>
<ol class="tm-ls">${ls.map(l => `<li>${rowHtml(l, done, s.next, base, cur)}</li>`).join('')}</ol></details>`;
  }).join('');
  const go = s.next ? goHtml(words.cont, s.next, base) : words.replay ? goHtml(words.replay, s.first, base) : '';
  const foot = here ? `<div class="tm-df"><a href="${trackHref(s.track.id, base)}#room-${mine + 1}">${ICON.left}${words.back}</a></div>` : '';
  return `<dialog class="tm-drawer" data-world="${s.world.id}" aria-labelledby="tm-drt"><div class="tm-dh"><h2 id="tm-drt">All lessons</h2><button class="tm-ib tm-end" type="button" aria-label="Close" data-tip="Close" data-drawer-close>${ICON.close}</button></div>
<div class="tm-prog"><p class="tm-count-l"><b>${s.count} of ${s.total}</b> lessons done</p><div class="tm-track" aria-hidden="true"><i style="width:${Math.round(100 * s.count / s.total)}%"></i></div>${go}</div>
<div class="tm-list">${rooms}</div>${foot}</dialog>`;
}

export function openDrawer(root, html, opener) {
  root.querySelector('.tm-drawer')?.remove();
  root.insertAdjacentHTML('beforeend', html);
  const d = root.querySelector('.tm-drawer');
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-drawer-close]')) d.close(); });
  d.addEventListener('close', () => { d.remove(); opener?.focus({ preventScroll: true }); });
  d.showModal();
  (d.querySelector('[aria-current]') ?? d.querySelector('.tm-next'))?.scrollIntoView({ block: 'center' });
}
