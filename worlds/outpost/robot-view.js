import * as THREE from 'three';
import { M3, put, BOX, CYL, rbox } from './bits.js';
import { R, TORSO, HEAD_Y } from './robot.js';

const GOLD = new THREE.Color(0xffcf5a), EMBER = new THREE.Color(0xff5a3a);
const tp = new THREE.Vector3(), tq = new THREE.Quaternion(), eyeC = new THREE.Color();

// The cart of lesson 28: the kit's truck, a metre long, standing on the floor with its middle at the origin and its front toward +x like the robot's, in the material it is given. The model is cloned, so the station that places the same truck is untouched.
// The kit's truck is modelled along z; a quarter turn puts its length along x.
const CART_YAW = Math.PI / 2;
export function cartShapes(truck, mat) {
  const cart = truck.clone(true), box = new THREE.Box3().setFromObject(cart), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), k = 1 / Math.max(size.x, size.z);
  cart.traverse(m => { if (m.isMesh) m.material = mat; });
  const holder = new THREE.Group();
  cart.position.set(-mid.x, -box.min.y, -mid.z);
  holder.add(cart); holder.scale.setScalar(k);
  holder.rotation.y = CART_YAW;
  const out = new THREE.Group();
  out.add(holder);
  return out;
}

// The robot: the wheels sit on the axle and everything else leans on the pivot. `draw` poses it from a MuJoCo sim. `sensors` adds the two tilt sensors from the sensor mast on, `beacon` the range sensor's dish on the head from lesson 7 on, and `camera` the camera pod on the head from lesson 27 on (returned as `eye`, so the map can show it only once the lesson is done).
export function makeRobot({ sensors = false, beacon = false, camera = false } = {}) {
  const shell = M3(0xf2ead8, .42, .05), dark = M3(0x1a1e25, .55, .35), rubber = M3(0x0d0f13, .95), steel = M3(0xb4bdc9, .28, .9), accent = M3(0xe2531a, .45, .1);
  const visor = M3(0x04060a, .06, .7, { envMapIntensity: 1.6 });
  const eyeM = M3(0xffcf5a, .4, 0, { emissive: 0xffcf5a, emissiveIntensity: 2.4 }), ringM = M3(0x58a6ff, .4, 0, { emissive: 0x58a6ff, emissiveIntensity: .1 }), tipM = M3(0xff8a20, .4, 0, { emissive: 0xff8a20, emissiveIntensity: 2 }), tiltM = M3(0x58a6ff, .4, 0, { emissive: 0x58a6ff, emissiveIntensity: .1 });
  const group = new THREE.Group(), pivot = new THREE.Group(), head = new THREE.Group(), antenna = new THREE.Group(), wheels = [], eyes = [];
  group.add(pivot);
  for (const z of [-.37, .37]) {
    const w = new THREE.Group();
    w.position.z = z; group.add(w); wheels.push(w);
    put(w, new THREE.TorusGeometry(R - .065, .065, 14, 36), rubber);
    put(w, CYL(R - .11, R - .11, .08, 28), steel).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) put(w, BOX((R - .1) * 2, .04, .1), accent).rotation.z = i * Math.PI / 3;
    put(w, CYL(.055, .055, .13, 16), dark).rotation.x = Math.PI / 2;
  }
  put(pivot, new THREE.CapsuleGeometry(.12, .46, 6, 16), dark).rotation.x = Math.PI / 2;
  put(pivot, CYL(.1, .14, .46), shell, 0, .3, 0);
  put(pivot, new THREE.TorusGeometry(.135, .022, 10, 28), accent, 0, .13, 0).rotation.x = Math.PI / 2;
  const ty = TORSO.y, top = ty + TORSO.h / 2;
  put(pivot, rbox(.36, TORSO.h, .52, .11), shell, 0, ty, 0);
  put(pivot, rbox(.375, .07, .535, .03, .012), accent, 0, ty - TORSO.h / 2 + .08, 0);
  put(pivot, rbox(.15, .5, .36, .05), dark, -.24, ty, 0);
  for (const d of [-.1, 0, .1]) put(pivot, BOX(.012, .03, .22), steel, -.318, ty + d, 0);
  put(pivot, CYL(.075, .075, .012, 28), visor, .182, ty + .09, 0).rotation.z = Math.PI / 2;
  put(pivot, new THREE.TorusGeometry(.075, .016, 10, 32), ringM, .186, ty + .09, 0).rotation.y = Math.PI / 2;
  for (const z of [-.275, .275]) {
    put(pivot, CYL(.075, .075, .05, 24), dark, 0, top - .12, z).rotation.x = Math.PI / 2;
    put(pivot, new THREE.TorusGeometry(.075, .012, 8, 24), steel, 0, top - .12, z + Math.sign(z) * .026);
  }
  if (sensors) for (const z of [-.14, .14]) put(pivot, rbox(.14, .05, .11, .02, .008), tiltM, .03, top + .025, z);
  put(pivot, CYL(.045, .055, HEAD_Y - .15 - top, 16), steel, 0, (top + HEAD_Y - .15) / 2, 0);
  head.position.y = HEAD_Y - .15; pivot.add(head);
  put(head, rbox(.36, .27, .48, .11), shell, 0, .15, 0);
  put(head, rbox(.05, .17, .4, .05, .012), visor, .165, .15, 0);
  for (const z of [-.1, .1]) eyes.push(put(head, rbox(.02, .075, .075, .03, .008), eyeM, .192, .155, z));
  for (const z of [-.25, .25]) put(head, CYL(.055, .055, .03, 20), accent, 0, .15, z).rotation.x = Math.PI / 2;
  antenna.position.set(-.09, .285, .13); head.add(antenna);
  put(antenna, CYL(.007, .009, .3, 8), steel, 0, .15, 0);
  put(antenna, new THREE.SphereGeometry(.03, 14, 10), tipM, 0, .31, 0);
  if (beacon) {
    const dish = new THREE.Group();
    dish.position.set(-.09, .285, -.13); dish.rotation.z = -.5; head.add(dish);
    put(dish, CYL(.012, .012, .08, 8), steel, 0, .04, 0);
    put(dish, CYL(.11, .035, .045, 20), steel, 0, .1, 0);
    put(dish, new THREE.SphereGeometry(.022, 12, 8), tipM, 0, .14, 0);
  }
  const eye = new THREE.Group();
  if (camera) {
    eye.position.set(.1, .33, -.1); head.add(eye);
    put(eye, rbox(.16, .1, .12, .03, .012), dark);
    put(eye, CYL(.04, .04, .05, 16), visor, .09, 0, 0).rotation.z = Math.PI / 2;
    put(eye, new THREE.TorusGeometry(.04, .01, 8, 20), M3(0x58a6ff, .4, 0, { emissive: 0x58a6ff, emissiveIntensity: 2 }), .116, 0, 0).rotation.y = Math.PI / 2;
  }

  let ant = 0, antV = 0;
  return {
    group, pivot, head, eye,
    // sim.pose(1) is the chassis and 2 and 3 the wheels; `ease` moves the parts part of the way to the pose (the robot standing up again).
    draw(sim, { th, fallen, glow, now, el, ease }) {
      const s = sim.s;
      [pivot, wheels[0], wheels[1]].forEach((o, i) => {
        const { p, q } = sim.pose(i + 1);
        tp.set(p[0], p[2], -p[1]); tq.set(q[1], q[3], -q[2], q[0]);
        if (ease) { o.position.lerp(tp, ease); o.quaternion.slerp(tq, ease); } else { o.position.copy(tp); o.quaternion.copy(tq); }
      });
      head.rotation.z = fallen ? 0 : th * .65;
      const target = Math.max(-.9, Math.min(.9, s.v * .35 + s.w * .25));
      antV += ((target - ant) * 120 - antV * 9) * el; ant += antV * el; antenna.rotation.z = ant;
      const blink = (now % 3400) < 110 ? .12 : 1, alarm = Math.min(1, Math.max(0, (Math.abs(th) - .12) / .4));
      for (const e of eyes) e.scale.set(1, fallen ? .16 : blink * (1 + alarm * .45), fallen ? 1.3 : 1);
      eyeC.copy(GOLD).lerp(EMBER, fallen ? 1 : alarm); eyeM.color.copy(eyeC); eyeM.emissive.copy(eyeC);
      ringM.emissiveIntensity = tiltM.emissiveIntensity = glow ? 2.2 + Math.sin(now / 160) * .5 : .1;
    },
  };
}
