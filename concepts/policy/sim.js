// Lesson 7: three ready policies on the 4 by 4 room, turning an arrow, and the lines the explorer says. Pure, no DOM.
import { makeRoom, run, NAMES, tile, f2, scoreTable } from '../../games/maze/lesson-room.js';

export const ROOM = makeRoom(['...T', '....', '....', 'S..P']);

const fill = f => ROOM.cells.map((c, s) => (c === '.' ? f(s) : null));
const SHORT = fill(s => (s < 4 ? 3 : 0));
const LONG = Object.assign(SHORT.slice(), { 4: 3, 5: 3, 6: 1, 10: 3, 11: 0, 7: 0 });

export const READY = { right: ['Always Right', fill(() => 3)], long: ['The long way', LONG], short: ['The short way', SHORT] };

export const runPolicy = policy => run(ROOM, s => policy[s]);

// Up, Right, Down, Left, and round again.
export const turn = a => [3, 2, 0, 1][a];

export const pickLine = name => `This policy is ${name}. Press Run this policy to send the explorer along the arrows.`;
export const turnLine = (s, a) => `You turned the arrow on ${tile(s)} to ${NAMES[a]}. Press Run this policy.`;

// `left` counts the three ready policies not run yet.
export function sayRun(name, r, left) {
  const n = r.steps.length;
  const said = r.outcome === 'big' ? `${name} reaches the treasure in ${n} steps, and the return is ${f2(r.ret)}.${n > 6 ? ' Fewer steps would earn more.' : ' No policy in this room earns more.'}`
    : r.outcome === 'pit' ? `${name} ends in the pit, and the return is ${f2(r.ret)}. A policy can be complete and still be bad.`
    : `${name} never arrives, because the arrows send the explorer back to a tile it has already stood on.`;
  return said + (left ? ' Now choose another policy and run it.' : ' Now tap a tile to turn its arrow, and run your own policy.');
}

const ROWS = [...Object.values(READY).map(([name]) => name), 'Your own policy'];
const how = r => (r.outcome === 'big' ? `It reached the treasure in ${r.steps.length} steps.` : r.outcome === 'pit' ? `It fell into the pit after ${r.steps.length} steps.` : 'It did not arrive.');

// `seen` holds the finished run of each policy name.
export function policyTable(seen) {
  const rets = Object.values(seen).map(r => r.ret), best = Math.max(...rets);
  return scoreTable(['Policy', 'What happened', 'Return'], ROWS.map(name => {
    const r = seen[name];
    return r ? [name, how(r), f2(r.ret) + (rets.length > 1 && r.ret === best ? ' (largest)' : '')] : [name, 'Not run yet', ''];
  }));
}
