// Lesson 19: the four recorded networks, the corner the two clues of lesson 18 cannot read, and the lines the scenes print. Pure, no DOM.
import runs from '../../games/maze/cavern-runs.js';
import { CAVERN, CFLOOR, greedyWalk, NET } from '../../games/maze/cavern.js';
import { f1 } from '../../games/maze/lesson-room.js';
import { D } from '../function-approximation/sim.js';

export const RUN = runs.dqn;
export const TRAP = D.lost.at(-1);
export const STUCK = greedyWalk(s => D.act[s], TRAP).slice(0, 6);

export const arrowsOf = r => CAVERN.cells.map((c, s) => (c === '.' ? r.act[s] : null));
export const runRow = (name, r) => [name, `${f1(r.mean)} of ${CFLOOR.length}`, `${r.worst} of ${CFLOOR.length}`];

export const curveSvg = (runs, names) => {
  const W = 300, H = 96, n = runs[0].curve.length, x = i => 4 + i * (W - 8) / (n - 1), y = v => H - 6 - (v / CFLOOR.length) * (H - 12);
  const label = names.map((nm, k) => `${nm}: tiles that reach the chest at each of ${n} checks, ending at ${runs[k].curve.at(-1)} of ${CFLOOR.length}.`).join(' ');
  const lines = runs.map((r, k) => {
    const last = k === runs.length - 1;
    return `<polyline points="${r.curve.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="${last ? 2 : 1.2}" stroke-opacity="${last ? 1 : .4}"${last ? '' : ' stroke-dasharray="3 3"'}/>`;
  }).join('');
  return `<svg class="st-curve" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><path d="M4 ${y(CFLOOR.length)}H${W - 4}M4 ${y(0)}H${W - 4}" stroke="currentColor" stroke-opacity=".25" fill="none"/>${lines}</svg><p class="st-line">${names.length > 1 ? `Dashed: ${names[0].toLowerCase()}. Solid: ${names.at(-1).toLowerCase()}. ` : ''}Top line: all ${CFLOOR.length} tiles reach the chest. One check every ${NET.every} walks.</p>`;
};
