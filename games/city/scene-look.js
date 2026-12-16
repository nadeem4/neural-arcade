// three.js glue for the street's look: the photo sky with the sun's glow, environment light, and the light rig. The building windows are in facade.js, the ground in ground-tex.js.
import * as THREE from '../../assets/vendor/three/three.module.min.js';
import { domeRadius } from './scene-math.js';
import { skyColours, sunDirection, sunUv, photoShift, PHOTO_SUN_U } from './sky.js';

// Late-afternoon tuning, all in one place.
export const EXPOSURE = 1.0, ENV_INTENSITY = 0.8, ENV_GROUND = 0.3, HEMI_INTENSITY = 1.0, SUN_INTENSITY = 4.4, WINDOW_GLOW = 0.4;

const ART = ['sky', 'asphalt', 'paving', 'grass'];

// The four photos (CC0, in art/), each fetched once: { sky, asphalt, paving, grass } as images. Reject and the page falls back to its message.
export async function loadLookArt() {
  const loader = new THREE.ImageLoader();
  const images = await Promise.all(ART.map((n) => loader.loadAsync(new URL(`./art/${n}.jpg`, import.meta.url).href)));
  return Object.fromEntries(ART.map((n, i) => [n, images[i]]));
}

// The sky: an inside-out sphere carrying the photo, turned so its sun sits at the game's sun, with a glow painted over the sun and a flat horizon colour below the horizon.
// A darker copy with a skyline (what the glass reflects) alone in its own scene feeds PMREMGenerator.fromScene, so the light on the city matches the sky above it.
export function createSky({ radius, cx, cz, photo }) {
  const { haze, sunGlow } = skyColours();
  const canvas = document.createElement('canvas');
  canvas.width = 4096; canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height, { u, v } = sunUv(sunDirection());
  ctx.fillStyle = haze; ctx.fillRect(0, 0, W, H);
  for (const dx of [-W, 0, W]) ctx.drawImage(photo, 0, 0, photo.width, photo.height / 2, dx + photoShift(PHOTO_SUN_U, u) * W, 0, W, H / 2); // drawn three times so the shifted photo wraps across the seam
  for (const dx of [-W, 0, W]) {
    const gx = u * W + dx, gy = v * H;
    const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, W * 0.14);
    glow.addColorStop(0, sunGlow); glow.addColorStop(0.15, sunGlow + 'CC'); glow.addColorStop(1, sunGlow + '00');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const domeR = domeRadius(radius);
  const mat = new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false });
  const geo = new THREE.SphereGeometry(domeR, 48, 24);
  const dome = new THREE.Mesh(geo, mat);
  dome.position.set(cx, 0, cz); dome.renderOrder = -2;
  const ec = document.createElement('canvas'); ec.width = 1024; ec.height = 512;
  const ex = ec.getContext('2d');
  ex.drawImage(canvas, 0, 0, 1024, 512);
  ex.fillStyle = '#5f646b'; ex.fillRect(0, 256, 1024, 256);
  let seedN = 7; const r = () => { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; };
  for (let x = 0; x < 1024;) { const w = 6 + r() * 22, hgt = 8 + r() * r() * 70; ex.fillStyle = r() > 0.5 ? '#6f7680' : '#8a857c'; ex.fillRect(x, 256 - hgt, w, hgt + 1); x += w; }
  const envMap = new THREE.CanvasTexture(ec); envMap.colorSpace = THREE.SRGBColorSpace;
  const envMat = new THREE.MeshBasicMaterial({ map: envMap, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false });
  const envDome = new THREE.Mesh(geo, envMat);
  envDome.scale.setScalar(1 / domeR); // unit radius, so it sits inside PMREM's near/far range
  const envScene = new THREE.Scene();
  envScene.add(envDome);
  const group = new THREE.Group();
  group.add(dome);
  // Environment lighting from the dome: call once with the renderer, after the dome is built.
  const environment = (renderer) => {
    const pm = new THREE.PMREMGenerator(renderer);
    const rt = pm.fromScene(envScene, 0.04, 0.1, 10);
    pm.dispose();
    return rt;
  };
  return { group, environment, dispose() { map.dispose(); envMap.dispose(); mat.dispose(); envMat.dispose(); geo.dispose(); } };
}

// The light rig: a soft hemisphere fill and the low warm sun, with shadows sized by the quality tier. The shadow box is placed by scene.js each frame.
export function lightRig(scene, tier) {
  const c = skyColours();
  scene.add(new THREE.HemisphereLight(c.hemiSky, c.hemiGround, HEMI_INTENSITY));
  const sun = new THREE.DirectionalLight(c.sun, SUN_INTENSITY);
  sun.castShadow = true;
  sun.shadow.mapSize.set(tier.shadowSize, tier.shadowSize);
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);
  return sun;
}
