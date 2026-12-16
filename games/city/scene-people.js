// The people as Quaternius modular characters, drawn as instanced meshes: one InstancedMesh per character type and pose (walk frames, standing, jumping aside).
// The poses are baked static geometry from street-kit.js; each frame every drawn person goes into the mesh of its type and current pose, and a pose nobody is in is hidden and costs no draw.
// Draw calls: a type shows at most 3 meshes at once (its walk frame, standing, jumping); the same again in the shadow pass on desktop.
// Instances: the first `drawn` of the baked people (quality.js peopleDrawn). The rest are baked, just not drawn.
// Everything moves from the trip clock handed to update(t).
import * as THREE from '../../assets/vendor/three/three.module.min.js';
import { newPoses, walkFrame, fillHeadings, SURF_PARK, SURF_CROSS } from './people.js';
import { Y_CROSS, Y_WALK } from './street-model.js';
import { TAXI_SCALE } from './scene-taxi.js';

// Feet stand on the surface drawn under them: the raised sidewalk, the park, the zebra crossing. Y_PARK is the park height scene.js draws at.
export const Y_PARK = 0.4;
export const surfaceY = (code) => (code === SURF_CROSS ? Y_CROSS : code === SURF_PARK ? Y_PARK : Y_WALK);

// scene: the THREE scene. baked: people.js bakePeople. kit: street-kit.js people. Returns { count, drawCalls, update(t), dispose() }.
export function createPeopleLayer(scene, baked, { kit, drawn = baked.count, shadows = true, types = kit.types.length } = {}) {
  const n = Math.min(baked.count, drawn), frames = kit.types[0].walk.length, slots = frames + 2, idle = frames, jump = frames + 1;
  const perType = Math.ceil(n / types);
  const meshes = [];
  for (let k = 0; k < types; k++) {
    const { walk, idle: still, jump: hop } = kit.types[k];
    for (const geo of [...walk, still, hop]) {
      const mesh = new THREE.InstancedMesh(geo, kit.material, perType);
      mesh.castShadow = shadows; mesh.frustumCulled = false; mesh.visible = false; mesh.count = 0;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      meshes.push(mesh);
    }
  }
  scene.add(...meshes);
  const poses = newPoses(baked.count), a = newPoses(baked.count), b = newPoses(baked.count), yaw = new Float32Array(baked.count);
  const counts = new Uint16Array(meshes.length);
  const m = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(TAXI_SCALE, TAXI_SCALE, TAXI_SCALE), up = new THREE.Vector3(0, 1, 0);
  let shown = 0;

  return {
    count: n,
    get drawCalls() { return shown * (shadows ? 2 : 1); },
    update(t) {
      baked.fillPoses(t, poses);
      fillHeadings(baked, t, yaw, a, b);
      counts.fill(0);
      for (let i = 0; i < n; i++) {
        const type = i % types, slot = poses.y[i] > 0 ? jump : poses.walking[i] ? walkFrame(t, type, frames) : idle, k = type * slots + slot;
        meshes[k].setMatrixAt(counts[k]++, m.compose(pos.set(poses.x[i], surfaceY(poses.surface[i]) + poses.y[i] * TAXI_SCALE, poses.z[i]), q.setFromAxisAngle(up, yaw[i]), s));
      }
      shown = 0;
      meshes.forEach((mesh, k) => {
        mesh.count = counts[k]; mesh.visible = counts[k] > 0;
        if (mesh.visible) { mesh.instanceMatrix.needsUpdate = true; shown++; }
      });
    },
    dispose() {
      scene.remove(...meshes);
      for (const mesh of meshes) mesh.dispose();
    },
  };
}
