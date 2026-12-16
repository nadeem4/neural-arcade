// Pure helpers for the 3D scene: camera clamps and the colour tokens (no DOM, no three.js).
export const MIN_PITCH = 0.2;
export const MAX_PITCH = 1.45; // just short of straight down

export const clampPitch = (p) => Math.min(MAX_PITCH, Math.max(MIN_PITCH, p));
// Camera distance from the city centre, between 0.4 and 3 city radii.
const MAX_DIST = 3, DOME = 6;
export const clampDistance = (d, radius) => Math.min(radius * MAX_DIST, Math.max(radius * 0.4, d));
// The sky dome is centred on the city; the far plane must reach its far side from the farthest orbit camera.
export const domeRadius = (radius) => radius * DOME;
export const cameraFar = (radius) => (radius * MAX_DIST + domeRadius(radius)) * 1.1;

export const CHASE = { back: 18, up: 8, ahead: 14 }; // behind and above the taxi, looking down the street ahead of it
// A portrait screen sees a narrow slice of the street, so the chase camera backs off (by up to 1.4 times) and the taxi stays small and clear of the bottom bar.
export const chaseForAspect = (aspect) => {
  const k = Math.min(1.4, Math.max(1, Math.sqrt(1 / Math.max(aspect, 0.1))));
  return { back: CHASE.back * k, up: CHASE.up * k, ahead: CHASE.ahead };
};
export const MIN_CAM_DIST = 4; // the clipped camera never comes closer to the taxi than this; a taxi on a road tile is at least half a tile from any building
const BUILDING = 3; // sim.js kind code for a building cell

export const ROAD_Y = 0.8;          // the road surface height; the taxi's tyres, its shadow, the pins and the camera floor are all measured from it
export const MARK_Y = ROAD_Y + 0.2; // the lane marks, just above the road
const DEFAULT_H = 12;       // a building with no height in the map (buildings-model.js uses the same)

// The tallest building over each grid cell's centre, in metres (0 where there is none): a Float32Array cols*rows, row 0 north.
// Pure; city is the chicago.json shape ({ cols, rows, cellM, buildings: [{ ring: [[x, y]], h }] }, y = -z).
export function cellHeights(city) {
  const { cols, rows, cellM } = city, out = new Float32Array(cols * rows);
  for (const b of city.buildings ?? []) {
    const ring = b.ring, h = b.h ?? DEFAULT_H;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let r = Math.max(0, rows - 1 - Math.floor(y1 / cellM)); r <= Math.min(rows - 1, rows - 1 - Math.floor(y0 / cellM)); r++) {
      for (let c = Math.max(0, Math.floor(x0 / cellM)); c <= Math.min(cols - 1, Math.floor(x1 / cellM)); c++) {
        const px = (c + 0.5) * cellM, py = (rows - 1 - r + 0.5) * cellM;
        let inside = false;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const [xi, yi] = ring[i], [xj, yj] = ring[j];
          if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside && h > out[r * cols + c]) out[r * cols + c] = h;
      }
    }
  }
  return out;
}

const DEFAULT_TALL = 40;
const ROOF_CLEAR = 6; // metres a camera must stay above a roof it passes over
// The height a camera at (x, z) must keep: the building's roof there plus ROOF_CLEAR, or 0 off the buildings. world: { cols, rows, kind, height }
// as sim.js loadWorld plus cellHeights (without height every building is DEFAULT_TALL m). Row 0 is the north edge, z = -y. The director's
// swoop and pullback crane keeps over it too (scene.js passes it to shotAt as `roof`).
export function roofAt(world, cellM, x, z) {
  const c = Math.floor(x / cellM), r = world.rows - 1 - Math.floor(-z / cellM);
  if (c < 0 || c >= world.cols || r < 0 || r >= world.rows || world.kind[r * world.cols + c] !== BUILDING) return 0;
  return (world.height ? world.height[r * world.cols + c] || DEFAULT_H : DEFAULT_TALL) + ROOF_CLEAR; // a camera skimming a roof just above it is clipped too
}

const PUSH_REACH = 20; // metres from a building cell's centre inside which it pushes a low camera away
// Which way a camera at (x, y, z) should drift to get clear of building walls: the sum of the push of every building cell within PUSH_REACH m whose
// roof is above y (nearer pushes harder), as [dx, dz] of length at most 1, or null in the open, above the roofs, or between two walls that cancel.
// The director's crane uses it while it climbs, so a camera that starts right beside a tower rises away from the wall, not up its face.
export function wallPush(world, cellM, x, z, y) {
  const c0 = Math.floor(x / cellM), r0 = world.rows - 1 - Math.floor(-z / cellM), n = Math.ceil(PUSH_REACH / cellM);
  let px = 0, pz = 0;
  for (let r = r0 - n; r <= r0 + n; r++) for (let c = c0 - n; c <= c0 + n; c++) {
    if (c < 0 || c >= world.cols || r < 0 || r >= world.rows || world.kind[r * world.cols + c] !== BUILDING) continue;
    const mx = (c + 0.5) * cellM, mz = -(world.rows - 1 - r + 0.5) * cellM, d = Math.hypot(x - mx, z - mz);
    if (d >= PUSH_REACH || d === 0 || roofAt(world, cellM, mx, mz) <= y) continue;
    const w = (PUSH_REACH - d) / PUSH_REACH / d; px += (x - mx) * w; pz += (z - mz) * w;
  }
  const m = Math.hypot(px, pz);
  return m < 0.05 ? null : [px / Math.max(1, m), pz / Math.max(1, m)];
}

// Keeps the chase camera out of buildings and above the ground. Marches from the taxi (target) out towards the camera in
// quarter-cell steps; at the first building the line passes through (below that cell's roof plus ROOF_CLEAR) it stops, backs off by
// `margin` m, and puts the camera there on the same line (never closer than MIN_CAM_DIST).
// Returns { pos, clipped, k }. Pure: a function of its arguments only, so record mode stays deterministic.
export function clipCamera(camPos, target, world, cellM, margin = 2, minY = 1) {
  const dx = camPos[0] - target[0], dy = camPos[1] - target[1], dz = camPos[2] - target[2];
  const len = Math.hypot(dx, dy, dz);
  const roof = (x, z) => roofAt(world, cellM, x, z);
  let pos = [camPos[0], Math.max(minY, camPos[1]), camPos[2]], clipped = false, k = 1;
  if (len > 0 && !roof(target[0], target[2])) {
    const step = cellM / 4;
    for (let t = step; t <= len + step; t += step) {
      const s = Math.min(t, len) / len;
      if (target[1] + dy * s >= roof(target[0] + dx * s, target[2] + dz * s)) continue; // open air, or clear above the roof
      let lo = Math.max(0, t - step), hi = Math.min(t, len); // the wall begins somewhere in the last step: find where
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2, m = mid / len;
        if (target[1] + dy * m >= roof(target[0] + dx * m, target[2] + dz * m)) lo = mid; else hi = mid;
      }
      const d = Math.max(MIN_CAM_DIST, lo - margin) / len;
      pos = [target[0] + dx * d, Math.max(minY, target[1] + dy * d), target[2] + dz * d];
      clipped = true; k = d;
      break;
    }
  }
  return { pos, clipped, k }; // k: the fraction of the way from the taxi to the camera that was kept
}

// clipCamera with the pull-in eased over time, so the chase camera slides in before a wall and out after it instead of popping.
// The trip is sampled on a fixed 50 ms grid over ms - span .. ms + span; a clip at a grid point counts less the further that point
// is from ms (linearly, to nothing at span), and the camera takes the strongest pull, so the result is continuous in ms. at(ms) -> { pos, target }.
// Pure in ms. `cache` (a Map the caller keeps for one trip and one `at`) holds each grid point's clip, so a frame takes only the new points.
export function clipEased(at, ms, world, cellM, { margin = 2, minY = 1, span = 500, cache = new Map() } = {}) {
  const now = at(ms), step = 50;
  let k = 1;
  for (let i = Math.ceil((ms - span) / step); i * step < ms + span; i++) {
    const j = Math.max(0, i);
    let out = cache.get(j);
    if (!out) { const c = at(j * step); out = clipCamera(c.pos, c.target, world, cellM, margin, minY); cache.set(j, out); }
    if (out.clipped) k = Math.min(k, 1 - (1 - out.k) * (1 - Math.abs(i * step - ms) / span));
  }
  const t = now.target;
  return { pos: [t[0] + (now.pos[0] - t[0]) * k, Math.max(minY, t[1] + (now.pos[1] - t[1]) * k), t[2] + (now.pos[2] - t[2]) * k], clipped: k < 1 };
}

// 0..1: how much of the pickup or drop-off pin to show, from how far the camera is from it on the ground. The pin is
// tower-sized; with the camera right beside it (the start of a drive, where the taxi sits on the pin) it would fill the lens.
export function pinFade(camPos, pinPos, near = 20, far = 45) {
  const d = Math.hypot(camPos[0] - pinPos[0], camPos[2] - pinPos[2]);
  return Math.min(1, Math.max(0, (d - near) / (far - near)));
}

// Pixels to slide the picture up when a phone bottom sheet covers `sheetPx` of a `viewH` tall stage: half the sheet puts the
// map centre (and so the drop-off pin) in the middle of the part still visible. At most 40% of the height. topPx is the strip the top buttons cover:
// the free area is then between it and the sheet, so the centre sits halfway between the two, not halfway down the stage.
export const insetOffset = (viewH, sheetPx, topPx = 0) => (Math.min(Math.max(0, sheetPx), viewH * 0.4) - Math.max(0, topPx)) / 2;

// Zoom out from d0 in 10% steps until fits(d) is true, but never past dMax. The phone map uses it to bring both pins into the free area.
export function fitDistance(d0, dMax, fits, step = 1.1) {
  let d = d0;
  while (d < dMax && !fits(d)) d = Math.min(dMax, d * step);
  return d;
}

// One heat cell: the four corners (x y z each) of a square at height y, pulled in by HEAT_INSET on every side. Neighbouring cells then never share
// an edge, so no pixel is covered twice by the additive blend and two renders of one frame match exactly (multisampling can disagree on a shared edge).
export const HEAT_INSET = 0.15;
export function heatQuad(x, z, half, y = 1.2) {
  const h = half - HEAT_INSET;
  return [x - h, y, z - h, x + h, y, z - h, x + h, y, z + h, x - h, y, z + h];
}

const FIXED = {
  road: '#3A3D42', walk: '#A9A9A4', park: '#5E9A4C', water: '#4F8EC0', mark: '#EDEDE8', centre: '#E6B422',
  ground: '#9B9C98', farGround: '#68705F', building: '#FFFFFF', leaf: '#4E9A48', pin: '#FACC15',
};
// Sky and accent follow the studio.css tokens; the map colours are the mockup's.
export function readColors(style) {
  const get = (k, fallback) => style.getPropertyValue(k).trim() || fallback;
  return { ...FIXED, sky: get('--stage', '#0F1319'), accent: get('--signal', '#FF5A1F') };
}

// Calls onChange(i, appeared) for each index in only one of two ascending index lists (appeared: in `now`, not in `was`). True if any.
export function diffSorted(was, now, onChange) {
  let a = 0, b = 0, changed = false;
  while (a < was.length || b < now.length) {
    const w = was[a] ?? Infinity, n = now[b] ?? Infinity;
    if (w === n) { a++; b++; continue; }
    if (w < n) { onChange(w, false); a++; } else { onChange(n, true); b++; }
    changed = true;
  }
  return changed;
}

// Which trees (flat xyz triples) to hide in the chase view: any within `near` m of the camera, or within `lineR` m of the
// sight line from the camera to the taxi. Points are [x, z]. Returns tree indices in ascending order, in `out` (cleared first) when one is given.
export function treesToHide(pos, cam, taxi, near = 15, lineR = 6, out = []) {
  out.length = 0;
  const dx = taxi[0] - cam[0], dz = taxi[1] - cam[1], len2 = dx * dx + dz * dz || 1, near2 = near * near, line2 = lineR * lineR;
  for (let i = 0, n = pos.length / 3; i < n; i++) {
    const px = pos[i * 3] - cam[0], pz = pos[i * 3 + 2] - cam[1];
    const t = Math.max(0, Math.min(1, (px * dx + pz * dz) / len2)); // 0..1 along camera to taxi, clamped to the segment
    const qx = px - dx * t, qz = pz - dz * t;
    if (px * px + pz * pz < near2 || qx * qx + qz * qz < line2) out.push(i);
  }
  return out;
}
