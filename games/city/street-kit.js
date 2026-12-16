// Loads the Quaternius Ultimate Modular characters (people, art/people) and the Kenney City Kit (Roads) props (props, art/props), both CC0, licences beside them.
// Browser glue: it needs the page's import map for three. three.js r160 cannot instance a skinned mesh, so each character's walk, idle and jump
// are skinned on the CPU once, here, into plain geometry: one frame is one geometry, drawn as one InstancedMesh (scene-people.js).
import * as THREE from '../../assets/vendor/three/three.module.min.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ENV_INTENSITY } from './scene-look.js';

export const PERSON_FILES = ['woman-casual', 'man-hoodie', 'woman-suit', 'man-suit'];
export const PROP_FILES = ['dumpster', 'construction-cone', 'construction-barrier'];
export const PERSON_M = 1.7;
const JUMP = { clip: 'Run_Back', at: 0.25 }; // the step back the people take when the taxi comes at them
const WALK_FRAMES = 6;
const PROP_M = { dumpster: 2, 'construction-cone': 0.7, 'construction-barrier': 1.4 }; // the longest side of each, in metres

const url = (dir, n) => new URL(`./art/${dir}/${n}.glb`, import.meta.url).href;
function firstMap(root) { let map = null; root.traverse((o) => { if (!map && o.isMesh) map = o.material.map; }); return map; }
const material = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.9, envMapIntensity: ENV_INTENSITY });

// The character posed by `clip` at `time`, as one geometry in the glTF's own units (feet near y = 0), colours in its vertex colours.
function pose(gltf, mixer, skin, clip, time) {
  skin.skeleton.pose();
  mixer.stopAllAction(); mixer.clipAction(clip).play(); mixer.setTime(time);
  gltf.scene.updateMatrixWorld(true);
  skin.skeleton.update();
  const v = new THREE.Vector3(), src = skin.geometry.attributes.position, out = new Float32Array(src.count * 3);
  for (let i = 0; i < src.count; i++) { skin.applyBoneTransform(i, v.fromBufferAttribute(src, i)); v.applyMatrix4(skin.matrixWorld).toArray(out, i * 3); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(out, 3)); geo.setAttribute('color', skin.geometry.attributes.color); geo.setIndex(skin.geometry.index.clone());
  return geo;
}

// { types: [{ walk: [geometry x WALK_FRAMES], idle, jump }], material, dispose() }: every geometry in metres, PERSON_M tall, feet on y = 0.
async function loadPeople(loader) {
  const gltfs = await Promise.all(PERSON_FILES.map((n) => loader.loadAsync(url('people', n))));
  const types = gltfs.map((gltf) => {
    let skin; gltf.scene.traverse((o) => { if (o.isSkinnedMesh) skin = o; });
    const mixer = new THREE.AnimationMixer(gltf.scene), clip = (name) => gltf.animations.find((a) => a.name === name);
    const at = (name, k) => pose(gltf, mixer, skin, clip(name), clip(name).duration * k);
    const idle = at('Idle', 0), walk = Array.from({ length: WALK_FRAMES }, (_, i) => at('Walk', i / WALK_FRAMES)), jump = at(JUMP.clip, JUMP.at);
    idle.computeBoundingBox();
    const { min, max } = idle.boundingBox, s = PERSON_M / (max.y - min.y);
    for (const g of [idle, jump, ...walk]) { g.scale(s, s, s); g.translate(0, -min.y * s, 0); g.computeVertexNormals(); }
    return { walk, idle, jump };
  });
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: ENV_INTENSITY });
  return { types, material: mat, dispose() { for (const t of types) for (const g of [...t.walk, t.idle, t.jump]) g.dispose(); mat.dispose(); } };
}

// { geometries: { [file]: geometry }, material, dispose() }: each prop one merged geometry, its longest side as PROP_M says, centred, on y = 0.
async function loadProps(loader) {
  const gltfs = await Promise.all(PROP_FILES.map((n) => loader.loadAsync(url('props', n))));
  const geometries = {};
  gltfs.forEach((gltf, k) => {
    gltf.scene.updateMatrixWorld(true);
    const parts = []; gltf.scene.traverse((o) => { if (o.isMesh) parts.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); });
    const geo = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox, s = PROP_M[PROP_FILES[k]] / Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
    geometries[PROP_FILES[k]] = geo.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2).scale(s, s, s);
  });
  const mat = material(firstMap(gltfs[0].scene));
  return { geometries, material: mat, dispose() { for (const g of Object.values(geometries)) g.dispose(); mat.map.dispose(); mat.dispose(); } };
}

// { people, props } fetched once each; reject and the page falls back to its message.
export async function loadStreetKit() {
  const loader = new GLTFLoader();
  const [people, props] = await Promise.all([loadPeople(loader), loadProps(loader)]);
  return { people, props };
}
