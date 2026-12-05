// Lesson 9: the wet hall, its four rules, the seeded tries of Right from tile 26, and the rows the scenes print. Pure, no DOM.
import { mulberry32 } from '../../engine/rng.js';
import { stepEnv, ACTIONS, REWARD } from '../../games/maze/sim.js';
import { makeRoom, run, f1, f2, tile, SIDE, SLIP } from '../../games/maze/lesson-room.js';
import { landings } from '../../games/maze/planning.js';
import { words } from '../state/sim.js';
import { ROOMS } from '../../worlds/temple/rooms.js';

export const ROOM = makeRoom(ROOMS.hall.rows);

const lastColumn = s => (s % 6 === 5 ? (s < 24 ? 1 : 0) : null);
export const PATHS = {
  short: { name: 'short path', arrow: s => lastColumn(s) ?? (s >= 30 ? 0 : 3) },
  safe: { name: 'safe path', arrow: s => lastColumn(s) ?? (s >= 24 ? 0 : 3) },
};
export const PATH_IDS = Object.keys(PATHS);
export const HALL_RUNS = 1000;

export function batch(path, slip, room = ROOM) {
  const rng = mulberry32(7);
  const runs = Array.from({ length: HALL_RUNS }, () => run(room, PATHS[path].arrow, { slip, rng, cap: 60 }));
  return { runs, falls: runs.filter(r => r.outcome === 'pit').length, avg: runs.reduce((t, r) => t + r.ret, 0) / runs.length };
}

export const ALT = `A wide hall of ${ROOM.nStates} tiles. The explorer enters at the lower left, the big chest is at the right end of the same row, and a row of four pits lies along the floor below the straight path.`;
export const cap = t => t[0].toUpperCase() + t.slice(1);
export const dry = id => run(ROOM, PATHS[id].arrow);
export const arrowsFor = steps => steps.reduce((a, c) => { a[c.s] = c.a; return a; }, []);

const WET = Math.round(SLIP * 10);
export const SIDEWAYS = WET / 2;
export const STRAIGHT = 10 - WET;
export const X = ROOM.start + 1;
const RIGHT = 3, UP = 0, DOWN = 1;
export const TRIES = 100, SHOWN = 5;
export const RULES = [
  ['States', `${ROOM.nStates} tiles. Each tile is one state.`],
  ['Actions', `${ACTIONS.length} moves: ${words(ACTIONS.map(a => a.name))}.`],
  ['Rewards', `${REWARD.big} gold for the big chest, ${-REWARD.pit} gold lost in a pit, and ${f1(-REWARD.step)} gold of oil for every step.`],
  ['Odds', `${STRAIGHT} times in 10 a move goes where it was sent. ${SIDEWAYS} time in 10 it slides to each side.`],
];

// The first seed, counting up from 1, whose first SHOWN tries of Right on X include a slide into the pit below and whose counts sit within 3 of the rule (80, 10 and 10 in 100).
const TRY_SEED = 3;
export const LANDS = landings(ROOM, X, RIGHT);
const draw = rng => { const a = rng() < SLIP ? SIDE[RIGHT][rng() < 0.5 ? 0 : 1] : RIGHT; return { s: X, a, want: RIGHT, ...stepEnv(ROOM, X, a) }; };
const seeded = mulberry32(TRY_SEED);
export const TRY = Array.from({ length: TRIES }, () => draw(seeded));

export const count = (list, o) => list.filter(c => c.s2 === o.s2).length;
const landName = o => (o.outcome === 'pit' ? 'the pit below' : tile(o.s2));
const odds = o => `${Math.round(o.p * 10)} in 10`;
export const tryRows = list => LANDS.map(o => [cap(landName(o)), `${count(list, o)} of ${list.length}`, odds(o)]);
export const oddsLabels = () => { const l = []; for (const o of LANDS) l[o.s2] = odds(o); return l; };
export const arrowAtX = () => { const a = []; a[X] = RIGHT; return a; };

export const ROUTES = {
  row: { name: 'along the row', pol: () => RIGHT, cap: 1 },
  above: { name: 'from above', pol: s => (s === ROOM.start ? UP : s === X - 6 ? DOWN : RIGHT), cap: 3 },
};
export const ROUTE_IDS = Object.keys(ROUTES);
export const routeSteps = id => run(ROOM, ROUTES[id].pol, { cap: ROUTES[id].cap }).steps;
export const routeRows = () => ROUTE_IDS.map(id => [cap(ROUTES[id].name), ...LANDS.map(odds)]);

export const pathRows = ran => PATH_IDS.filter(id => ran[id]).map(id => [cap(PATHS[id].name), ran[id].steps.length, f2(ran[id].ret)]);
export const manyRows = many => PATH_IDS.filter(id => many[id]).map(id => [cap(PATHS[id].name), `${many[id].falls} of ${HALL_RUNS.toLocaleString('en')}`, f2(many[id].avg)]);

