import * as THREE from 'three';
import { L1, L2, REACH, frame } from './arm.js';
import { M3 } from './bits.js';

const RIG_Y = 12, BAR = .02;
const GOLD = 0xffcf5a;

// The arm seen from the side, built once for a lesson that asks for it: two links and three joints, the shelf under the shoulder, the reach ring, the bolt's ring, and two half-transparent copies of the arm for the two answers. It hangs high above the scene behind a dark panel, and an orthographic camera looks at it along z with the shoulder where `frame(area)` puts it, so a tap and a drawn point agree.
export function makeArm() {
  const group = new THREE.Group();
  group.position.y = RIG_Y;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 20);
  cam.position.set(0, RIG_Y, 5);

  const bars = [L1, L2].map(len => new THREE.CapsuleGeometry(BAR, len, 4, 12)), ball = new THREE.SphereGeometry(1, 16, 12);
  const limb = (link, joint, z) => {
    const l1 = new THREE.Group(), l2 = new THREE.Group(), root = new THREE.Group();
    l2.position.x = L1; l1.add(l2); root.add(l1); root.position.z = z;
    [l1, l2].forEach((parent, i) => {
      const m = new THREE.Mesh(bars[i], link);
      m.rotation.z = Math.PI / 2; m.position.x = [L1, L2][i] / 2; parent.add(m);
    });
    for (const [parent, x, r] of [[l1, 0, .03], [l2, 0, .028], [l2, L2, .022]]) {
      const m = new THREE.Mesh(ball, joint);
      m.position.x = x; m.scale.setScalar(r); parent.add(m);
    }
    group.add(root);
    return { root, l1, l2 };
  };
  const solid = limb(M3(0x6b5a86, .6), M3(GOLD, .4, 0, { emissive: GOLD, emissiveIntensity: .5 }), .02);
  const ghostMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .5, depthWrite: false });
  const ghosts = [limb(ghostMat(0x6b5a86), ghostMat(GOLD), 0), limb(ghostMat(0x6b5a86), ghostMat(GOLD), 0)];
  for (const g of ghosts) g.root.visible = false;

  const flat = (geo, color, x, y, z, opacity = 1) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide }));
    m.position.set(x, y, z); group.add(m);
    return m;
  };
  flat(new THREE.PlaneGeometry(14, 14), 0x241c33, 0, 0, -.4);
  flat(new THREE.RingGeometry(REACH - .003, REACH + .003, 96), 0xb9aecb, 0, 0, -.05, .5);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(.95, .1, .2), M3(0x2e2a33, .9));
  shelf.position.set(.325, -.05, -.12); group.add(shelf);
  const bolt = flat(new THREE.RingGeometry(.84, 1, 48), GOLD, 0, 0, .04);
  bolt.add(new THREE.Mesh(new THREE.CircleGeometry(.14, 16), bolt.material));

  return {
    group, cam,
    look(W, H, area) {
      const { k, ox, oy } = frame(area);
      Object.assign(cam, { left: -ox / k, right: (W - ox) / k, top: oy / k, bottom: -(H - oy) / k });
      cam.updateProjectionMatrix(); cam.lookAt(0, RIG_Y, 0);
    },
    set({ a, b, bolt: p, ghost }) {
      solid.l1.rotation.z = a; solid.l2.rotation.z = b;
      bolt.position.set(p.x, p.y, .04); bolt.scale.setScalar(p.tol);
      ghosts.forEach((g, i) => {
        g.root.visible = !!ghost;
        if (ghost) { const q = ghost[i]; g.l1.rotation.z = q.a; g.l2.rotation.z = q.b; }
      });
    },
  };
}
