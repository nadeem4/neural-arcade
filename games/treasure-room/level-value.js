// Value helpers: heat per tile, the uphill walk and how many sweeps it takes to settle.
import { ACTIONS, stateId } from '../../assets/grid.js';
import { ROOM, sweepOnce, isFloor } from './sim.js';

const SETTLED = 0.01;

// 0..1 per tile, over the floor tiles only: the lowest value is 0, the highest 1. Flat values give all 0.
export function heatOf(values, room = ROOM) {
  const floor = values.map((_, i) => i).filter(i => isFloor(room, i % room.w, Math.floor(i / room.w)));
  const lo = Math.min(...floor.map(i => values[i])), hi = Math.max(...floor.map(i => values[i]));
  return values.map((v, i) => (hi > lo && floor.includes(i) ? (v - lo) / (hi - lo) : 0));
}

// Follow the neighbour worth most, as long as it beats where you stand. The treasure always beats a tile, the pit is never entered.
// 'still' when no neighbour is better (no value around yet), 'treasure' on arrival.
export function uphillWalk(room, values, from) {
  const path = [{ x: from.x, y: from.y }];
  let at = from;
  for (let i = 0; i < room.w * room.h; i++) {
    let best = null, bestV = values[stateId(room, at)];
    for (const { dx, dy } of ACTIONS) {
      const x = at.x + dx, y = at.y + dy, c = room.cells[y]?.[x];
      if (c === undefined || c === '#' || c === 'X') continue;
      const v = c === 'T' ? Infinity : values[stateId(room, { x, y })];
      if (v > bestV) { best = { x, y }; bestV = v; }
    }
    if (!best) return { path, outcome: 'still' };
    path.push(best);
    at = best;
    if (room.cells[at.y][at.x] === 'T') return { path, outcome: 'treasure' };
  }
  return { path, outcome: 'still' };
}

// How many sweeps until no tile changes by as much as 0.01.
export function sweepsToSettle(room, gamma) {
  let v = new Array(room.w * room.h).fill(0);
  for (let n = 1; n <= 1000; n++) {
    const next = sweepOnce(room, v, { gamma });
    if (next.every((x, i) => Math.abs(x - v[i]) < SETTLED)) return n;
    v = next;
  }
  return 1000;
}

// A button that cannot act yet is disabled and says why. Busy (a sweep or walk is running) disables without a reason.
export const walkUpState = ({ sweeps, busy }) => (busy ? { disabled: true, why: '' }
  : sweeps === 0 ? { disabled: true, why: 'Sweep first, so there is value to climb.' } : { disabled: false, why: '' });
export const resetState = ({ sweeps, busy = false }) => (busy ? { disabled: true, why: '' }
  : sweeps === 0 ? { disabled: true, why: 'Nothing to reset yet.' } : { disabled: false, why: '' });
