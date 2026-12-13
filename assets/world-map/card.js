import { lessonLabel, lessonVideo } from '../tracks/model.js';
import { esc } from '../tracks/shell.js';
import { cap } from './shell.js';
import { ICON, goHtml, lessonsOf, rowHtml } from './drawer.js';

const range = (s, i) => { const ns = lessonsOf(s.track, i).map(l => l.n); return ns[0] === ns.at(-1) ? `Lesson ${ns[0]}` : `Lessons ${ns[0]} to ${ns.at(-1)}`; };
export const partLine = (track, i) => [...new Map(lessonsOf(track, i).map(l => [l.partIndex, `Part ${l.partIndex + 1}: ${l.partTitle}`])).values()].join('; ');
export const full = (s, i) => s.done[i] === s.totals[i];

const PLAY = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>';
const MAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/></svg>';

export const countHtml = s => `<b>${s.count} / ${s.total}</b><span class="tm-w">lessons </span>done`;

export const pinsHtml = s => s.world.stops.map((name, i) => {
  const ok = full(s, i), doneHere = s.done[i];
  return `<button class="tm-pin${ok ? ' done' : i === s.here ? ' here' : ''}" type="button" data-room="${i}" aria-label="${cap(s.world.words.unit)} ${i + 1}: ${esc(name)}, ${doneHere} of ${s.totals[i]} lessons done"><i>${ok ? '&#10003;' : i + 1}</i><span>${i === s.here && !ok ? '<strong>You are here</strong>' : ''}${esc(name)}<em>${range(s, i)}</em></span></button>`;
}).join('');

export const stripNameHtml = (s, i) => `${i === s.here ? '<strong>You are here</strong>' : ''}${i + 1}. ${esc(s.world.stops[i])}<em>${range(s, i)}</em>`;

const arrow = (dir, i, name, icon, unit) => {
  const word = `${dir < 0 ? 'Previous' : 'Next'} ${unit}`;
  return name
    ? `<button class="tm-ib${dir > 0 ? ' tm-end' : ''}" type="button" aria-label="${word}: ${esc(name)}" data-tip="${esc(name)}" data-room="${i + dir}">${icon}</button>`
    : `<button class="tm-ib" type="button" aria-label="${word}" disabled>${icon}</button>`;
};

const vidButton = l => {
  const v = lessonVideo(l);
  return v ? `<button class="tm-vid" type="button" data-video="${esc(v.id)}"${v.start > 0 ? ` data-start="${v.start}"` : ''} data-title="${esc(lessonLabel(l))}" aria-label="Play the video for lesson ${l.n}">${PLAY}Play video</button>` : '';
};

export function cardHtml(s, i, done, base, enter) {
  const { world } = s, { stops, words } = world;
  const ls = lessonsOf(s.track, i);
  const row = l => `<li>${rowHtml(l, done, s.next, base)}${l.learn ? `<p class="tm-learn">${esc(l.learn)}</p>` : ''}${vidButton(l)}</li>`;
  return `<p class="tm-part">${esc(partLine(s.track, i))}</p><h2>${esc(stops[i])}</h2><p class="tm-sub">${i === s.here ? `${words.here} ` : ''}<span class="tm-dim">You have done ${s.done[i]} of ${s.totals[i]} lessons.</span></p><p class="tm-beat">${esc(s.world.beat(i))}</p>${world.gain ? `<p class="tm-gain">${words.gains} <b>${esc(world.gain(i))}</b></p><p class="tm-job">${esc(world.job(i))}</p>` : ''}
${enter ? goHtml(full(s, i) && words.replay ? words.replay : 'Enter', enter, base) : ''}
<div class="tm-nav">${arrow(-1, i, stops[i - 1], ICON.left, words.unit)}<button class="tm-mapb" type="button" data-room="-1">${MAP}Back to the map</button>${arrow(1, i, stops[i + 1], ICON.right, words.unit)}</div>
<ol class="tm-ls">${ls.map(row).join('')}</ol>`;
}
