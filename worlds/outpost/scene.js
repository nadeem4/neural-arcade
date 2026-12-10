import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { canvasTex, M3, put, BOX, CYL, dusk, duskEnv, kitMaterials, groundTiles } from './bits.js';
import { makeRobot, cartShapes } from './robot-view.js';
import { yardXZ, fit, bodiesOf } from './board.js';
import { R, FELL, PAD, DRAG } from './robot.js';
import { mulberry32 } from '../../engine/rng.js';
import { STATIONS, GROUND, LAMP, CRATE_MODEL, CART_MODEL, modelsOf } from './stations.js';

const KIT = new URL('./art/kit/', import.meta.url);
const LAB_FLOOR = '#060a14', LAB_LINE = '#3aa0ff', LAB_CELLS = [12, 5], LAB_SUN = [0x9bbcff, 2.2];
const SCALE = 4, CRATE = 1.8, TAN = Math.tan(34 * Math.PI / 360), DUST = 28, SENSOR_STOP = 2, BEACON_LESSON = 7, CAMERA_LESSON = 27, CART_LESSON = 28;

// The drop pad scene of the outpost and the camera that frames the robot in the part of the box the stage leaves clear.
// makeScene(stop, lesson) starts loading the stop's models and the atlas (`files`); `build(values)` places them once all are in.
export function makeScene(stop, lesson) {
  const loader = new GLTFLoader();
  const files = [...[...modelsOf(stop), ...(lesson === CART_LESSON ? [CART_MODEL] : [])].map(n => loader.loadAsync(new URL(`${n}.glb`, KIT).href)), new THREE.TextureLoader().loadAsync(new URL('atlas.png', KIT).href)];
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .1, 600);
  const rnd = mulberry32(11);
  scene.fog = new THREE.Fog(0x4a2238, 30, 85);

  const { glowTex, sun } = dusk(scene, rnd, { stars: [.05, 1.4], moon: [-120, 95, -300, 80], hemi: .95,
    sun: { at: [-11, 8, 7], to: [0, 0, -3], radius: 3, camera: { left: -16, right: 16, top: 12, bottom: -10, near: 1, far: 50 } }, rim: { at: [8, 5, -9], k: 1.4 } });

  const lamps = [], spin = [], crates = new THREE.Group();
  let crateMesh, crateMat, crateKey = '';
  crates.visible = false; scene.add(crates);
  const build = values => {
    const atlas = values.at(-1), models = Object.fromEntries(modelsOf(stop).map((n, i) => [n, values[i]]));
    atlas.colorSpace = THREE.SRGBColorSpace; atlas.flipY = false;
    const { kitMat, landMat } = kitMaterials(atlas);
    crateMesh = models[CRATE_MODEL].scene.getObjectByProperty('isMesh', true); crateMat = kitMat;
    if (lesson === CART_LESSON) { cart = cartShapes(values[modelsOf(stop).length].scene, kitMat); cart.visible = false; scene.add(cart); }
    const at = new THREE.Matrix4(), tiles = [];
    for (let i = -5; i <= 5; i++) for (let j = -6; j <= 1; j++) tiles.push(at.clone().makeScale(SCALE, SCALE, SCALE).setPosition(i * 8, 0, j * 8));
    groundTiles(scene, models[GROUND].scene, tiles, landMat);
    const place = (name, x, y, z, turn = 0, k = SCALE) => {
      const o = models[name].scene.clone(true);
      o.traverse(m => { if (m.isMesh) { m.material = kitMat; m.castShadow = m.receiveShadow = true; } });
      o.position.set(x, y, z); o.rotation.y = turn; o.scale.setScalar(k);
      scene.add(o);
      return o;
    };
    const { models: list, lamps: lights } = STATIONS[stop];
    for (const [name, x, y, z, turn, k] of list) {
      const o = place(name, x, y, z, turn, k);
      const fan = o.getObjectByName(`${name}_fan`);
      if (fan) spin.push(fan);
    }
    for (const [x, z, color = 0xffc078] of lights) {
      place(LAMP, x, 0, z);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      halo.position.set(x, 3.6, z); halo.scale.setScalar(7);
      scene.add(halo); lamps.push(halo);
    }
  };

  const strip = canvasTex(1280, 460, (g, w, h) => {
    g.fillStyle = '#5d5560'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .08})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 1 + rnd() * 2); }
    for (const x0 of [0, w - 70]) {
      g.save(); g.beginPath(); g.rect(x0, 0, 70, h); g.clip(); g.fillStyle = '#f2c230'; g.fillRect(x0, 0, 70, h); g.fillStyle = '#15181d';
      for (let y = -80; y < h + 80; y += 56) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 70, y + 46); g.lineTo(x0 + 70, y + 74); g.lineTo(x0, y + 28); g.fill(); }
      g.restore();
    }
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 30px monospace'; g.textAlign = 'center';
    for (let i = -5; i <= 5; i++) { const x = w / 2 + i * (w - 140) / 12 * 1.2; g.fillRect(x - 2, h - 70, 4, i % 2 ? 26 : 44); if (i % 2 === 0) g.fillText(`${i / 2} m`, x, h - 84); }
    g.setLineDash([36, 28]); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 5; g.beginPath(); g.moveTo(90, h / 2); g.lineTo(w - 90, h / 2); g.stroke();
  });
  const ramp = new THREE.Group();
  put(ramp, BOX(PAD * 2 + .3, .6, 2.4), M3(0x2e2a33, .9), 0, -.29, 0);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(PAD * 2 + .3, 2.4), M3(0xffffff, .8, 0, { map: strip }));
  top.rotation.x = -Math.PI / 2; top.position.y = .022; top.receiveShadow = true;
  ramp.add(top); scene.add(ramp);

  const dustFloor = new THREE.Mesh(new THREE.PlaneGeometry(PAD * 2 + .3, 2.4), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, fog: false,
    map: canvasTex(640, 230, (g, w, h) => {
      g.fillStyle = 'rgba(214,160,120,.42)'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${200 + rnd() * 40},${140 + rnd() * 40},${100 + rnd() * 30},${.15 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 1 + rnd() * 3); }
    }),
  }));
  dustFloor.rotation.x = -Math.PI / 2; dustFloor.position.y = .03; dustFloor.visible = false;
  ramp.add(dustFloor);
  const flagM = M3(0xffcf5a, .4, 0, { emissive: 0xffcf5a, emissiveIntensity: 1.2 });
  const flag = new THREE.Group();
  flag.visible = false; ramp.add(flag);
  put(flag, CYL(.025, .025, 2.3, 10), M3(0xb4bdc9, .28, .9), 0, 1.15, -.95);
  put(flag, BOX(.42, .26, .02), flagM, .21, 2.14, -.95);
  put(flag, BOX(.06, .012, 2.2), flagM, 0, .03, 0);

  // The lab's floor, built on the first lab scene: a near-black slab with one blue grid, unlit so it glows, and a blue rim under it.
  let labFloor = null;
  const buildLab = () => {
    labFloor = new THREE.Group(); scene.add(labFloor);
    const grid = canvasTex(1200, 500, (g, w, h) => {
      g.fillStyle = LAB_FLOOR; g.fillRect(0, 0, w, h);
      g.strokeStyle = LAB_LINE; g.lineWidth = 3; g.beginPath();
      for (let i = 0; i <= LAB_CELLS[0]; i++) { g.moveTo(i * w / LAB_CELLS[0], 0); g.lineTo(i * w / LAB_CELLS[0], h); }
      for (let i = 0; i <= LAB_CELLS[1]; i++) { g.moveTo(0, i * h / LAB_CELLS[1]); g.lineTo(w, i * h / LAB_CELLS[1]); }
      g.stroke();
    });
    for (const [w, d, y, mat] of [[PAD * 2 + .5, 2.6, .01, new THREE.MeshBasicMaterial({ color: LAB_LINE, fog: false, toneMapped: false })], [PAD * 2 + .3, 2.4, .022, new THREE.MeshBasicMaterial({ map: grid, fog: false, toneMapped: false })]]) {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
      plane.rotation.x = -Math.PI / 2; plane.position.y = y;
      labFloor.add(plane);
    }
  };
  const yardSun = [sun.color.clone(), sun.intensity];

  const robot = makeRobot({ sensors: stop >= SENSOR_STOP, beacon: lesson >= BEACON_LESSON, camera: lesson >= CAMERA_LESSON });
  scene.add(robot.group);
  const aim = new THREE.Vector3(1, 0, 0);
  let aimX = 1, aimLen = 1;
  const arrow = new THREE.ArrowHelper(aim, new THREE.Vector3(0, .06, .95), 1, 0xffcf5a, .22, .16);
  scene.add(arrow);

  const dustPos = new Float32Array(DUST * 3), dustVel = [], dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustM = new THREE.PointsMaterial({ color: 0xe0b8a0, size: .11, transparent: true, opacity: 0, depthWrite: false });
  scene.add(new THREE.Points(dustGeo, dustM));
  let dustLife = 0;
  const puff = (x, y) => {
    dustLife = 1;
    for (let i = 0; i < DUST; i++) { dustPos.set([x + (rnd() - .5) * .5, y + .1, (rnd() - .5) * .6], i * 3); dustVel[i] = [(rnd() - .5) * 1.6, .5 + rnd() * 1.3, (rnd() - .5) * 1.6]; }
  };

  const topCam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 60);
  topCam.up.set(0, 0, -1);
  let cart = null, yard = null, slab = null, rig = null, board = false, labLook = false, at = { x: 0, y: 0, h: 0 };

  let renderer, W = 1, H = 1, pad = { t: 0, b: 0, r: 0 }, rising = false, down = false, camX = 0, camY = 0;
  const area = () => ({ x: 0, y: pad.t, w: Math.max(160, W - pad.r), h: Math.max(140, H - pad.t - pad.b) });
  const floors = () => { ramp.visible = !board && !labLook; if (labLook && !labFloor) buildLab(); if (labFloor) labFloor.visible = !board && labLook; };
  const vis = { x: 0, y: 0, th: 0 }, frame = { d: 9, ox: 0, oy: 0 };
  return {
    files, build, area,
    // The yard of a lesson with a board: a slab of `[W, H]` metres seen straight down while setBoard(true) holds. top(x, y, heading) puts the robot on it in map metres.
    setYard(size) {
      yard = size;
      const [W, H] = size, [x, z] = yardXZ(W / 2, H / 2, size);
      const tex = canvasTex(W * 100, H * 100, (g, w, h) => {
        g.fillStyle = '#241c33'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; g.beginPath();
        for (let i = 0; i <= W; i++) { g.moveTo(i * 100, 0); g.lineTo(i * 100, h); }
        for (let i = 0; i <= H; i++) { g.moveTo(0, i * 100); g.lineTo(w, i * 100); }
        g.stroke();
      });
      slab = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      slab.rotation.x = -Math.PI / 2; slab.position.set(x, .04, z); slab.visible = false;
      scene.add(slab);
    },
    // The arm's side view (arm-view.js) in place of the yard: while setBoard(true) holds, the robot and the ramp are hidden and the arm is drawn.
    setArm(arm) { rig = arm; scene.add(arm.group); arm.group.visible = false; },
    setBoard(on) {
      board = !!(on && (slab || rig));
      if (slab) slab.visible = board;
      if (rig) rig.group.visible = board;
      robot.group.visible = !(board && rig);
      floors(); crates.visible = board;
      robot.group.position.set(0, 0, 0); robot.group.rotation.y = 0;
      if (cart) cart.visible = false;
    },
    onBoard: () => board,
    // Crates on the board, one instanced mesh of the kit's packed cargo box, at map metres [x, y]; the mesh is rebuilt only when the list changes.
    blocks(cells) {
      const key = cells.join(';');
      if (key === crateKey) return;
      crateKey = key;
      for (const m of crates.children) m.dispose();
      crates.clear();
      if (!cells.length) return;
      const im = new THREE.InstancedMesh(crateMesh.geometry, crateMat, cells.length), m4 = new THREE.Matrix4();
      cells.forEach(([x, y], i) => { const [px, pz] = yardXZ(x, y, yard); im.setMatrixAt(i, m4.makeScale(CRATE, CRATE, CRATE).setPosition(px, .04, pz)); });
      im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
      crates.add(im);
    },
    // top() with no point takes the robot off the board, for a scene that draws something else on it.
    top(x, y, h, body = 'robot') { at = x == null ? null : { x, y, h, body }; },
    attach(gl) {
      // The temple's phone tier, so both series run alike on one phone.
      const shadows = innerWidth >= 861;
      renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, shadows ? 2 : 1.5));
      renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
      sun.shadow.mapSize.setScalar(2048);
      duskEnv(scene, renderer);
    },
    resize(gl) {
      W = gl.clientWidth || 1; H = gl.clientHeight || 1;
      renderer.setSize(W, H, false);
      cam.aspect = W / H; cam.updateProjectionMatrix();
      return { W, H };
    },
    show(sim) {
      labLook = sim.look === 'lab';
      floors();
      sun.color.set(labLook ? LAB_SUN[0] : yardSun[0]); sun.intensity = labLook ? LAB_SUN[1] : yardSun[1];
      if (labLook) return;
      dustFloor.visible = sim.drag > DRAG; ramp.rotation.z = sim.slope * Math.PI / 180;
    },
    flag(x) { flag.visible = x != null; if (x != null) flag.position.x = x; },
    setPad: (t, b, r) => { pad = { t, b, r }; },
    box: () => ({ W, H, pad }),
    lift() { rising = Math.abs(vis.th) > .5; },
    draw(sim, { now, el, glow, force }) {
      const s = sim.s, { p } = sim.pose(1), wx = p[0];
      if (rising) { vis.x += (wx - vis.x) * .14; vis.th += (s.th - vis.th) * .14; if (Math.abs(vis.th - s.th) < .02) rising = false; } else { vis.x = wx; vis.th = s.th; }
      vis.y = p[2] - R;
      const lean = Math.abs(vis.th), fallen = lean > FELL;
      robot.draw(sim, { th: vis.th, fallen, glow, now, el, ease: rising ? .14 : 0 });
      if (lean > 1.36 && !down) puff(vis.x + Math.sign(vis.th) * 1.35, vis.y);
      down = lean > 1.36;
      if (dustLife > 0) {
        dustLife -= el * 1.3;
        for (let i = 0; i < DUST; i++) {
          const v = dustVel[i];
          v[1] -= 2.2 * el; dustPos[i * 3] += v[0] * el; dustPos[i * 3 + 1] = Math.max(.05, dustPos[i * 3 + 1] + v[1] * el); dustPos[i * 3 + 2] += v[2] * el;
        }
        dustGeo.attributes.position.needsUpdate = true; dustM.opacity = Math.max(0, dustLife) * .7;
      }
      arrow.visible = Math.abs(force) > .2 && !fallen;
      if (arrow.visible) {
        arrow.position.set(vis.x, vis.y + .06, .95);
        const x = Math.sign(force), len = .4 + Math.min(1.1, Math.abs(force) * .25);
        if (x !== aimX) arrow.setDirection(aim.set(aimX = x, 0, 0));
        if (len !== aimLen) arrow.setLength(aimLen = len, .22, .16);
      }
      for (const l of lamps) l.material.opacity = .8 + Math.sin(now / 900 + l.position.x) * .12;
      for (const f of spin) f.rotation.z += el * 2.2;

      if (board && rig) {
        rig.look(W, H, area());
        renderer.render(scene, rig.cam);
        return;
      }
      if (board) {
        const [cx, cz] = yardXZ(yard[0] / 2, yard[1] / 2, yard), f = fit(area(), yard);
        const shown = bodiesOf(at);
        robot.group.visible = shown.robot;
        if (cart) cart.visible = shown.cart;
        const hx = cx - (f.ox + f.s * yard[0] / 2 - W / 2) / f.s, hz = cz - (f.oy + f.s * yard[1] / 2 - H / 2) / f.s;
        if (at) { const [px, pz] = yardXZ(at.x, at.y, yard), body = shown.cart ? cart : robot.group; body.position.set(px, 0, pz); body.rotation.y = at.h; }
        topCam.left = -W / f.s / 2; topCam.right = W / f.s / 2; topCam.top = H / f.s / 2; topCam.bottom = -H / f.s / 2;
        topCam.updateProjectionMatrix(); topCam.position.set(hx, 20, hz); topCam.lookAt(hx, 0, hz);
        renderer.render(scene, topCam);
        return;
      }
      const phone = W < 700, cw = Math.max(160, W - pad.r), ch = Math.max(140, H - pad.t - pad.b);
      const ppu = Math.min(ch / (down ? 3.1 : 2.5), cw / (phone ? (down ? 4.2 : 2.7) : 5));
      const d = Math.max(4.5, Math.min(20, H / (2 * ppu * TAN)));
      frame.d += (d - frame.d) * .1; frame.ox += (W / 2 - cw / 2 - frame.ox) * .1; frame.oy += (H / 2 - (pad.t + ch / 2) - frame.oy) * .1;
      camX += ((phone ? vis.x : vis.x * .5) - camX) * .08; camY += (vis.y - camY) * .08;
      cam.position.set(camX + frame.d * .3, camY + .9 + frame.d * .13, frame.d * .945); cam.lookAt(camX, camY + .85, 0);
      cam.setViewOffset(W, H, frame.ox, frame.oy, W, H);
      renderer.render(scene, cam);
    },
  };
}
