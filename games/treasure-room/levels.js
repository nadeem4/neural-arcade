import { TRACKS } from '../../assets/tracks/index.js';
import { lessonById, lessonLabel, lessonHref } from '../../assets/tracks/model.js';

// Treasure Room levels, keyed by the id of their lesson; `assumes` lists the lesson ids a level builds on. No lesson plays here now.
export const LEVELS = [];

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
