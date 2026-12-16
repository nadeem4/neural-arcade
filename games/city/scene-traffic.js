// Reward City traffic, drawn: other cars as instanced meshes of the Kenney Car Kit models. The positions come from traffic.js (pure); nothing here decides anything.
// Desktop: 7 draw calls (one per car type, then head lamps, tail lamps and honk halos). Phone: 1 draw call (one car type, no lamps).
import * as THREE from '../../assets/vendor/three/three.module.min.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createTraffic, taxiOf, newPoses, carType, honkLook } from './traffic.js';
import { KIT_FIT } from './taxi-model.js';
import { ROAD_Y } from './scene-math.js';
import { motionAllowed } from './playback.js';

const TRAFFIC_SEED = 1;       // every drive on the same route shows the same cars
export const CAR_SCALE = 1.5; // the same metres-to-scene scale as the taxi
const TAIL_DIM = 0.3, TAIL_BRAKE = 1; // linear brightness of the red lamps
// Where each car type's lamps sit, in kit units: [height, z] of the head lamps at the nose and of the tail lamps at the back, 0.03 proud of the painted lamps (the order of CAR_FILES, taxi left out).
const LAMPS = [{ head: [0.65, 1.18], tail: [0.65, -1.28] }, { head: [0.58, 1.28], tail: [0.5, -1.18] }, { head: [0.65, 1.28], tail: [0.6, -1.38] }, { head: [0.55, 1.33], tail: [0.8, -1.33] }];
const LAMP_X = 0.42;

// A car scene's body and wheels as one geometry in metres, so the whole car is one instance.
function carGeometry(car) {
  car.updateMatrixWorld(true);
  const parts = [];
  car.traverse((o) => { if (o.isMesh) parts.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); });
  const g = mergeGeometries(parts).scale(KIT_FIT, KIT_FIT, KIT_FIT);
  for (const p of parts) p.dispose();
  return g;
}
// Two flat lamps side by side at the origin, facing +z (or -z when `back`), in metres.
function lampGeometry(back) {
  const lamp = (x) => new THREE.Shape([[x - 0.13, -0.06], [x + 0.13, -0.06], [x + 0.13, 0.06], [x - 0.13, 0.06]].map(([a, b]) => new THREE.Vector2(a, b)));
  const g = new THREE.ShapeGeometry([lamp(-LAMP_X), lamp(LAMP_X)]).scale(KIT_FIT, KIT_FIT, 1);
  return back ? g.rotateY(Math.PI) : g;
}
// The honk halo: one big white block across the front, shown only on the flash of a honking car.
const haloGeometry = () => new THREE.BoxGeometry(1.5 * KIT_FIT, 0.45 * KIT_FIT, 0.3 * KIT_FIT);

// Writes a Y rotation of `h`, uniform scale `s` and translation (x, y, z) into 16 floats at `o`.
function setPose(arr, o, x, y, z, h, s) {
  const c = Math.cos(h) * s, sn = Math.sin(h) * s;
  arr[o] = c; arr[o + 1] = 0; arr[o + 2] = -sn; arr[o + 3] = 0;
  arr[o + 4] = 0; arr[o + 5] = s; arr[o + 6] = 0; arr[o + 7] = 0;
  arr[o + 8] = sn; arr[o + 9] = 0; arr[o + 10] = c; arr[o + 11] = 0;
  arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1;
}

// tier: { count, lamps, types } from traffic.js trafficTier; kit: { cars } from car-kit.js. Meshes are made once; begin(traffic) points them at a trip's cars.
export function createTrafficLayer({ tier, kit }) {
  const group = new THREE.Group();
  group.visible = false;
  const max = tier.count;
  const bodyMat = kit.cars[0].getObjectByName('body').material; // every kit car samples the same colour map
  const lampMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const make = (geo, mat, { colour = false } = {}) => {
    const m = new THREE.InstancedMesh(geo, mat, max);
    m.frustumCulled = false; m.count = 0;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (colour) m.setColorAt(0, new THREE.Color(1, 1, 1)); // creates instanceColor
    group.add(m);
    return m;
  };
  const geos = kit.cars.slice(0, tier.types).map(carGeometry);
  const bodies = geos.map((geo) => { const m = make(geo, bodyMat); m.castShadow = tier.shadows; return m; });
  let heads = null, tails = null, halos = null;
  if (tier.lamps) {
    geos.push(lampGeometry(false), lampGeometry(true), haloGeometry());
    heads = make(geos.at(-3), lampMat, { colour: true }); tails = make(geos.at(-2), lampMat, { colour: true }); halos = make(geos.at(-1), lampMat, { colour: true });
    halos.instanceColor.array.fill(1); halos.instanceColor.needsUpdate = true;
  }
  const meshes = group.children.slice();
  const poses = newPoses(max);
  const types = new Uint8Array(max), slots = new Uint16Array(max), counts = new Uint16Array(bodies.length);
  let traffic = null, honkIdx = 0;

  return {
    group,
    drawCalls: meshes.length,
    get instances() { return counts.reduce((n, c) => n + c, 0); },
    // Starts a trip: sizes the meshes to the cars it has and gives each its seeded car type.
    begin(t) {
      traffic = t; honkIdx = 0; counts.fill(0);
      for (let i = 0; i < t.count; i++) { types[i] = carType(t.seed, i, bodies.length); slots[i] = counts[types[i]]++; }
      bodies.forEach((m, k) => { m.count = counts[k]; });
      for (const m of [heads, tails, halos]) if (m) m.count = t.count;
      group.visible = true;
    },
    // The page's call: the traffic for one trip (events from events.js tripEvents), with the tier's car count.
    startTrip(world, cellM, events) {
      this.begin(createTraffic(world, { seed: TRAFFIC_SEED, count: max, cellM, taxi: taxiOf(events) }));
    },
    stop() { traffic = null; group.visible = false; },
    // The cars at `tf` ticks into the trip. onHonk(h) is called at most once a frame, for the newest near miss within a tick of the clock. No allocation.
    update(tf, onHonk) {
      if (!traffic) return;
      traffic.posesAt(tf, poses);
      const n = traffic.count, s = CAR_SCALE;
      for (let i = 0; i < n; i++) setPose(bodies[types[i]].instanceMatrix.array, slots[i] * 16, poses.x[i], ROAD_Y, poses.z[i], poses.h[i], s);
      for (const m of bodies) m.instanceMatrix.needsUpdate = true;
      if (heads) {
        const ha = halos.instanceMatrix.array, hm = heads.instanceMatrix.array, tm = tails.instanceMatrix.array;
        const hc = heads.instanceColor.array, tc = tails.instanceColor.array;
        const still = !motionAllowed();
        for (let i = 0; i < n; i++) {
          const x = poses.x[i], z = poses.z[i], h = poses.h[i], sn = Math.sin(h), c = Math.cos(h), { head, tail: back } = LAMPS[types[i]];
          const hz = head[1] * KIT_FIT * s, tz = back[1] * KIT_FIT * s;
          setPose(hm, i * 16, x + sn * hz, ROAD_Y + head[0] * KIT_FIT * s, z + c * hz, h, s);
          setPose(tm, i * 16, x + sn * tz, ROAD_Y + back[0] * KIT_FIT * s, z + c * tz, h, s);
          const look = honkLook(poses.alarm[i], tf, still); // a honking car flashes its lamps and a halo
          hc[i * 3] = look.head; hc[i * 3 + 1] = look.head * 0.93; hc[i * 3 + 2] = look.head * 0.7;
          const tail = poses.braking[i] ? TAIL_BRAKE : TAIL_DIM;
          tc[i * 3] = tail; tc[i * 3 + 1] = tail * 0.06; tc[i * 3 + 2] = tail * 0.06;
          if (look.halo) ha.set(hm.subarray(i * 16, i * 16 + 16), i * 16); else ha.fill(0, i * 16, i * 16 + 16);
        }
        heads.instanceMatrix.needsUpdate = tails.instanceMatrix.needsUpdate = halos.instanceMatrix.needsUpdate = true;
        heads.instanceColor.needsUpdate = tails.instanceColor.needsUpdate = true;
      }
      if (onHonk) {
        const honks = traffic.nearMisses(), k = Math.floor(Math.max(0, tf));
        let fresh = null; // one horn a frame; a honk more than a tick behind the clock (a background tab) is dropped
        while (honkIdx < honks.length && honks[honkIdx].tick <= k) { const h = honks[honkIdx++]; if (k - h.tick <= 1) fresh = h; }
        if (fresh) onHonk(fresh);
      }
    },
    dispose() { for (const g of geos) g.dispose(); lampMat.dispose(); for (const m of meshes) m.dispose(); },
  };
}
