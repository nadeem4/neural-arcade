// Lesson 7: three ready sets of arrows on the tiled chamber, turning an arrow, the taps the scenes refuse, and the returns table. Pure, no DOM.
import { run, f2, tile } from '../../games/maze/lesson-room.js';
import { CHAMBER, START, BIG, SMALL, toward } from '../state/sim.js';

const UP = 0, DOWN = 1, LEFT = 2, RIGHT = 3;
const ARROW_ORDER = [UP, RIGHT, DOWN, LEFT];
const floor = s => CHAMBER.cells[s] === '.';
const words = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const tilesWord = ss => `${ss.length > 1 ? 'tiles' : 'tile'} ${words(ss.map(s => s + 1))}`;

export const POLICIES = [
  { id: 'right', name: 'Always Right', pol: CHAMBER.cells.map(c => (c === '.' ? RIGHT : null)) },
  { id: 'small', name: 'To the small chest', pol: toward(SMALL) },
  { id: 'big', name: 'To the big chest', pol: toward(BIG) },
];
export const polById = id => POLICIES.find(p => p.id === id);
export const nameOf = id => (id === 'mine' ? 'Your arrows' : polById(id).name);

export const runPolicy = (pol, from = START) => run(CHAMBER, s => pol[s], { from });
export const arrowsOf = pol => pol.map((m, s) => (CHAMBER.cells[s] === '.' ? m : null));
export const turnArrow = a => ARROW_ORDER[(ARROW_ORDER.indexOf(a) + 1) % 4];
export const chestWord = o => (o === 'pit' ? 'the pit' : `the ${o} chest`);
export const endText = r => (r.outcome === 'loop' ? 'went in a circle' : `ended at ${chestWord(r.outcome)}`);

const BIG_WALK = runPolicy(polById('big').pol).steps;
const OFF = CHAMBER.cells.flatMap((c, s) => (c === '.' && s !== START && !BIG_WALK.some(w => w.s === s) ? [s] : []));
export const offWalk = () => OFF;

const Tile = t => `Tile ${t + 1}`;
export function refuseProbe(t, hits) {
  if (hits.some(h => h.from === t)) return `You already tried ${tile(t)}. Tap a different tile.`;
  if (!floor(t)) return `${Tile(t)} is not floor. Tap a floor tile that the walk never touches.`;
  if (!OFF.includes(t)) return `The walk to the big chest already crosses ${tile(t)}. Tap a tile it never touches, such as ${tilesWord(OFF.slice(0, 3))}.`;
  return null;
}
export const refuseTurn = t => (floor(t) ? null : `${Tile(t)} is not floor, so it has no arrow to turn. Tap a floor tile.`);

// `ran` maps a policy id (or 'mine') to its finished run.
export function retRows(ran) {
  const ids = [...POLICIES.map(p => p.id), 'mine'].filter(id => ran[id]);
  const best = Math.max(...ids.map(id => ran[id].ret));
  return { rows: ids.map(id => [nameOf(id), endText(ran[id]), f2(ran[id].ret)]), win: ids.findIndex(id => ran[id].ret === best) };
}
