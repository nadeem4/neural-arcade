import { ROOMS } from '../rooms.js';

export const MAP_W = 20;
export const MAP_D = 31;

export const CELL = 2, STEP = 0.75;
export const BASE_YAW = 0.678, MAP_TILT = 0.898;
export const wx = x => (x - (MAP_W - 1) / 2) * CELL;
export const wz = z => (z - (MAP_D - 1) / 2) * CELL;

export const MAX_TURN = 0.7;
export const clampTurn = t => Math.max(-MAX_TURN, Math.min(MAX_TURN, t));

// Camera distance at which a floor of width w and depth d, seen at yaw and tilt, fills `fill` of the free rectangle's limiting side; tx and ty are the half tangents of that rectangle.
export function lessonDist(w, d, yaw, tilt, tx, ty, fill) {
  const dir = [Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)];
  const right = [Math.cos(yaw), -Math.sin(yaw)], up = [-Math.sin(yaw) * Math.sin(tilt), Math.cos(tilt), -Math.cos(yaw) * Math.sin(tilt)];
  let dist = 0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * w / 2, z = sz * d / 2, ahead = x * dir[0] + z * dir[2];
    const across = Math.abs(x * right[0] + z * right[1]) / (fill * tx), high = Math.abs(x * up[0] + z * up[2]) / (fill * ty);
    dist = Math.max(dist, Math.max(across, high) + ahead);
  }
  return dist;
}

const CHEST_ROOM_ROWS = ['C.C.C', '.....', '.....'];
const STAIRS_ROWS = ['.....', '.....', '.....'];

// On the map S and the corridor's door T draw as plain floor.
const rowsOf = room => ROOMS[room].rows?.map(r => (room === 'corridor' ? r.replace(/T/g, '.') : r).replace(/S/g, '.'))
  ?? (room === 'chest-room' ? CHEST_ROOM_ROWS : STAIRS_ROWS);

// x, z: the room's top-left tile on the map. stand: the tile the explorer stops on. Names and lessons come from stops.js and the track config.
const STOP_DATA = [
  { room: 'corridor', x: 0, z: 0, stand: [1, 1], beat: 'The explorer steps into the dark with no map. Every fall and every step forward is a lesson.' },
  { room: 'chest-room', x: 12, z: 0, stand: [14, 1], beat: 'Three chests and a handful of keys. Find out which chest pays best before the keys run out.' },
  { room: 'chamber', x: 13, z: 5, stand: [14, 6], beat: 'A small chest is near and a big chest is far. Now one choice changes every choice after it.' },
  { room: 'hall', x: 4, z: 5, stand: [7, 7], beat: 'The floor is wet and the short way runs beside the pits. The explorer has the rulebook and plans before taking a step.' },
  { room: 'hall', x: 0, z: 13, stand: [4, 14], beat: 'The same hall, but the rulebook is gone. The explorer can only walk it and learn from what happens.' },
  { room: 'cavern', x: 8, z: 13, stand: [10, 15], beat: 'The cavern has too many tiles to remember one by one. The explorer learns from clues, then from a network that finds its own.' },
  { room: 'chamber', x: 14, z: 26, stand: [15, 27], beat: 'No table of numbers here. The explorer learns the moves themselves: an arrow grows thicker each time it leads to gold.' },
  { room: 'hall', x: 0, z: 20, stand: [3, 22], beat: 'The explorer writes its own rulebook from real steps, practises on it, and sends ghosts ahead before each move.' },
  { room: 'mosaic', x: 0, z: 28, stand: [3, 28], beat: 'Here you place the gold. The explorer does what the gold says, which is not always what you meant.' },
  { room: 'stairs', x: 9, z: 28, stand: [13, 29], rise: true, beat: 'The stairs rise to daylight. Look back down: three questions sort every room you walked through.' },
];

// The explorer's one walk through the whole temple, tile by tile.
export const PATH = [[0, 1], [1, 1], [2, 1], [2, 0], [3, 0], [4, 0], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1], [11, 1],
  [12, 1], [13, 1], [14, 1], [14, 2], [14, 3], [14, 4], [14, 5], [14, 6], [14, 7], [13, 7], [12, 7], [11, 7], [10, 7],
  [9, 7], [8, 7], [7, 7], [6, 7], [5, 7], [4, 7], [4, 8], [4, 9], [4, 10], [4, 11], [4, 12], [4, 13], [4, 14], [5, 14],
  [6, 14], [7, 14], [8, 14], [9, 14], [10, 14], [10, 15], [10, 16], [10, 17], [10, 18], [10, 19], [10, 20], [10, 21], [10, 22],
  [10, 23], [10, 24], [11, 24], [12, 24], [13, 24], [14, 24], [15, 24], [16, 24], [16, 25], [16, 26], [16, 27], [15, 27], [15, 26], [14, 26],
  [13, 26], [12, 26], [11, 26], [10, 26], [9, 26], [8, 26], [7, 26], [7, 25], [7, 24], [7, 23], [7, 22], [6, 22], [5, 22], [4, 22], [3, 22], [2, 22], [1, 22], [0, 22], [0, 23], [0, 24], [0, 25], [0, 26],
  [0, 27], [0, 28], [1, 28], [2, 28], [3, 28], [4, 28], [5, 28], [6, 28], [6, 29], [7, 29], [8, 29], [9, 29], [10, 29], [11, 29],
  [12, 29], [13, 29]];

// A tile on the top edge or the left edge of a room where the walls leave a gap.
export const DOORS_N = [[14, 5], [4, 13], [0, 28], [16, 26]];
export const DOORS_W = [[12, 1], [13, 7], [8, 14], [14, 26]];

export const LAYOUT = STOP_DATA.map(s => ({
  ...s,
  rows: rowsOf(s.room),
  at: PATH.findIndex(([x, z]) => x === s.stand[0] && z === s.stand[1]),
}));

// Where stop i stands in the world: its size in tiles, the height of its floor (`base` is the height before the stairs' rise), and the centre of its floor.
export function stopBox(i) {
  const s = LAYOUT[i], w = s.rows[0].length, d = s.rows.length;
  const base = s.rise ? -(i - 1) * STEP + STEP : -i * STEP;
  return { w, d, base, y: s.rise ? base + STEP * 2 : base, cx: wx(s.x + (w - 1) / 2), cz: wz(s.z + (d - 1) / 2) };
}

// A lesson's camera: `fitYaw` is the yaw the distance is fitted at, the base yaw unless the caller says otherwise, so a turn of the live camera never changes the zoom.
export function lessonFrame(box, W, H, pad, turned, fovDeg, fitYaw = BASE_YAW) {
  const yaw = BASE_YAW + turned, fov = 2 * Math.tan(fovDeg * Math.PI / 360), fw = Math.max(120, W - pad[2]), fh = Math.max(120, H - pad[0] - pad[1]), half = fov / 2 / H;
  return {
    goal: { x: box.cx, y: box.y, z: box.cz, dist: lessonDist(box.w * CELL, box.d * CELL, fitYaw, MAP_TILT, half * fw, half * fh, 0.85), yaw, tilt: MAP_TILT },
    offset: [W, H, W / 2 - fw / 2, H / 2 - (pad[0] + fh / 2), W, H],
  };
}

export function camPos({ x, y, z, dist, yaw, tilt }) {
  const ct = Math.cos(tilt);
  return [x + Math.sin(yaw) * ct * dist, y + Math.sin(tilt) * dist, z + Math.cos(yaw) * ct * dist];
}

// Everything the stage shows for a pose, from the pose alone. A lesson pose is { at: [map x, map z], door, face, fall (0 to 1, sinks the explorer 2.4 into a pit), lit, open, turn, moving, clock } in a room `box` whose floor is at `floor`; an intro pose is { ms }, drawn with every pit as the temple page opens them (open: null).
export function poseState(pose, box, floor, W, H, pad, fovDeg) {
  if (pose.kind === 'intro') return { kind: 'intro', ms: pose.ms, open: null };
  const { at, door, face, fall = 0, lit = 1, open = [], turn = 0, moving = false, clock = 0 } = pose, turned = clampTurn(turn);
  return {
    kind: 'lesson',
    turned,
    camera: lessonFrame(box, W, H, pad, turned, fovDeg, BASE_YAW + turned),
    hero: { pos: [wx(at[0]), floor - 2.4 * fall, wz(at[1])], yaw: Math.atan2(face[0], face[1]) },
    door: door ? [wx(door[0]), floor, wz(door[1])] : null,
    flames: { room: lit, rest: 0.08 },
    open, moving, clock, lit,
  };
}
