// Sky, fog, window pattern and heat fade for the 3D scene. Pure, no DOM, no three.js.
import { SWOOP_MS, PULLBACK_MS } from './director.js';

// One time of day for map and chase, whatever the page theme: late afternoon. Colours are named here so they are easy to tune.
const SUN_AZIMUTH = 0.0, SUN_ELEVATION = 0.38; // radians: elevation about 22 degrees, a low warm sun
export function skyColours() {
  return { haze: '#979BAB', sun: '#FFE9CF', sunGlow: '#FFE6C4', hemiSky: '#D9DEE4', hemiGround: '#8A8A88' };
}

// The direction towards the sun, a unit vector [x, y, z].
export function sunDirection() {
  const c = Math.cos(SUN_ELEVATION);
  return [Math.cos(SUN_AZIMUTH) * c, Math.sin(SUN_ELEVATION), Math.sin(SUN_AZIMUTH) * c];
}

// Where a direction lands on a three.js sphere's equirectangular texture: u across, v down from the zenith (0) to the nadir (1).
export function sunUv([x, y, z]) {
  const phi = Math.atan2(z, -x);
  return { u: ((phi / (2 * Math.PI)) % 1 + 1) % 1, v: Math.acos(Math.max(-1, Math.min(1, y))) / Math.PI };
}

// The sun's placement for the shadow camera: the same direction on the map and in the chase. `chase` is 0 (map) to 1 (chase), or a boolean: the shadow box
// covers the whole city at 0 and a patch around the taxi (x, z) at 1, and eases between, with the same curve as the fog. The light's target moves in whole
// shadow texels (mapSize across the box) along the light's own right and up axes, so shadow edges do not crawl as the taxi moves.
export function sunPlacement({ chase, radius, cx, cz, x = cx, z = cz, mapSize = 2048 }) {
  const k = +chase, mix = (a, b) => a + (b - a) * k, d = sunDirection();
  const dist = mix(radius * 1.8, 300), half = mix(radius, 160), far = mix(radius * 4, 700);
  const tx = mix(cx, x), tz = mix(cz, z), texel = (2 * half) / mapSize;
  const rl = Math.hypot(d[0], d[2]), right = [d[2] / rl, 0, -d[0] / rl]; // (0, 1, 0) x d, the light camera's x axis
  const up = [d[1] * right[2] - d[2] * right[1], d[2] * right[0] - d[0] * right[2], d[0] * right[1] - d[1] * right[0]]; // d x right
  const r = tx * right[0] + tz * right[2], u = tx * up[0] + tz * up[2];
  const dr = Math.round(r / texel) * texel - r, du = Math.round(u / texel) * texel - u;
  const target = [tx + right[0] * dr + up[0] * du, up[1] * du, tz + right[2] * dr + up[2] * du];
  return { position: [target[0] + d[0] * dist, target[1] + d[1] * dist, target[2] + d[2] * dist], target, half, far };
}

// Distance fog, as multiples of the city radius: wide on the map (k = 0), close in the chase (k = 1, closer on a phone),
// blended in between so the swoop and pullback never fog the whole city out.
export function fogFor(k, radius, phone) {
  const cFar = radius * (phone ? 0.4 : 0.6);
  const near = radius * 2.5 + (cFar * 0.25 - radius * 2.5) * k, far = radius * 6 + (cFar - radius * 6) * k;
  return { near, far };
}

// The photo sky's sun, as a share of the texture's width (measured on art/sky.jpg), and how far in turns the photo slides to put it on the game's sun.
export const PHOTO_SUN_U = 0.595;
export const photoShift = (photoU, gameU) => gameU - photoU;

// The heat overlay: full on the map, fading out through the swoop, gone in the chase, back through the pullback.
export function heatOpacity(phase, t) {
  const p = (ms) => Math.min(1, Math.max(0, t / ms));
  if (phase === 'swoop') return 1 - p(SWOOP_MS);
  if (phase === 'pullback') return p(PULLBACK_MS);
  return phase === 'chase' ? 0 : 1;
}
