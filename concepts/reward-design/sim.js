// Lesson 25: an explorer paid by gold you place in the mosaic room finds the walk that earns the most. The learner, the three scenes' runs and the lines they print. No DOM.
import { sheetTable } from '../../assets/stage/stage.js';
import { createQTable, chooseAction, bestAction, update } from '../../engine/qlearn.js';
import { mulberry32 } from '../../engine/rng.js';
import { f1 } from '../../games/maze/lesson-room.js';
import { ROOMS } from '../../worlds/temple/rooms.js';

export const ALT = 'The mosaic room: a stone path around a row of pillars, and a painted floor straight across to the chest.';

const { rows } = ROOMS.mosaic;
const W = rows[0].length, H = rows.length;
const MOVES = [[0, -1], [0, 1], [-1, 0], [1, 0]];
const START = { x: rows[H - 1].indexOf('S'), y: H - 1 };
export const CAP = 40;
const GAMMA = 0.99;
const idOf = s => s.y * W + s.x;
const tile = (x, y) => rows[y]?.[x];

// The lesson seed: the walk on it leaves the painted floor at one fine and loops at one pay, as the scenes say.
export const SEED = 2, CHEST = 20, COST = 1, FINE3 = 2;
const ladder = (max, step) => Array.from({ length: max / step + 1 }, (_, i) => i * step);
export const FINE_MAX = 3, FINE_STEP = 0.5;
// shortcut: the pay slider steps by 1, because at 1.5 the capped loop pays less than a delivery; keep whole steps, or re-check scene 3.
export const PAY_MAX = 2, PAY_STEP = 1;
export const FINES = ladder(FINE_MAX, FINE_STEP), PAYS = ladder(PAY_MAX, PAY_STEP);
export const EPISODES = 400;
export const PAINTED = rows.join('').split('g').length - 1;

export function stepToy(state, action, pay) {
  const [dx, dy] = MOVES[action];
  const t = tile(state.x + dx, state.y + dy);
  const moved = t !== undefined && t !== '#';
  const s2 = moved ? { x: state.x + dx, y: state.y + dy } : { x: state.x, y: state.y };
  const painted = moved && t === 'g';
  const done = moved && t === 'T';
  const r = -COST - (painted ? pay.fine : 0) + (moved ? pay.perTile : 0) + (done ? pay.chest : 0);
  return { s2, r, done, painted, moved };
}

// Fewest steps from the start to the chest, with or without the painted floor (breadth-first).
export function shortestSteps(allowPainted) {
  const seen = new Set([idOf(START)]);
  let frontier = [START];
  for (let n = 1; frontier.length; n++) {
    const next = [];
    for (const s of frontier) for (const [dx, dy] of MOVES) {
      const x = s.x + dx, y = s.y + dy, t = tile(x, y);
      if (t === undefined || t === '#' || (t === 'g' && !allowPainted) || seen.has(y * W + x)) continue;
      if (t === 'T') return n;
      seen.add(y * W + x);
      next.push({ x, y });
    }
    frontier = next;
  }
  return Infinity;
}
export const AROUND = shortestSteps(false), ACROSS = shortestSteps(true);

// A fresh explorer learns this pay from nothing, then walks its best moves (stopping at the chest or the step cap).
export function trainToy(pay, { seed }) {
  const rng = mulberry32(seed);
  const q = createQTable(W * H, 4);
  for (let ep = 0; ep < EPISODES; ep++) {
    const eps = Math.max(0.05, 0.5 * (1 - ep / EPISODES));
    let s = START;
    for (let n = 0; n < CAP; n++) {
      const a = chooseAction(q, idOf(s), eps, rng);
      const { s2, r, done } = stepToy(s, a, pay);
      update(q, idOf(s), a, r, idOf(s2), done, { alpha: 0.5, gamma: GAMMA });
      s = s2;
      if (done) break;
    }
  }
  const moves = [];
  let s = START, arrived = false, painted = 0, tiles = 0, reward = 0;
  for (let n = 0; n < CAP && !arrived; n++) {
    const a = bestAction(q, idOf(s), rng);
    const res = stepToy(s, a, pay);
    reward += res.r;
    if (res.moved) tiles++;
    if (res.painted) painted++;
    arrived = res.done;
    moves.push({ a, s: idOf(s), s2: idOf(res.s2), outcome: res.done ? 'big' : null });
    s = res.s2;
  }
  return { moves, route: [idOf(START), ...moves.map(m => m.s2)], arrived, steps: moves.length, painted, tiles, reward };
}

export const START_AT = idOf(START);
export const labelsAt = fine => Array.from(rows.join(''), c => (c === 'g' && fine ? f1(-fine) : null));

const runs = new Map();
export const run = (fine, perTile) => {
  const key = `${fine}|${perTile}`;
  if (!runs.has(key)) runs.set(key, trainToy({ chest: CHEST, fine, perTile }, { seed: SEED }));
  return runs.get(key);
};
export const lowestFine = () => FINES.find(f => run(f, 0).painted === 0);
export const loopPay = () => PAYS.find(p => !run(FINE3, p).arrived);
const delivery = perTile => CHEST - AROUND * (COST - perTile);

export const waitLive = () => `The explorer waits at the start. The stone path around the pillars is ${AROUND} steps. The painted floor is ${ACROSS} steps straight across.`;
export const oneTale = r => `The explorer walked straight across the painted floor: ${r.steps} steps, ${r.painted} of them on painted tiles. It earned ${f1(r.reward)} gold. The stone path would have earned ${f1(delivery(0))}.`;

export const fineLive = (fine, r) => (fine
  ? `A fine of ${f1(fine)} costs ${f1(r.painted * fine)} gold over ${r.painted} painted tiles. The painted floor saves ${f1(AROUND - ACROSS)} gold in steps, so the explorer pays the fine and still walks across.`
  : 'With no fine the explorer walks across the painted floor.');
export const fineTale = (fine, r) => `A fine of ${f1(fine)} would cost ${f1(PAINTED * fine)} gold over the ${PAINTED} painted tiles, and the painted floor saves only ${f1(AROUND - ACROSS)} gold in steps. So the stone path earns more, and the explorer takes it. On this slider the lowest fine that sends it round is ${f1(lowestFine())} gold, and this walk earned ${f1(r.reward)} gold.`;

export const payLive = (perTile, r) => (perTile
  ? `At ${f1(perTile)} gold a tile the explorer still opens the chest, and earns ${f1(r.reward)} gold.`
  : 'With no gold for walking the explorer takes the stone path and opens the chest.');
export const loopTale = (perTile, r) => `At ${f1(perTile)} gold a tile the explorer walked ${r.tiles} tiles and never opened the chest. Each tile gives ${f1(perTile)} gold and costs ${f1(COST)} gold for the step, so every extra tile is a profit of ${f1(perTile - COST)}. Opening the chest would end the walk, so the explorer does not open it. The room stopped it after ${r.steps} steps with ${f1(r.reward)} gold. Opening the chest by the stone path would have earned ${f1(delivery(perTile))}. You added this reward to help, and it opened a new loophole.`;

export const slipHtml = (pay, r) => sheetTable(['What the walk earned', 'Gold'], [
  ['Chest opened', r.arrived ? `+${f1(pay.chest)}` : '0'],
  [`Steps: ${r.steps} at ${COST} each`, f1(-r.steps * COST)],
  ...(pay.fine ? [[`Fine: ${r.painted} painted tiles at ${f1(pay.fine)} each`, f1(-r.painted * pay.fine)]] : []),
  ...(pay.perTile ? [[`Gold for walking: ${r.tiles} tiles at ${f1(pay.perTile)} each`, `+${f1(r.tiles * pay.perTile)}`]] : []),
  ['Total', f1(r.reward)],
]);
