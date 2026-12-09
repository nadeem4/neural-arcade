import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TextureLoader } from 'three';
import { canvasTex, M3, put, BOX, CYL, rbox } from '../bits.js';
import { makeRobot } from '../robot-view.js';
import { R } from '../robot.js';
import { mulberry32 } from '../../../engine/rng.js';
import { full } from '../../../assets/world-map/card.js';
import { ROUTE, VIEWS, leg, wears } from './layout.js';
import { SITE, LAMPS, NAMES, TILE, COLS, ROWS, X0, Z0, MESA, groundY } from './site.js';

const KIT = new URL('../art/kit/', import.meta.url);
const WIDE = 861, S = 4, RS = 1.9, SPEED = 16, PIN_UP = [5, 5, 12, 5, 2, 5, 5, 5, 9];
// How far above a station its pin floats, in metres. On a phone the overview lifts the sensor mast clear of the workshop in front of it.
const OVER_UP = { 2: 24, 4: -2 };
const GOLD = 0xffcf5a, NOW = 0xff6a2a, LOCK = 0x6a7cc8;
// The files a loading bar counts: this module with three, each kit model and the atlas.
export const LOAD_TOTAL = 1 + NAMES.length + 1;

const glow = (color, k = 1.6) => M3(color, .4, 0, { emissive: color, emissiveIntensity: k });
const turn = (d, to) => Math.atan2(Math.sin(to - d), Math.cos(to - d));

// The outpost: the island from feature 38's kit, the lit path and the robot at rest. `calm` is reduced motion. `onFrame(pins)` gets each station's pin place in map mode, and `onFps` the frames of the last second.
export async function createScene(canvas, { calm, onFrame, onFps, onLoad = () => {} }) {
  const loader = new GLTFLoader();
  const tick = f => f.then(v => { onLoad(); return v; });
  const [atlas, ...models] = await Promise.all([tick(new TextureLoader().loadAsync(new URL('atlas.png', KIT).href)),
    ...NAMES.map(n => tick(loader.loadAsync(new URL(`${n}.glb`, KIT).href)))]);
  const kit = Object.fromEntries(NAMES.map((n, i) => [n, models[i].scene]));
  atlas.colorSpace = THREE.SRGBColorSpace; atlas.flipY = false; atlas.generateMipmaps = false; atlas.minFilter = THREE.LinearFilter;

  const wide = canvas.clientWidth >= WIDE;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, wide ? 2 : 1.5));
  renderer.shadowMap.enabled = wide; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .5, 600);
  const rnd = mulberry32(11);

  const sky = canvasTex(8, 512, (g, w, h) => {
    const k = g.createLinearGradient(0, 0, 0, h);
    for (const [p, c] of [[0, '#05040f'], [.2, '#120f2e'], [.34, '#3a1d4f'], [.43, '#8a3a52'], [.485, '#f08a4b'], [.505, '#ffc27a'], [.53, '#5a2740'], [.62, '#1b1030'], [1, '#07050f']]) k.addColorStop(p, c);
    g.fillStyle = k; g.fillRect(0, 0, w, h);
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, depthWrite: false })));
  const stars = new Float32Array(700 * 3);
  for (let i = 0; i < 700; i++) {
    const a = rnd() * Math.PI * 2, e = -1.3 + rnd() * 2.8;
    stars.set([Math.cos(e) * Math.sin(a) * 380, Math.sin(e) * 380, Math.cos(e) * Math.cos(a) * 380], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(stars, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff1dc, size: 1.6, sizeAttenuation: false, transparent: true, opacity: .8, depthWrite: false })));
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({
    fog: false, depthWrite: false,
    map: canvasTex(256, 256, (g, w) => {
      const r = w / 2;
      let k = g.createRadialGradient(r * .7, r * .75, r * .1, r, r, r * .96);
      k.addColorStop(0, '#ffe2c2'); k.addColorStop(.6, '#d98a66'); k.addColorStop(1, '#5a2a3a');
      g.fillStyle = k; g.beginPath(); g.arc(r, r, r * .96, 0, 7); g.fill();
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(40,10,30,.35)';
      for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rnd() * w, rnd() * w, 8 + rnd() * 26, 5 + rnd() * 14, rnd() * 3, 0, 7); g.fill(); }
      k = g.createLinearGradient(w * .3, 0, w, w); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(1, 'rgba(10,4,20,.92)'); g.fillStyle = k; g.fillRect(0, 0, w, w);
    }),
  }));
  moon.position.set(150, 120, -300); moon.scale.setScalar(110); scene.add(moon);
  const glowTex = canvasTex(128, 128, (g, w) => {
    const k = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(.25, 'rgba(255,255,255,.5)'); k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k; g.fillRect(0, 0, w, w);
  });
  const halo = (parent, color, size, x, y, z) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.position.set(x, y, z); s.scale.setScalar(size); parent.add(s);
    return s;
  };

  const env = new THREE.Scene();
  env.background = new THREE.Color(0x140c1c);
  for (const [w, h, col, k, x, y, z] of [[40, 40, 0x8a7ad8, 1.2, 0, 16, 0], [14, 7, 0xffb070, 8, -12, 5, 8], [10, 6, 0x6f8cff, 3, 12, 5, -8]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    p.position.set(x, y, z); p.lookAt(0, 1, 0); env.add(p);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, .05).texture;
  scene.add(new THREE.HemisphereLight(0x8f86e0, 0x5a2a1c, .85));
  const sun = new THREE.DirectionalLight(0xffb37a, 3.6);
  sun.position.set(-46, 34, 30); sun.target.position.set(0, 0, -2); sun.castShadow = wide;
  Object.assign(sun.shadow, { bias: -.0004, normalBias: .04, radius: 2.5 });
  sun.shadow.mapSize.setScalar(4096);
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 44, bottom: -44, near: 1, far: 150 });
  const rim = new THREE.DirectionalLight(0x6f8cff, 1.3);
  rim.position.set(30, 16, -40);
  scene.add(sun, sun.target, rim);

  const kitMat = new THREE.MeshStandardMaterial({ map: atlas, roughness: .62, metalness: 0, envMapIntensity: .8 });
  const landMat = new THREE.MeshStandardMaterial({ map: atlas, color: 0xe6d2cc, roughness: .9, metalness: 0, envMapIntensity: .5 });
  const post = M3(0x565e6b, .45, .7), dark = M3(0x1a1e25, .55, .35), hazard = M3(0xf2c230, .6);
  const spin = [], blink = [], lamps = [];
  const P = (name, x, y, z, ry = 0, k = S) => {
    const o = kit[name].clone(true);
    o.traverse(m => { if (m.isMesh) { m.material = kitMat; m.castShadow = m.receiveShadow = true; } });
    o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(k);
    scene.add(o);
    const fan = o.getObjectByName(`${name}_fan`);
    if (fan) spin.push(fan);
    return o;
  };

  const tiles = { terrain_low: [], terrain_tall: [] }, at = new THREE.Matrix4();
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const x = X0 + i * TILE + TILE / 2, z = Z0 + j * TILE + TILE / 2;
    tiles[x > MESA.x && z < MESA.z ? 'terrain_tall' : 'terrain_low'].push(at.clone().makeScale(S, S, S).setPosition(x, 0, z));
  }
  let texel;
  for (const [name, list] of Object.entries(tiles)) {
    kit[name].updateMatrixWorld(true);
    kit[name].traverse(m => {
      if (!m.isMesh) return;
      texel ??= m.geometry.attributes.uv.array.slice(0, 2);
      const ground = new THREE.InstancedMesh(m.geometry, landMat, list.length);
      list.forEach((t, k) => ground.setMatrixAt(k, t.clone().multiply(m.matrixWorld)));
      ground.receiveShadow = true;
      scene.add(ground);
    });
  }
  const slope = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(TILE, 0), new THREE.Vector2(TILE, MESA.rise)]);
  const ramp = new THREE.Mesh(new THREE.ExtrudeGeometry(slope, { depth: ROWS * TILE / 2 + MESA.z, bevelEnabled: false }), landMat);
  for (let k = 0; k < ramp.geometry.attributes.uv.count; k++) ramp.geometry.attributes.uv.setXY(k, texel[0], texel[1]);
  ramp.position.set(-4, 0, Z0); ramp.castShadow = ramp.receiveShadow = true;
  scene.add(ramp);

  {
    const g = new THREE.BoxGeometry(72, 1, 56, 9, 1, 7), p = g.attributes.position, hash = (x, z) => { const q = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return q - Math.floor(q); };
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = hash(x, z), e = Math.max(Math.abs(x) / 36, Math.abs(z) / 28);
      if (p.getY(i) < 0) p.setXYZ(i, x * (.78 + .12 * h), -11 - (1 - e) * 16 - h * 6, z * (.78 + .12 * h)); else p.setY(i, -4.05);
    }
    const under = new THREE.Mesh(g.toNonIndexed(), M3(0x9a4a3c, .95, 0, { flatShading: true, envMapIntensity: .4, emissive: 0x3a1612 }));
    under.geometry.computeVertexNormals();
    scene.add(under);
    halo(scene, 0xff7a3a, 90, 0, -16, 0).material.opacity = .22;
  }

  for (const m of SITE) P(...m);
  for (const [x, z, y] of LAMPS) { P('lights', x, y, z); lamps.push(halo(scene, 0xffc078, 7, x, y + 3.6, z)); }
  const sphere = (parent, color, x, y, z) => put(parent, new THREE.SphereGeometry(.28, 16, 12), glow(color, 2.4), x, y, z);
  const rock = new THREE.Group();
  {
    const g = new THREE.Group();
    g.position.set(-8.5, 0, 19); scene.add(g);
    put(g, CYL(.9, .9, 4.6, 24), post, 0, .9, 0).rotation.x = Math.PI / 2;
    for (const z of [-2.5, 2.5]) put(g, BOX(1.6, 1.3, .3), dark, 0, .65, z);
    rock.position.y = 1.8; g.add(rock);
    put(rock, rbox(9, .36, 4.4, .12, .05), M3(0xe9e4dc, .6), 0, .18, 0);
    for (const x of [-4.1, 4.1]) put(rock, BOX(.5, .04, 4.3), hazard, x, .38, 0);
    put(rock, BOX(7, .02, .12), glow(0xff8a20, 1.2), 0, .375, 0).castShadow = false;
  }
  put(scene, CYL(.09, .14, 6, 10), post, 11, 12, 17);
  blink.push(halo(scene, 0xff8a20, 5, 11, 15.2, 17)); sphere(scene, 0xff8a20, 11, 15.1, 17);
  {
    const g = new THREE.Group();
    g.position.set(8.6, 0, 7.4); g.rotation.y = .5; scene.add(g);
    put(g, rbox(2.2, 1.1, 1, .12, .05), M3(0xe9e4dc, .6), 0, .55, 0);
    put(g, BOX(1.8, 1.1, .08), glow(0x58c6ff, 1.6), 0, 1.8, -.2).rotation.x = -.25;
    halo(g, 0x58c6ff, 4, 0, 1.9, .2);
  }
  halo(scene, 0x58c6ff, 9, -12, 5.4, -2.5);
  {
    const g = new THREE.Group();
    g.position.set(-24.5, 0, -17.5); scene.add(g);
    put(g, rbox(17, .3, 12, .12, .05), M3(0x0e1322, .25, .6, { envMapIntensity: 1.4 }), 0, .15, 0);
    const lines = new THREE.Mesh(new THREE.PlaneGeometry(16, 11), new THREE.MeshBasicMaterial({
      transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false,
      map: canvasTex(512, 352, (c, w, h) => { c.strokeStyle = '#3aa0ff'; c.lineWidth = 3; for (let x = 0; x <= w; x += w / 8) { c.moveTo(x, 0); c.lineTo(x, h); } for (let y = 0; y <= h; y += h / 5) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke(); }),
    }));
    lines.rotation.x = -Math.PI / 2; lines.position.y = .32; g.add(lines);
    const copies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.32, .9, 4, 10).translate(0, 1.15, 0), new THREE.MeshBasicMaterial({ color: 0x7cc4ff, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false }), 28);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) copies.setMatrixAt(r * 7 + c, at.makeTranslation(-6 + c * 2, .7, -3.3 + r * 2.2));
    g.add(copies);
    for (const [x, z] of [[-8.6, -6.1], [8.6, -6.1], [-8.6, 6.1], [8.6, 6.1]]) { put(g, CYL(.1, .14, 3.4, 10), post, x, 1.7, z); sphere(g, 0x58c6ff, x, 3.5, z); halo(g, 0x58c6ff, 4.5, x, 3.5, z); }
    halo(g, 0x2a7fff, 26, 0, 1.2, 0).material.opacity = .35;
  }
  {
    const ice = put(scene, new THREE.CircleGeometry(1, 40), M3(0xd6f1ff, .03, .3, { envMapIntensity: 2, transparent: true, opacity: .92 }), 15.5, 4.04, -19);
    ice.rotation.x = -Math.PI / 2; ice.scale.set(3.6, 2.2, 1); ice.castShadow = false;
    for (const z of [-22.6, -17.4]) { put(scene, CYL(.08, .1, 2.6, 10), hazard, 6.2, 5.3, z); blink.push(halo(scene, 0x4fd08a, 3, 6.2, 6.7, z)); }
    const g = new THREE.Group();
    g.position.set(30.5, 16.3, -21.5); g.rotation.y = -2.3; scene.add(g);
    put(g, CYL(.12, .16, 1.2, 10), post, 0, .5, 0);
    put(g, rbox(1.9, 1, 1.1, .2, .06), M3(0xf2ead8, .42), .2, 1.5, 0).rotation.z = -.22;
    put(g, CYL(.34, .34, .5, 20), M3(0x04060a, .06, .7), 1.15, 1.28, 0).rotation.z = Math.PI / 2 - .22;
    blink.push(halo(g, 0xff5a3a, 3, -.5, 2.1, 0));
    halo(scene, 0xffc078, 8, 30.5, 13.5, -21.5);
  }

  const dotDone = new THREE.MeshBasicMaterial({ color: GOLD }), dotTodo = new THREE.MeshBasicMaterial({ color: 0x7a5a52, transparent: true, opacity: .55 });
  const owner = ROUTE.map(p => p[2]);
  for (let k = owner.length - 2; k >= 0; k--) if (owner[k] < 0) owner[k] = owner[k + 1];
  const dots = [];
  const dotGeo = new THREE.CircleGeometry(.3, 14).rotateX(-Math.PI / 2);
  for (let k = 0; k < ROUTE.length - 1; k++) {
    const [ax, az] = ROUTE[k], [bx, bz] = ROUTE[k + 1], n = Math.round(Math.hypot(bx - ax, bz - az) / 1.5);
    for (let q = 1; q < n; q++) {
      const x = ax + (bx - ax) * q / n, z = az + (bz - az) * q / n, d = new THREE.Mesh(dotGeo, dotTodo);
      d.position.set(x, groundY(x, z) + .09, z); d.userData.st = owner[k + 1];
      scene.add(d); dots.push(d);
    }
  }
  const beamTex = canvasTex(4, 128, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, 'rgba(255,255,255,0)'); k.addColorStop(1, 'rgba(255,255,255,.9)'); g.fillStyle = k; g.fillRect(0, 0, w, h); });
  const beacons = ROUTE.filter(p => p[2] >= 0).map(([x, z]) => {
    const y = groundY(x, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.8, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, depthWrite: false }));
    ring.position.set(x, y + .1, z);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.6, 1.2, 16, 24, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color: 0xffffff, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.set(x, y + 8, z);
    scene.add(ring, beam);
    return { ring, beam };
  });

  // The robot at rest: feature 38's shapes, posed by a stand-in for the physics body that only knows where the chassis and wheels are.
  const robot = makeRobot(), bot = robot.group, wheelQ = [1, 0, 0, 0], chassisQ = [1, 0, 0, 0];
  const poses = [null, { p: [0, 0, R], q: chassisQ }, { p: [0, .37, R], q: wheelQ }, { p: [0, -.37, R], q: wheelQ }];
  const body = { s: { v: 0, w: 0 }, pose: i => poses[i] };
  const accent = M3(0xe2531a, .45, .1), shell = M3(0xf2ead8, .42, .05);
  const arm = new THREE.Group(), upper = new THREE.Group(), fore = new THREE.Group(), eye = new THREE.Group();
  arm.position.set(0, 1.2, .31); robot.pivot.add(arm);
  put(arm, CYL(.07, .07, .08, 16), dark).rotation.x = Math.PI / 2;
  upper.rotation.z = -2.2; arm.add(upper); put(upper, rbox(.08, .42, .08, .03, .012), shell, 0, .21, .05);
  fore.position.set(0, .42, .05); fore.rotation.z = 1.3; upper.add(fore);
  put(fore, CYL(.05, .05, .1, 14), accent).rotation.x = Math.PI / 2; put(fore, rbox(.07, .38, .07, .03, .012), shell, 0, .19, 0);
  for (const x of [-.04, .04]) put(fore, BOX(.02, .12, .05), dark, x, .43, 0);
  eye.position.set(.1, .33, -.1); robot.head.add(eye);
  put(eye, rbox(.16, .1, .12, .03, .012), dark);
  put(eye, CYL(.04, .04, .05, 16), M3(0x04060a, .06, .7), .09, 0, 0).rotation.z = Math.PI / 2;
  put(eye, new THREE.TorusGeometry(.04, .01, 8, 20), glow(0x58a6ff, 2), .116, 0, 0).rotation.y = Math.PI / 2;
  bot.scale.setScalar(RS); bot.visible = false; scene.add(bot);
  if (wide) { const light = new THREE.PointLight(0xffc078, 14, 14, 1.6); light.position.set(.6, 1.6, 0); bot.add(light); }

  const dust = (() => {
    const n = wide ? 260 : 120, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([(rnd() - .5) * 90, rnd() * 22, (rnd() - .5) * 70], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const o = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, color: 0xffb080, size: .5, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(o);
    return o;
  })();

  let state = null, mode = 'title', sel = -1, ri = 0, queue = [], arrive = null, heading = -2.3, rolled = 0, pitch = 0, lean = 0, orb = 0, overD = 90, phone = false;
  const goal = { t: new THREE.Vector3(), az: 0, el: .5, d: 60 }, cur = { t: new THREE.Vector3(), az: 0, el: .5, d: 60 }, v = new THREE.Vector3();
  const OVER = { t: new THREE.Vector3(0, 2, -1), az: -.42, el: .52 };
  const place = (c, extra = 0) => {
    const a = c.az + extra;
    cam.position.set(c.t.x + c.d * Math.cos(c.el) * Math.sin(a), c.t.y + c.d * Math.sin(c.el), c.t.z + c.d * Math.cos(c.el) * Math.cos(a));
    cam.lookAt(c.t);
  };
  const fitOverview = () => {
    const c = { ...OVER, el: phone ? .75 : OVER.el, d: 40 };
    for (; c.d < 260; c.d += 2) {
      place(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      if ([[-36, 0, 28], [36, 0, 28], [-36, 0, -28], [36, 4, -28], [30, 19, -21], [-28, 8, 16], [36, 4, -4], [0, -17, 22]].every(([x, y, z]) => { v.set(x, y, z).project(cam); return Math.abs(v.x) < (phone ? 1.02 : .9) && v.y < .8 && v.y > -.86; })) break;
    }
    overD = c.d;
  };
  const setView = () => {
    if (mode === 'title') {
      const p = bot.position;
      goal.t.set(p.x - (phone ? 0 : 1), p.y + (phone ? 0 : 2.4), p.z - (phone ? 0 : 5)); goal.az = phone ? .3 : -.64; goal.el = .07; goal.d = phone ? 18 : 15;
    } else if (sel < 0) {
      goal.t.copy(OVER.t); goal.az = OVER.az; goal.el = phone ? .75 : OVER.el; goal.d = overD;
      if (phone) goal.t.y = -6;
    } else {
      const { foc, az } = VIEWS[sel];
      goal.az = az; goal.el = phone ? .5 : .42; goal.d = phone ? 46 : 30;
      goal.t.set(...foc);
      if (phone) goal.t.y -= 9; else { goal.t.x += Math.cos(az) * 6; goal.t.z -= Math.sin(az) * 6; }
    }
  };
  const up = i => (phone && sel < 0 ? OVER_UP[i] : undefined) ?? PIN_UP[i];
  const idxOf = ([x, z]) => ROUTE.findIndex(p => p[0] === x && p[1] === z);
  const stand = i => { ri = i; queue = []; const [x, z] = ROUTE[i]; bot.position.set(x, groundY(x, z), z); };
  const drive = to => {
    if (calm) { stand(to); return Promise.resolve(); }
    queue = leg(ri, to);
    return queue.length ? new Promise(r => { arrive = r; }) : Promise.resolve();
  };
  const paintState = () => {
    for (const d of dots) d.material = d.userData.st <= state.here ? dotDone : dotTodo;
    beacons.forEach(({ ring, beam }, i) => {
      const c = full(state, i) ? GOLD : i === state.here ? NOW : LOCK;
      ring.material.color.set(c); beam.material.color.set(c);
      ring.material.opacity = c === LOCK ? .35 : .9;
    });
    const w = wears(state.doneIds);
    arm.visible = w.arm; eye.visible = w.camera;
  };

  let size = '';
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (size === `${w}x${h}`) return;
    size = `${w}x${h}`;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; phone = w < WIDE;
    cam.updateProjectionMatrix(); fitOverview(); setView();
  };

  const clock = new THREE.Clock();
  let raf = 0, frames = 0, since = 0;
  const frame = () => {
    const el = Math.min(clock.getDelta(), .1), now = performance.now(), t = calm ? 0 : now / 1000;
    let moving = 0;
    if (queue.length) {
      const [tx, tz] = ROUTE[queue[0]], dx = tx - bot.position.x, dz = tz - bot.position.z, d = Math.hypot(dx, dz), step = SPEED * el;
      if (d <= step) { bot.position.x = tx; bot.position.z = tz; ri = queue.shift(); rolled += d; if (!queue.length) { arrive?.(); arrive = null; } }
      else {
        bot.position.x += dx / d * step; bot.position.z += dz / d * step; rolled += step; moving = 1;
        heading += turn(heading, Math.atan2(-dz, dx)) * Math.min(1, el * 8);
        const fx = Math.cos(heading), fz = -Math.sin(heading);
        pitch += (Math.atan2(groundY(bot.position.x + fx, bot.position.z + fz) - groundY(bot.position.x - fx, bot.position.z - fz), 2) - pitch) * Math.min(1, el * 8);
      }
      bot.position.y = groundY(bot.position.x, bot.position.z);
    } else {
      heading += turn(heading, Math.atan2(-(cam.position.z - bot.position.z), cam.position.x - bot.position.x)) * Math.min(1, el * 2.5);
      pitch -= pitch * Math.min(1, el * 6);
    }
    lean += ((moving ? .16 : Math.sin(t * 1.1) * .035) - lean) * Math.min(1, el * 6);
    bot.rotation.set(0, heading, pitch);
    chassisQ[0] = Math.cos(lean / 2); chassisQ[2] = Math.sin(lean / 2);
    const a = rolled / (R * RS);
    wheelQ[0] = Math.cos(a / 2); wheelQ[2] = Math.sin(a / 2);
    robot.draw(body, { th: lean, fallen: false, glow: false, now, el, ease: 0 });
    if (!calm) for (const s of spin) s.rotation.z += el * 2.2;
    rock.rotation.z = Math.sin(t * .9) * .13;
    blink.forEach((b, i) => { b.material.opacity = .45 + .55 * Math.max(0, Math.sin(t * 2.2 + i * 1.7)); });
    lamps.forEach((l, i) => { l.material.opacity = .75 + Math.sin(t * 3 + i) * .08; });
    beacons.forEach(({ ring, beam }, i) => {
      const now_ = !!state && i === state.here && !full(state, i);
      beam.visible = now_ && mode === 'map' && Math.hypot(beam.position.x - bot.position.x, beam.position.z - bot.position.z) > 3;
      const k = now_ ? 1 + Math.sin(t * 3) * .12 : 1;
      ring.scale.set(k, 1, k);
      beam.material.opacity = now_ ? .5 + Math.sin(t * 3) * .2 : .28;
    });
    dust.position.y = Math.sin(t * .2) * .6;
    if (mode === 'title') setView();
    const k = calm ? 1 : Math.min(1, el * 2.6);
    cur.t.lerp(goal.t, k); cur.az += (goal.az - cur.az) * k; cur.el += (goal.el - cur.el) * k; cur.d += (goal.d - cur.d) * k;
    place(cur, orb + (mode === 'title' ? Math.sin(t * .25) * .05 : 0));
    renderer.render(scene, cam);
    if (mode === 'map') {
      const W = canvas.clientWidth, H = canvas.clientHeight;
      onFrame(VIEWS.map(({ foc }, i) => {
        v.set(foc[0], foc[1] + up(i), foc[2]).project(cam);
        return [Math.round((v.x * .5 + .5) * W * 10) / 10, Math.round((-v.y * .5 + .5) * H * 10) / 10];
      }));
    }
    frames++; since += el;
    if (since >= 1) { onFps(Math.round(frames / since)); frames = 0; since = 0; }
    raf = requestAnimationFrame(frame);
  };

  let down = null, dragged = false;
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, orb, moved: false }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!down || mode !== 'map') return;
    const dx = e.clientX - down.x;
    if (Math.abs(dx) > 6) down.moved = true;
    if (down.moved) orb = Math.max(-1.3, Math.min(1.3, down.orb - dx * .005));
  });
  const release = () => { dragged = !!down?.moved; down = null; setTimeout(() => { dragged = false; }); };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  return {
    start() { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    resize,
    setState(s) { state = s; paintState(); },
    setMode(m) {
      mode = m; sel = -1; orb = 0;
      if (m === 'map') drive(state.here);
      setView();
    },
    focus(i) { sel = i; orb = 0; drive(idxOf(state.world.at(i >= 0 ? i : state.here))); setView(); },
    stand(to) { stand(idxOf(to)); },
    walk: to => drive(idxOf(to)),
    pick(clientX, clientY) {
      if (dragged) return -1;
      const r = canvas.getBoundingClientRect();
      let best = -1, near = 48;
      VIEWS.forEach(({ foc }, i) => {
        v.set(foc[0], foc[1] + up(i), foc[2]).project(cam);
        const d = Math.hypot(clientX - (r.left + (v.x * .5 + .5) * r.width), clientY - (r.top + (-v.y * .5 + .5) * r.height));
        if (d < near) { near = d; best = i; }
      });
      return best;
    },
    async addHero() { bot.visible = true; },
  };
}
