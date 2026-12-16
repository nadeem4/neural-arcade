// three.js glue for building facades: windows drawn in the fragment shader from the per-vertex numbers geometry.js writes
// (wallUv in metres, facA = bay, floor height, fill, seed; facB = shopfront height, window top, glass tint). No textures, so windows
// stay crisp and always scale with the real floor height. Window rows fade to their average when they get smaller than a pixel.
// Which windows are lit is a hash of the window and the building's seed: nothing here reads a clock or an unseeded random.
import * as THREE from '../../assets/vendor/three/three.module.min.js';

// Warm light in a lit window, linear rgb.
const LIT = 'vec3(1.0, 0.62, 0.22)';

// Mirror glass that reflects the sky, windows set back into the wall with frames, bars and blinds, shop signs and
// lit shop windows at street level, brick courses and panel joints up close, and walls that darken toward the ground and under the roof edge.
export function applyFacade(mat, { glow }) {
  mat.vertexColors = true;
  mat.customProgramCacheKey = () => 'facade-rich';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.winGlow = { value: glow };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec2 wallUv;
attribute vec4 facA;
attribute vec4 facB;
varying vec2 vWallUv;
varying vec4 vFacA;
varying vec4 vFacB;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vWallUv = wallUv; vFacA = facA; vFacB = facB;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vWallUv;
varying vec4 vFacA;
varying vec4 vFacB;
uniform float winGlow;
float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 signColour(float h) {
  if (h < 0.17) return vec3(0.05, 0.22, 0.24);
  if (h < 0.34) return vec3(0.42, 0.06, 0.05);
  if (h < 0.5) return vec3(0.55, 0.36, 0.05);
  if (h < 0.67) return vec3(0.04, 0.08, 0.2);
  if (h < 0.84) return vec3(0.07, 0.2, 0.09);
  return vec3(0.5, 0.46, 0.36);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float fWin = 0.0, fLit = 0.0, fGlass = 0.0;
{
  float graze = smoothstep(0.06, 0.2, abs(dot(normalize(vNormal), normalize(vViewPosition))));
  float bay = vFacA.x, flh = vFacA.y, fill = vFacA.z, seed = vFacA.w;
  float shopH = vFacB.x, winTop = vFacB.y, glassy = vFacB.z, kind = vFacB.w;
  float u = vWallUv.x, v = vWallUv.y;
  bool shop = v < shopH;
  float cw = shop ? bay * 1.7 : bay;
  float ch = shop ? shopH : flh;
  vec2 cell = vec2(u / cw, v / ch);
  vec2 id = floor(cell), f = fract(cell);
  float e = max(fwidth(cell.x), fwidth(cell.y));
  float sharp = (1.0 - smoothstep(0.15, 0.35, e)) * graze;
  float near = (1.0 - smoothstep(0.02, 0.07, e)) * graze; // close enough for fine detail
  float aa = max(fwidth(v), 0.02);
  float topEdge = floor((winTop + 0.05) / ch) * ch;
  float on = step(0.001, fill) * (1.0 - smoothstep(topEdge - aa, topEdge + aa, v));
  float wx = shop ? 0.88 : mix(0.4, 0.95, fill);
  float wy = shop ? 0.6 : mix(0.44, 0.84, fill);
  vec2 q = f - vec2(0.5, shop ? 0.4 : 0.5);
  vec2 d = abs(q) - 0.5 * vec2(wx, wy);
  float inWin = 1.0 - smoothstep(-e, e, max(d.x, d.y));
  float inFrame = (1.0 - smoothstep(-e, e, max(d.x - 0.035, d.y - 0.045))) - inWin; // the surround just outside the glass
  inWin = mix(wx * wy, inWin, sharp) * on;
  inFrame = max(inFrame, 0.0) * sharp * on;

  vec3 base = diffuseColor.rgb;
  base *= 0.9 + 0.2 * vnoise(vec2(u, v) * 0.11 + seed * 40.0);                 // weathering in broad patches
  base *= mix(0.6, 1.0, smoothstep(0.0, 5.0, v));                              // darker toward the street
  float cap = smoothstep(winTop - 0.9, winTop - 0.8, v);                      // a paler coping along the top of the wall
  base = mix(base, base * 1.25 + 0.02, cap * step(0.001, fill));
  base *= 1.0 - 0.35 * (smoothstep(winTop - 1.25, winTop - 0.9, v) - cap) * step(0.001, fill); // its shadow underneath
  if (kind > 3.5) {                                                            // brick: courses, staggered joints
    float row = floor(v / 0.28);
    vec2 bf = fract(vec2(u / 0.7 + 0.5 * mod(row, 2.0), v / 0.28));
    float joint = max(1.0 - smoothstep(0.0, 0.1, bf.y), 1.0 - smoothstep(0.0, 0.05, bf.x));
    base *= 1.0 - 0.22 * joint * near;
    base *= 0.92 + 0.16 * hash21(vec2(floor(u / 0.7 + 0.5 * mod(row, 2.0)), row)) * near;
  } else if (kind > 1.5) {                                                     // concrete and stone: panel joints
    float jx = 1.0 - smoothstep(0.0, 0.012, abs(f.x - 0.02)), jy = 1.0 - smoothstep(0.0, 0.03, f.y);
    base *= 1.0 - 0.2 * max(jx, jy) * sharp * on;
  } else {                                                                     // glass and steel: pale fins between bays
    float fin = 1.0 - smoothstep(0.0, 0.03, abs(f.x - 0.5 + 0.5 * sign(0.5 - f.x)) );
    base = mix(base, base * 1.5 + 0.03, fin * sharp * on * (1.0 - inWin));
    base *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.08, f.y)) * sharp * on;
  }
  base = mix(base, base * 1.3 + 0.025, inFrame);                               // window surround

  // The pane: set back, so the wall above it and to one side throws a shadow on it; a bar across; a blind part way down.
  float topSh = smoothstep(0.5 * wy - (shop ? 0.05 : 0.16), 0.5 * wy, q.y);
  float sideSh = smoothstep(0.5 * wx - 0.07, 0.5 * wx, -q.x);
  float recess = max(topSh, sideSh) * sharp;
  float bars = 0.0, blind = 0.0;
  if (!shop && glassy < 0.5) {
    bars = max(1.0 - smoothstep(0.0, 0.018, abs(q.x)), (kind > 2.5 ? 1.0 : 0.0) * (1.0 - smoothstep(0.0, 0.022, abs(q.y - 0.02))));
    float bh = hash21(id + seed * 13.0);
    blind = step(0.55, bh) * step(0.5 * wy - (bh - 0.5) * 1.6 * wy, q.y);
  }
  if (shop) bars = 1.0 - smoothstep(0.0, 0.012, abs(abs(q.x) - 0.22));       // door and pane posts
  bars *= near; blind *= sharp;
  vec3 pane = mix(vec3(0.4, 0.47, 0.55), vec3(0.6, 0.7, 0.8), glassy);     // what the glass reflects is tinted by this
  pane = mix(pane, vec3(0.5, 0.47, 0.4), blind);
  pane = mix(pane, base * 0.9, bars);
  pane *= 1.0 - 0.6 * recess;
  diffuseColor.rgb = mix(base, pane, inWin);
  fWin = inWin;
  fGlass = inWin * (1.0 - blind) * (1.0 - bars);

  if (shop) {                                                                  // a sign board over each shop, in the shop's own colour
    float sign = smoothstep(0.72, 0.73, f.y) * (1.0 - smoothstep(0.95, 0.96, f.y)) * step(0.03, f.x) * step(f.x, 0.97);
    vec3 sc = signColour(hash21(vec2(id.x, seed * 71.0)));
    float lettering = step(0.25, f.x) * step(f.x, 0.75) * step(0.8, f.y) * step(f.y, 0.88) * step(0.35, fract(f.x * 9.0 + seed));
    sc = mix(sc, vec3(0.75, 0.72, 0.62), lettering * near);
    diffuseColor.rgb = mix(diffuseColor.rgb, sc, sign * sharp * on);
    fGlass *= 1.0 - sign; fWin *= 1.0 - sign;
  }
  float litFrac = shop ? 0.6 : 0.12;
  fLit = mix(litFrac, step(hash21(id + seed * 57.0), litFrac), sharp) * fGlass * (shop ? 0.55 + 0.45 * smoothstep(0.3, -0.2, q.y) : 1.0);
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.07, fGlass);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor, 0.92, fGlass);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += ${LIT} * fLit * winGlow * 1.6;`);
  };
}

// The merged building geometry as a three.js BufferGeometry.
export function buildingGeometry({ positions, normals, indices, colors, wallUv, facA, facB }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setAttribute('wallUv', new THREE.BufferAttribute(wallUv, 2));
  g.setAttribute('facA', new THREE.BufferAttribute(facA, 4));
  g.setAttribute('facB', new THREE.BufferAttribute(facB, 4));
  g.setIndex(new THREE.BufferAttribute(indices, 1));
  g.computeBoundingSphere();
  return g;
}
