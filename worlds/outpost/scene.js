import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { canvasTex, M3, put, BOX, CYL } from './bits.js';
import { makeRobot } from './robot-view.js';
import { R, FELL, PAD, DRAG } from './robot.js';
import { mulberry32 } from '../../engine/rng.js';
import { STATIONS, GROUND, LAMP, modelsOf } from './stations.js';

const KIT = new URL('./art/kit/', import.meta.url);
const SCALE = 4, TAN = Math.tan(34 * Math.PI / 360), DUST = 28;

// The drop pad scene of the outpost and the camera that frames the robot in the part of the box the stage leaves clear.
// makeScene(stop) starts loading the stop's models and the atlas (`files`); `build(values)` places them once all are in.
export function makeScene(stop) {
  const loader = new GLTFLoader();
  const files = [...modelsOf(stop).map(n => loader.loadAsync(new URL(`${n}.glb`, KIT).href)), new THREE.TextureLoader().loadAsync(new URL('atlas.png', KIT).href)];
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .1, 600);
  const rnd = mulberry32(11);
  scene.fog = new THREE.Fog(0x4a2238, 30, 85);

  const sky = canvasTex(8, 512, (g, w, h) => {
    const k = g.createLinearGradient(0, 0, 0, h);
    for (const [p, c] of [[0, '#05040f'], [.2, '#120f2e'], [.34, '#3a1d4f'], [.43, '#8a3a52'], [.485, '#f08a4b'], [.505, '#ffc27a'], [.53, '#5a2740'], [.62, '#1b1030'], [1, '#07050f']]) k.addColorStop(p, c);
    g.fillStyle = k; g.fillRect(0, 0, w, h);
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, depthWrite: false })));
  const stars = new Float32Array(700 * 3);
  for (let i = 0; i < 700; i++) {
    const a = rnd() * Math.PI * 2, e = .05 + rnd() * 1.4;
    stars.set([Math.cos(e) * Math.sin(a) * 380, Math.sin(e) * 380, Math.cos(e) * Math.cos(a) * 380], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(stars, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff1dc, size: 1.6, sizeAttenuation: false, transparent: true, opacity: .8, depthWrite: false, fog: false })));
  const moonTex = canvasTex(256, 256, (g, w) => {
    const r = w / 2;
    let k = g.createRadialGradient(r * .7, r * .75, r * .1, r, r, r * .96);
    k.addColorStop(0, '#ffe2c2'); k.addColorStop(.6, '#d98a66'); k.addColorStop(1, '#5a2a3a');
    g.fillStyle = k; g.beginPath(); g.arc(r, r, r * .96, 0, 7); g.fill();
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(40,10,30,.35)';
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rnd() * w, rnd() * w, 8 + rnd() * 26, 5 + rnd() * 14, rnd() * 3, 0, 7); g.fill(); }
    k = g.createLinearGradient(w * .3, 0, w, w); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(1, 'rgba(10,4,20,.92)'); g.fillStyle = k; g.fillRect(0, 0, w, w);
  });
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, depthWrite: false }));
  moon.position.set(-120, 95, -300); moon.scale.setScalar(80); scene.add(moon);
  const glowTex = canvasTex(128, 128, (g, w) => {
    const k = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(.25, 'rgba(255,255,255,.5)'); k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k; g.fillRect(0, 0, w, w);
  });

  scene.add(new THREE.HemisphereLight(0x8f86e0, 0x5a2a1c, .95));
  const sun = new THREE.DirectionalLight(0xffb37a, 3.6);
  sun.position.set(-11, 8, 7); sun.target.position.set(0, 0, -3); sun.castShadow = true;
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 12, bottom: -10, near: 1, far: 50 });
  const rim = new THREE.DirectionalLight(0x6f8cff, 1.4);
  rim.position.set(8, 5, -9);
  scene.add(sun, sun.target, rim);

  const lamps = [], spin = [];
  const build = values => {
    const atlas = values.at(-1), models = Object.fromEntries(modelsOf(stop).map((n, i) => [n, values[i]]));
    atlas.colorSpace = THREE.SRGBColorSpace; atlas.flipY = false;
    const kitMat = new THREE.MeshStandardMaterial({ map: atlas, roughness: .62, metalness: 0, envMapIntensity: .8 });
    const landMat = new THREE.MeshStandardMaterial({ map: atlas, color: 0xe6d2cc, roughness: .9, metalness: 0, envMapIntensity: .5 });
    const at = new THREE.Matrix4(), tiles = [];
    for (let i = -5; i <= 5; i++) for (let j = -6; j <= 1; j++) tiles.push(at.clone().makeScale(SCALE, SCALE, SCALE).setPosition(i * 8, 0, j * 8));
    models[GROUND].scene.updateMatrixWorld(true);
    models[GROUND].scene.traverse(m => {
      if (!m.isMesh) return;
      const ground = new THREE.InstancedMesh(m.geometry, landMat, tiles.length);
      tiles.forEach((t, k) => ground.setMatrixAt(k, t.clone().multiply(m.matrixWorld)));
      ground.receiveShadow = true;
      scene.add(ground);
    });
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

  const robot = makeRobot();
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

  let renderer, W = 1, H = 1, pad = { t: 0, b: 0, r: 0 }, rising = false, down = false, camX = 0, camY = 0;
  const vis = { x: 0, y: 0, th: 0 }, frame = { d: 9, ox: 0, oy: 0 };
  return {
    files, build,
    attach(gl) {
      // The temple's phone tier, so both series run alike on one phone.
      const shadows = innerWidth >= 861;
      renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, shadows ? 2 : 1.5));
      renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
      sun.shadow.mapSize.setScalar(2048);
      const env = new THREE.Scene();
      env.background = new THREE.Color(0x140c1c);
      for (const [w, h, col, k, x, y, z] of [[40, 40, 0x8a7ad8, 1.2, 0, 16, 0], [14, 7, 0xffb070, 8, -12, 5, 8], [10, 6, 0x6f8cff, 3, 12, 5, -8]]) {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
        p.position.set(x, y, z); p.lookAt(0, 1, 0); env.add(p);
      }
      scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, 0).texture;
    },
    resize(gl) {
      W = gl.clientWidth || 1; H = gl.clientHeight || 1;
      renderer.setSize(W, H, false);
      cam.aspect = W / H; cam.updateProjectionMatrix();
      return { W, H };
    },
    show(sim) { dustFloor.visible = sim.drag > DRAG; },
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
