// Lesson 10: tile 27 scored the long way, the short way and on the wet floor, and the rows the scenes print. Pure, no DOM.
import { mulberry32 } from '../../engine/rng.js';
import { run, f1, f2, tile, GAMMA } from '../../games/maze/lesson-room.js';
import { REWARD } from '../../games/maze/sim.js';
import { landings, worth, worthOf, sweeps, bestArrows, scorePolicy, floorOr } from '../../games/maze/planning.js';
import { ROOM, PATHS, cap } from '../mdp/sim.js';
import { walkSum } from '../value/sim.js';

export const X = ROOM.start + 2, NEXT = X + 1, WALKS = 1000;

export const SAFE = floorOr(ROOM, PATHS.safe.arrow);
export const VAL = scorePolicy(ROOM, SAFE);

export const ARROWS = bestArrows(ROOM, sweeps(ROOM).at(-1));
export const STAR = scorePolicy(ROOM, ARROWS);
export const MOVE = ARROWS[X];
export const LANDS = landings(ROOM, X, MOVE);

export const DRY = run(ROOM, PATHS.short.arrow, { from: X });
export const DRY_NEXT = run(ROOM, PATHS.short.arrow, { from: NEXT }).ret;

export const returnOf = steps => steps.reduce((t, c, k) => t + c.r * GAMMA ** k, 0);
export const liveSum = steps => `${walkSum({ steps })} = ${f2(returnOf(steps))}`;
export const longRows = () => [...DRY.steps.map((c, k) => [k + 1, f1(c.r), f2(GAMMA ** k), f2(c.r * GAMMA ** k)]), ['Value', '', '', f2(DRY.ret)]];

export const bellCells = () => [[cap(tile(X)), f2(DRY.ret)], '=', ['One step', f1(REWARD.step)], '+', ['Discount', String(GAMMA)], '\u00d7', [cap(tile(NEXT)), f2(DRY_NEXT)]];

const landName = o => (o.outcome === 'pit' ? 'A pit' : o.outcome ? 'The chest' : o.s2 === X ? `${cap(tile(X))} (a wall)` : cap(tile(o.s2)));
export const wetRows = () => [...LANDS.map(o => [landName(o), f1(o.p), f2(worthOf(o, STAR))]), ['Average', '', f2(worth(ROOM, STAR, X, MOVE))]];

export const bestWalk = () => run(ROOM, s => ARROWS[s], { from: X, slip: true, rng: mulberry32(3), cap: 60 });
let avg;
export const manyAvg = () => (avg ??= (() => {
  const rng = mulberry32(11);
  return Array.from({ length: WALKS }, () => run(ROOM, s => ARROWS[s], { from: X, slip: true, rng, cap: 80 }).ret).reduce((t, r) => t + r, 0) / WALKS;
})());
