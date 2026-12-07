import { LAYOUT } from './map/layout.js';

// Lesson tile (row, col) of a room is the map cell (stop.x + col, stop.z + row): the lesson's rows and the stop's rows are the same grid.
export const cellOf = (stop, row, col) => [stop.x + col, stop.z + row];

// The room view's turned grid (r down-left, c down-right, nCols rows) names a tile by (r, c); this is the map cell under it.
export const tileCell = (stop, nCols, r, c) => cellOf(stop, c, nCols - 1 - r);

let shared = null;
const listener = {};
const sceneFor = gl => (shared ??= import('./map/scene.js').then(async ({ createScene }) => {
  const scene = await createScene(gl, { calm: matchMedia('(prefers-reduced-motion: reduce)').matches, onFrame: () => listener.on?.(), onFps() {} });
  await scene.addHero();
  return scene;
}).catch(() => null));

// The temple scene behind a lesson's canvas, or null when there is no WebGL 2 or the scene fails to load.
// P(r, c) takes the room view's turned grid coordinates (turnCell, with tile corners on whole numbers) and gives the canvas point.
export async function makeLens(gl, stop, map) {
  if (!gl.getContext('webgl2')) return null;
  const scene = await sceneFor(gl);
  if (!scene) return null;
  const at = LAYOUT[stop];
  scene.lesson(stop);
  const corner = (row, col) => scene.project(at.x + col - 0.5, at.z + row - 0.5);
  const P = (r, c) => { const [x, z] = tileCell(at, map.nCols, r - 1, c); return scene.project(x - 0.5, z - 0.5); };
  return {
    P,
    // The corridor names tiles by their own (row, col), which is the map's, so it needs no turned grid.
    corner,
    tileAt(row, col) {
      const pts = [corner(row, col), corner(row + 1, col), corner(row, col + 1), corner(row + 1, col + 1)];
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    },
    putTile: (row, col) => scene.put(...cellOf(at, row, col)),
    cover: pits => scene.cover(pits.map(([row, col]) => cellOf(at, row, col))),
    tile() {
      const r = Math.floor(map.nCols / 2), c = Math.floor(map.nRows / 2), pts = [P(r, c), P(r + 1, c), P(r, c + 1), P(r + 1, c + 1)];
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    },
    onFrame(fn) { listener.on = fn; },
    put: (r, c) => scene.put(...tileCell(at, map.nCols, r, c)),
    fall: ms => scene.fall(ms),
    turn: rad => scene.turn(rad),
    setPad: (t, b, r) => scene.setPad(t, b, r),
    resize: () => scene.resize(),
    show(on) { gl.style.visibility = on ? '' : 'hidden'; if (on) scene.start(); else scene.stop(); },
  };
}
