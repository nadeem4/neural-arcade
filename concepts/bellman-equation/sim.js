// Lesson 10: tile 21 scored the long way, the short way and on the slippery floor, and the four step cards. Pure, no DOM.
import { run, f2, tile, NAMES, GAMMA } from '../../games/maze/lesson-room.js';
import { mathHtml } from '../../assets/tracks/math.js';
import { res, table, key } from '../../games/maze/step-cards.js';
import { landings, scorePolicy, floorOr } from '../../games/maze/planning.js';
import { ROOM as BASE, PATHS, batch } from '../mdp/sim.js';

export const START = 20, NEXT = 21;
export const ROOM = { ...BASE, start: START };

export const SAFE = floorOr(BASE, PATHS.safe.arrow);
export const DRY = run(ROOM, PATHS.safe.arrow);
export const DRY_NEXT = run({ ...BASE, start: NEXT }, PATHS.safe.arrow).ret;
export const VAL = scorePolicy(BASE, SAFE);
export const LANDS = landings(BASE, START, SAFE[START]);
export const AVG = LANDS.reduce((t, o) => t + o.p * VAL[o.s2], 0);

let walks;
export const thousandWalks = () => (walks ??= batch('safe', true, ROOM));

const eq = (here, nextLabel, next) => `<div class="ms-eq" role="group" aria-label="The Bellman equation"><div><small>Value of this tile</small><b>${here}</b></div><i>=</i><div><small>Reward for one step</small><b>\u22120.1</b></div><i>+</i><div><small>Discount</small><b>${GAMMA}</b></div><i>\u00d7</i><div><small>${nextLabel}</small><b>${next}</b></div></div>`;

const STEP_SAYS = ['Step 1 costs 0.1.', 'Step 2 is one step later, so it counts 0.9 times.', 'Step 3 is two steps later, so it counts 0.81 times.', 'Step 4 reaches the treasure three steps later, so it counts 0.729 times.'];
const LONG = DRY.steps.map((c, i) => [STEP_SAYS[i], i ? `${+(GAMMA ** i).toFixed(3)} x ${c.r.toFixed(1)} = ${(GAMMA ** i * c.r).toFixed(2)}` : c.r.toFixed(1)]);
const LONG_P = '<p>The explorer walks to the treasure. Every reward is added up, and a later reward counts less.</p>';
export const longWay = n => LONG_P + table(...LONG.slice(0, n));
const LONG_SUM = DRY.steps.map((c, i) => (i ? (GAMMA ** i * c.r).toFixed(2) : c.r.toFixed(1))).join(' + ').replace(/\+ -/g, '- ') + ` = ${f2(DRY.ret)}`;

const FOLD = [`These three rows are the walk from tile 22, counted 0.9 times. Tile 22 is worth ${f2(DRY_NEXT)}.`, `0.9 x ${f2(DRY_NEXT)} = ${(GAMMA * DRY_NEXT).toFixed(2)}`];
const LAND_ROWS = LANDS.map((o, i) => [`It ${i ? 'slips' : 'goes'} ${NAMES[o.m].toLowerCase()} ${i ? '1 time' : '8 times'} in 10 and lands on ${tile(o.s2)}.`, VAL[o.s2].toFixed(2)]);
const AVG_SUM = LANDS.map(o => `${o.p} x ${VAL[o.s2].toFixed(2)}`).join(' + ') + ' = ' + AVG.toFixed(2);

export const BLANK = eq('?', 'Value of the next tile', '?');

export const CARDS = [
  { title: 'Score tile 21 the long way', body: () => LONG_P + key(LONG_SUM) + res(`The long way took 4 steps and 4 numbers. Tile 21 is worth ${f2(DRY.ret)}.`), sums: () => table(...LONG) },
  { title: 'Score tile 21 the short way', body: () => '<p>Steps 2 to 4 of the long way are the whole walk from tile 22. Tile 22 already stores what that walk earns, so take one step and use the stored number.</p>'
    + eq(f2(DRY.ret), 'Value of the next tile', f2(DRY_NEXT))
    + res('The short way took 1 step and 1 stored number, and it gives the same answer. This is the Bellman equation.'),
  sums: () => table(...LONG.slice(1).map(r => [...r, 'ms-fold']), FOLD) },
  { title: 'Make the floor slippery', body: () => '<p>On a slippery floor the next tile is not certain. The move from tile 21 can land on three tiles.</p>' + eq(f2(VAL[START]), 'Average value of the next tile', f2(AVG))
    + res(`It is the same equation, with an average in the last place. Tile 21 is worth ${f2(VAL[START])} now.`),
  sums: () => table(...LAND_ROWS) + `<p>The average value of the next tile is:<br>${mathHtml(AVG_SUM)}</p>` },
  { title: 'Check with 1,000 walks', body: () => {
    const a = f2(VAL[START]), b = f2(thousandWalks().avg);
    return `<p>The explorer made 1,000 walks from tile 21 on the slippery floor. Their average return is ${b}.</p>`
      + res(`The equation gave ${a} without a single walk. ${a === b ? '' : 'The walks only come near it, because every walk slips differently. '}1,000 walks are a sample, so another 1,000 would land a little differently.`);
  } },
];
