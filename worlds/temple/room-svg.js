// A still, flat picture of a grid room with the odds arrows of every floor tile (`odds[tile]` is four odds or null).
import { ACTIONS } from '../../games/maze/sim.js';
import { makeRoom } from '../../games/maze/lesson-room.js';
import { oddsArrow, place, arrowFill } from './arrow-shape.js';

const T = 100;
const chest = { T: [60, 44], N: [38, 28] };

export function roomSvg(rows, odds, label) {
  const room = makeRoom(rows);
  const tiles = room.cells.map((c, s) => {
    const x = s % room.nCols * T, y = Math.floor(s / room.nCols) * T, [cx, cy] = [x + T / 2, y + T / 2];
    let out = `<rect x="${x + 3}" y="${y + 3}" width="${T - 6}" height="${T - 6}" rx="6" class="${c === 'P' ? 'st-pitf' : 'st-floorf'}"/>`;
    if (chest[c]) { const [w, h] = chest[c]; out += `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="5" class="st-chestf"/>`; }
    return out + (odds[s] ?? []).map((p, a) => `<polygon points="${place(oddsArrow(p), [ACTIONS[a].dr, ACTIONS[a].dc]).map(([dR, dC]) => `${(cx + dC * T).toFixed(1)},${(cy + dR * T).toFixed(1)}`).join(' ')}" fill="${arrowFill(p)}"/>`).join('');
  });
  return `<svg viewBox="0 0 ${room.nCols * T} ${room.nRows * T}" role="img" aria-label="${label}">${tiles.join('')}</svg>`;
}
