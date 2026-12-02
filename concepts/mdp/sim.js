// Lesson 9: two paths along a row of pits, run 1,000 times with and without slip, and the lines it says. Pure, no DOM.
import { mulberry32 } from '../../engine/rng.js';
import { makeRoom, run, f2, scoreTable } from '../../games/maze/lesson-room.js';

export const ROOM = makeRoom(['......', '......', '......', '......', 'S....T', '.PPPP.']);

const lastColumn = s => (s % 6 === 5 ? (s < 24 ? 1 : 0) : null);
export const PATHS = {
  short: { name: 'short path', arrow: s => lastColumn(s) ?? (s >= 30 ? 0 : 3) },
  safe: { name: 'safe path', arrow: s => lastColumn(s) ?? (s >= 24 ? 0 : 3) },
};

// Both paths have run on the dry floor and on the slippery floor.
export const allRun = seen => [false, true].every(slip => Object.keys(PATHS).every(path => seen[slip + path]));

export function batch(path, slip, room = ROOM) {
  const rng = mulberry32(7);
  const runs = Array.from({ length: 1000 }, () => run(room, PATHS[path].arrow, { slip, rng, cap: 60 }));
  return { runs, falls: runs.filter(r => r.outcome === 'pit').length, avg: runs.reduce((t, r) => t + r.ret, 0) / runs.length };
}

const word = slip => `slip ${slip ? 'on' : 'off'}`;

// `seen` holds each finished batch, keyed by slip then path (such as 'truesafe').
export function mdpTable(seen) {
  const cell = (slip, path) => {
    const v = seen[slip + path], other = seen[slip + (path === 'short' ? 'safe' : 'short')];
    return v ? `${v.falls} falls, average return ${f2(v.avg)}${other && v.avg > other.avg ? ' (larger)' : ''}` : 'Not run yet';
  };
  return scoreTable(['In 1,000 walks', 'Short path', 'Safe path'], [false, true].map(slip => [`Slip ${slip ? 'on' : 'off'}`, cell(slip, 'short'), cell(slip, 'safe')]));
}

// `short` and `safe` are the averages of the two paths at this slip setting, undefined until that path has run.
export function sayBatch(slip, name, { falls, avg }, short, safe) {
  if (short == null || safe == null) return `The ${name} fell ${falls} times in 1,000 walks, and the average return is ${f2(avg)}. Now run the other path.`;
  return `With ${word(slip)}, the ${short > safe ? 'short' : 'safe'} path earns more on average: ${f2(Math.max(short, safe))} against ${f2(Math.min(short, safe))}.`
    + (slip ? ' The arrows did not change. The odds did, so the better policy changed.' : ' Now turn slip on and run both again.');
}
