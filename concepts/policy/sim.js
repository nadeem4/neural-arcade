// Lesson 7: three ready policies on the 4 by 4 room, turning an arrow, and the lines the explorer says. Pure, no DOM.
import { makeRoom, run, NAMES, tile } from '../../games/maze/lesson-room.js';
import { f2 } from '../return/sim.js';

export const ROOM = makeRoom(['...T', '....', '....', 'S..P']);

const fill = f => ROOM.cells.map((c, s) => (c === '.' ? f(s) : null));
const SHORT = fill(s => (s < 4 ? 3 : 0));
const LONG = Object.assign(SHORT.slice(), { 4: 3, 5: 3, 6: 1, 10: 3, 11: 0, 7: 0 });

export const READY = { right: ['Always Right', fill(() => 3)], long: ['The long way', LONG], short: ['The short way', SHORT] };

export const runPolicy = policy => run(ROOM, s => policy[s]);

// Up, Right, Down, Left, and round again.
export const turn = a => [3, 2, 0, 1][a];

export const pickLine = name => `This policy is ${name}. Press Run to send the explorer along the arrows.`;
export const turnLine = (s, a) => `You turned the arrow on ${tile(s)} to ${NAMES[a]}. Press Run.`;

const ENDED = { big: 'reached the treasure', pit: 'fell into the pit' };

export const resultLine = (name, r) => `${name} ${ENDED[r.outcome] ?? 'did not arrive'} after ${r.steps.length} steps. The return was ${f2(r.ret)}.`;

export function sayRun(name, r) {
  if (r.outcome === 'big') return `${name} reaches the treasure in ${r.steps.length} steps, and the return is ${f2(r.ret)}. Fewer steps would earn more.`;
  if (r.outcome === 'pit') return `${name} ends in the pit, and the return is ${f2(r.ret)}. A policy can be complete and still be bad.`;
  return `${name} never arrives: the arrows send the explorer back to a tile it has already stood on.`;
}
