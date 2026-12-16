import { readFileSync } from 'node:fs';
import * as THREE from '../assets/vendor/three/three.module.min.js';

// The JSON chunk of a glb in games/city/art/.
export function glbJson(name) {
  const b = readFileSync(new URL(`../games/city/art/${name}.glb`, import.meta.url));
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
}

// A stand-in for loadCarKit(): five cars with the kit's node names, boxes for geometry and one shared textured material.
export function fakeKit() {
  const material = new THREE.MeshStandardMaterial();
  material.map = new THREE.Texture();
  const car = (wheelZ) => {
    const g = new THREE.Group();
    const add = (name, geo, x, y, z) => { const m = new THREE.Mesh(geo, material); m.name = name; m.position.set(x, y, z); g.add(m); };
    add('body', new THREE.BoxGeometry(1.5, 1.35, 2.75), 0, 0.15, 0);
    for (const [side, x] of [['left', 0.3], ['right', -0.3]]) for (const [end, z] of [['front', wheelZ], ['back', -wheelZ]]) add(`wheel-${end}-${side}`, new THREE.BoxGeometry(0.35, 0.6, 0.6), x, 0.3, z);
    return g;
  };
  return { taxi: car(0.76), cars: [0.66, 0.56, 0.76, 0.81].map(car) };
}

// A stand-in for loadStreetKit().people: four character types of box geometries, six walk frames each.
export function fakePeopleKit() {
  const box = () => new THREE.BoxGeometry(0.5, 1.7, 0.3);
  return { types: Array.from({ length: 4 }, () => ({ walk: Array.from({ length: 6 }, box), idle: box(), jump: box() })), material: new THREE.MeshStandardMaterial() };
}

// scene-taxi.js draws its shadow texture on a canvas.
export const fakeDocument = {
  createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }),
};
