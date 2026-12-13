// Lesson 6: the walks to the two chests of the tiled chamber, how a discount shrinks their gold, and the lines the scenes print. Pure, no DOM.
import { mulberry32 } from '../../engine/rng.js';
import { mathHtml } from '../../assets/tracks/math.js';
import { run, f1, f2, GAMMA } from '../../games/maze/lesson-room.js';
import { CHAMBER, SMALL, BIG, toward } from '../state/sim.js';

const walk = chest => { const pol = toward(chest); return run(CHAMBER, s => pol[s], { g: 1 }).steps; };
export const WALKS = { small: walk(SMALL), big: walk(BIG) };
export const CHEST_TILE = { small: SMALL, big: BIG };
export const RATES = [1, GAMMA, 0.7, 0.5];
export const LOW = RATES.at(-1);
export const QUESTION = `Would you take a small chest ${WALKS.small.length} steps away, or a big one ${WALKS.big.length} steps away?`;

export const total = (id, g = 1) => WALKS[id].reduce((t, c, k) => t + c.r * g ** k, 0);
export const bigger = (g = 1) => (total('big', g) > total('small', g) ? 'big' : 'small');
export const other = id => (id === 'small' ? 'big' : 'small');
export const label = id => `${id[0].toUpperCase()}${id.slice(1)} chest`;

const num = v => String(+v.toFixed(2));

// The gold of each step, added up, typeset: "-0.1 + 2.9 = 2.8".
export const sumHtml = terms => {
  const body = terms.map((t, i) => (i ? `${t < 0 ? '-' : '+'} ${num(Math.abs(t))}` : num(t))).join(' ');
  return mathHtml(`${body} = ${num(terms.reduce((a, b) => a + b, 0))}`);
};

export const firstTale = id => `The explorer took ${WALKS[id].length} steps to the ${id} chest. The gold it collected, added up: ${sumHtml(WALKS[id].map(c => c.r))}.`;
export const secondTale = first => `You chose the ${first} chest first. The ${bigger()} chest is worth more: ${f1(total('big'))} gold against ${f1(total('small'))}.`;
export const returnsRows = g => ({ rows: ['small', 'big'].map(id => [label(id), WALKS[id].length, f2(total(id, g))]), win: ['small', 'big'].indexOf(bigger(g)) });

export function discRows(g) {
  const rows = Array.from({ length: Math.max(WALKS.small.length, WALKS.big.length) }, (_, k) => {
    const cell = id => (WALKS[id][k] ? f2(WALKS[id][k].r * g ** k) : '');
    return [`Step ${k + 1}`, f2(g ** k), cell('small'), cell('big')];
  });
  rows.push(['Return', '', f2(total('small', g)), f2(total('big', g))]);
  return { rows, win: rows.length - 1 };
}

export function lowTale() {
  const w = bigger(LOW), last = WALKS.big.at(-1), k = WALKS.big.length - 1;
  return `With the discount at ${LOW}, the ${w} chest wins: ${f2(total(w, LOW))} gold against ${f2(total(other(w), LOW))}. The big chest's ${f1(last.r)} gold arrives on step ${WALKS.big.length}, so it counts for ${f2(LOW ** k)} of its worth, about one part in ${Math.round(1 / LOW ** k)}.`;
}

export const rateRows = tried => RATES.map(g => {
  const on = tried.includes(g);
  return [`Discount ${g}`, on ? f2(total('small', g)) : 'not tried', on ? f2(total('big', g)) : 'not tried', on ? label(bigger(g)) : ''];
});

export const flipTale = () => `The winner changes with the discount: ${RATES.map(g => `at ${g} the ${bigger(g)} chest`).join(', ')}. The return of a walk is not a fact about the room alone. It also depends on how much the explorer cares about later gold.`;
export const flipMeans = `From here on the temple uses ${GAMMA}. Next the explorer stops choosing walk by walk and carves a set of arrows for the whole chamber.`;

export const OUT = 1 - GAMMA;
const DARK_SEED = 1;
const SENT = 1000;
const DARK = (() => {
  const rng = mulberry32(DARK_SEED);
  return Object.fromEntries(['small', 'big'].map(id => {
    let reached = 0, gold = 0;
    for (let i = 0; i < SENT; i++) {
      const rs = WALKS[id].map(c => c.r);
      for (let k = 0; k < rs.length; k++) {
        gold += rs[k];
        if (k === rs.length - 1) reached++;
        else if (rng() < OUT) break;
      }
    }
    return [id, { reached, mean: gold / SENT }];
  }));
})();

export const dark = id => DARK[id];
const of1000 = n => `${n} of 1,000`;

export const darkRows = () => ({
  rows: [
    ['Steps away', ...['small', 'big'].map(id => WALKS[id].length)],
    ['Return if the lantern never goes out', ...['small', 'big'].map(id => f2(total(id)))],
    ['Explorers that reached the chest', ...['small', 'big'].map(id => of1000(dark(id).reached))],
    ['Gold each explorer collected, on average', ...['small', 'big'].map(id => f2(dark(id).mean))],
    [`Return with each later step counted ${GAMMA} times as much`, ...['small', 'big'].map(id => f2(total(id, GAMMA)))],
  ],
  win: 4,
});

export const darkTale = () => `Only ${of1000(dark('big').reached)} explorers reached the big chest, so its walk paid ${f2(dark('big').mean)} gold on average, not ${f2(total('big'))}. The small chest is close, so ${dark('small').reached} reached it and its walk paid ${f2(dark('small').mean)}.`;
export const darkMeans = `Gold that is far away is less sure, so it is worth less today. Counting each step later ${GAMMA} times as much gives the same answer without sending anyone. That multiplier is the discount.`;
