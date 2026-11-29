import { TRACKS } from '../../assets/tracks/index.js';
import { lessonById, lessonLabel, lessonHref } from '../../assets/tracks/model.js';

// The two Treasure Room levels: one idea each, keyed by the id of its lesson; `assumes` lists the lesson ids a level builds on. Level names live in the track config, not here.
export const LEVELS = [
  { id: 'value', assumes: ['policy'],
    brief: 'Sweep to spread worth outward from the treasure, then walk uphill to it.',
    lesson: 'Value is how good it is to stand here.',
    info: 'The number on a tile is the return the robot can expect if it starts there and plays well.' },
  { id: 'mdp', assumes: ['value'],
    brief: 'Make the floor icy so moves sometimes slip, and watch the best plan change.',
    lesson: 'The best plan changes once moves are uncertain.',
    info: 'On ice a move works 80% of the time and slips to each side 10% of the time.' },
];

// The "Builds on" line under a level's brief: links to the live lessons it assumes. Pages sit two folders deep, so base is ../../.
export function assumesHtml(level, tracks = TRACKS, base = '../../') {
  const links = (level.assumes ?? []).map(id => lessonById(id, tracks)).filter(l => l?.status === 'live')
    .map(l => `<a href="${lessonHref(l, base)}">${lessonLabel(l)}</a>`);
  return links.length ? `<p class="assumes">Builds on ${links.join(', ')}</p>` : '';
}

export const levelById = id => LEVELS.find(l => l.id === id);

// ?level= (a lesson id) beats #hash; anything that is not a built level is the first built one.
export function levelFromUrl(search = '', hash = '', built) {
  const q = new URLSearchParams(search).get('level'), h = hash.replace(/^#/, '');
  return built.find(id => id === q) ?? built.find(id => id === h) ?? built[0];
}

// The level nav: only levels that are built, numbered in order, with the current one marked (an unbuilt current falls back to the first built).
export function navModel(built, current, titleOf) {
  const now = built.includes(current) ? current : built[0];
  return built.map((id, i) => ({ id, n: i + 1, href: `?level=${id}`, title: titleOf(id), current: id === now }));
}
