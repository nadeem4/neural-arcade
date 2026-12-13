import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LAYOUT, PATH, DOORS_N, DOORS_W, MAP_W, MAP_D, CELL, STEP, BASE_YAW, MAP_TILT, wx, wz, clampTurn, stopBox, poseState, lessonFrame, camPos } from './layout.js';
import { makeHero } from './hero.js';
import { propSpots } from './props.js';
import { introAt } from './intro.js';

const DEEP = 3, WALL = 3.2;
const WIDE = 861;
const key = (x, z) => `${x},${z}`;
const doorN = new Set(DOORS_N.map(d => key(...d))), doorW = new Set(DOORS_W.map(d => key(...d)));

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
const P = new THREE.Vector3(), V = new THREE.Vector3(), GONE = new THREE.Matrix4().makeScale(0, 0, 0), LID = new THREE.Matrix4();
const place = (mesh, i, x, y, z, turn = 0) => mesh.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, turn), ONE));

const KIT = ['wall', 'wall_corner', 'floor_tile_large', 'floor_tile_big_spikes', 'pillar', 'torch_mounted', 'chest_gold', 'barrel_large', 'coin_stack_medium'];
const HERO = ['hero_ranger.glb', 'hero_anims.glb'];
// The files a loading bar counts: this module with three, each kit model and the two hero files.
export const LOAD_TOTAL = 1 + KIT.length + HERO.length;
const loadKit = async onLoad => {
  const loader = new GLTFLoader();
  const got = await Promise.all(KIT.map(n => loader.loadAsync(new URL(`../art/kit/${n}.glb`, import.meta.url).href).then(g => { onLoad(); return g; })));
  return Object.fromEntries(KIT.map((n, i) => [n, got[i]]));
};

// Glow: bloom on a half-float target. Only built at 861px and wider, where a phone cannot reach it.
const glow = async (renderer, scene, camera) => {
  const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all(
    ['EffectComposer', 'RenderPass', 'UnrealBloomPass', 'OutputPass'].map(n => import(`three/addons/postprocessing/${n}.js`)));
  const post = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  post.addPass(new RenderPass(scene, camera));
  post.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.4, 0.7, 0.82));
  post.addPass(new OutputPass());
  return post;
};

// The temple, built from layout.js out of the CC0 kit, or out of plain boxes if a kit file fails to load. `canvas` is drawn by one renderer; `calm` is reduced motion.
export async function createScene(canvas, { calm, onFrame, onFps, onLoad = () => {} }) {
  const heroFiles = Promise.all(HERO.map(n => new GLTFLoader().loadAsync(new URL(`../art/${n}`, import.meta.url).href).then(g => { onLoad(); return g; })));
  heroFiles.catch(() => {});
  const kit = await loadKit(onLoad).catch(() => null);
  const wide = () => canvas.clientWidth >= WIDE;
  const shadows = wide();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, shadows ? 2 : 1.5));
  renderer.shadowMap.enabled = shadows;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07060a);
  scene.fog = new THREE.FogExp2(0x07060a, 0.02);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 600);
  // shortcut: the glow is decided when the page loads, so a phone turned to 861px wide keeps none until a reload.
  const post = shadows ? await glow(renderer, scene, camera).catch(() => null) : null;

  let rnd = 7;
  const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  };

  // Each room sits one step lower than the room before it; passage tiles between two rooms are the stairs. The last room climbs back up.
  const level = new Map(), cells = [], walls = [], chests = [], pillars = [];
  const stops = LAYOUT.map((s, i) => {
    const box = stopBox(i), { w, base, y } = box;
    s.rows.forEach((row, r) => [...row].forEach((ch, c) => {
      const x = s.x + c, z = s.z + r;
      level.set(key(x, z), s.rise ? base + c * STEP : base);
      cells.push([x, z, ch === 'P', ch === 'g']);
      if (ch === '#') pillars.push([x, z]);
      if (ch === 'C' || ch === 'T' || ch === 'N') chests.push([x, z, { C: 1, T: 1.3, N: 0.7 }[ch]]);
      if (s.rise) return;
      if (r === 0 && !doorN.has(key(x, z))) walls.push([wx(x), y, wz(z) - CELL / 2 - 0.2, 0]);
      if (c === 0 && !doorW.has(key(x, z))) walls.push([wx(x) - CELL / 2 - 0.2, y, wz(z), Math.PI / 2]);
    }));
    return { ...s, ...box };
  });
  const yAt = ([x, z]) => level.get(key(x, z));
  let run = [];
  PATH.forEach((c, i) => {
    if (!level.has(key(...c))) { run.push(c); return; }
    const from = yAt(PATH[i - run.length - 1] || c), to = yAt(c);
    run.forEach((t, k) => { level.set(key(...t), from + (to - from) * (k + 1) / (run.length + 1)); cells.push([...t, false, false]); });
    run = [];
  });

  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a4e2a, roughness: 0.8 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd2a13c, metalness: 0.9, roughness: 0.35, envMap: env });
  const iron = new THREE.MeshStandardMaterial({ color: 0x24262b, metalness: 0.7, roughness: 0.6 });
  const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; return m; };

  const drawBoxes = () => {
    const grit = (g, x, y, w, h, n) => {
      for (let i = 0; i < n; i++) {
        const v = rand();
        g.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * 0.12})` : `rgba(0,0,0,${(0.5 - v) * 0.35})`;
        const s = 1 + rand() * 2.5;
        g.fillRect(x + rand() * w, y + rand() * h, s, s);
      }
    };
    const slabTex = canvasTex(512, 512, (g, w) => {
      const h = w / 2;
      for (const [x, y] of [[0, 0], [h, 0], [0, h], [h, h]]) {
        const l = 120 + rand() * 30;
        g.fillStyle = `rgb(${l},${l * 0.97},${l * 0.92})`; g.fillRect(x, y, h, h);
        grit(g, x, y, h, h, 1800);
        g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.2;
        let cx = x + rand() * h, cy = y + rand() * h;
        g.beginPath(); g.moveTo(cx, cy);
        for (let k = 0; k < 5; k++) { cx += (rand() - 0.5) * 50; cy += (rand() - 0.5) * 50; g.lineTo(Math.min(x + h, Math.max(x, cx)), Math.min(y + h, Math.max(y, cy))); }
        g.stroke();
        g.strokeStyle = 'rgba(8,6,4,.9)'; g.lineWidth = 7; g.strokeRect(x, y, h, h);
      }
    });
    const brickTex = canvasTex(256, 384, (g, w, h) => {
      g.fillStyle = '#17140f'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) for (let c = -1; c < 2; c++) {
        const x = c * 128 + (r % 2) * 64, y = r * 48, l = 96 + rand() * 40;
        g.fillStyle = `rgb(${l},${l * 0.97},${l * 0.93})`;
        g.fillRect(x + 3, y + 3, 122, 42);
        grit(g, x + 3, y + 3, 122, 42, 160);
      }
    });

    const shade = new THREE.Color();
    const stone = new THREE.MeshStandardMaterial({ map: slabTex, bumpMap: slabTex, bumpScale: 3, roughness: 0.93 });
    const slabs = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL * 0.97, DEEP, CELL * 0.97), stone, cells.length);
    slabs.receiveShadow = true; slabs.castShadow = true;
    cells.forEach(([x, z, pit, paint], i) => {
      place(slabs, i, wx(x), yAt([x, z]) - DEEP / 2 - (pit ? 1.7 : rand() * 0.04), wz(z), Math.floor(rand() * 4) * Math.PI / 2);
      if (paint) slabs.setColorAt(i, shade.setRGB(0.35, 0.95, 0.9));
      else slabs.setColorAt(i, shade.setScalar(pit ? 0.25 : 0.78 + rand() * 0.3));
    });
    scene.add(slabs);

    const brick = new THREE.MeshStandardMaterial({ map: brickTex, bumpMap: brickTex, bumpScale: 4, roughness: 0.95 });
    const wallMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL, WALL + DEEP, 0.5), brick, walls.length);
    wallMesh.receiveShadow = true; wallMesh.castShadow = true;
    walls.forEach(([x, y, z, turn], i) => place(wallMesh, i, x, y + (WALL - DEEP) / 2, z, turn));
    scene.add(wallMesh);
    const pillarMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL * 0.8, WALL * 0.8, CELL * 0.8), brick, pillars.length);
    pillarMesh.castShadow = true;
    pillars.forEach(([x, z], i) => place(pillarMesh, i, wx(x), yAt([x, z]) + WALL * 0.4, wz(z)));
    scene.add(pillarMesh);

    const steel = new THREE.MeshStandardMaterial({ color: 0xb9c0c8, metalness: 0.9, roughness: 0.35, envMap: env });
    const pits = cells.filter(c => c[2]);
    const spikes = new THREE.InstancedMesh(new THREE.ConeGeometry(0.09, 1.1, 6), steel, pits.length * 9);
    // The red of a pit is an unlit lining, so the pits cost no lights.
    const lining = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL * 0.99, 1.7, CELL * 0.99), new THREE.MeshBasicMaterial({ color: 0x5c110c, side: THREE.BackSide }), pits.length);
    pits.forEach(([x, z], p) => {
      const y = yAt([x, z]);
      for (let k = 0; k < 9; k++) place(spikes, p * 9 + k, wx(x) + (k % 3 - 1) * 0.55, y - 1.15, wz(z) + (Math.floor(k / 3) - 1) * 0.55);
      place(lining, p, wx(x), y - 0.86, wz(z));
    });
    scene.add(spikes, lining);

    chests.forEach(([x, z, size]) => {
      const chest = new THREE.Group();
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.1, 16), wood);
      lid.rotation.z = Math.PI / 2; lid.position.y = 0.6; lid.castShadow = true;
      chest.add(box(1.1, 0.6, 0.68, wood, 0, 0.3, 0), lid, box(0.16, 0.2, 0.06, brass, 0, 0.55, 0.36), box(1.13, 0.06, 0.71, brass, 0, 0.6, 0));
      [-0.42, 0, 0.42].forEach(dx => chest.add(box(0.09, 0.62, 0.71, brass, dx, 0.3, 0)));
      chest.position.set(wx(x), yAt([x, z]), wz(z));
      chest.scale.setScalar(size);
      scene.add(chest);
    });
  };

  const S = kit ? CELL / new THREE.Box3().setFromObject(kit.floor_tile_large.scene).getSize(V).x : 1;
  const instance = (name, spots, tint) => {
    const made = [];
    if (!spots.length) return made;
    kit[name].scene.updateMatrixWorld(true);
    kit[name].scene.traverse(o => {
      if (!o.isMesh) return;
      const m = new THREE.InstancedMesh(o.geometry, o.material, spots.length);
      m.name = o.name;
      spots.forEach(([x, y, z, turn = 0, size = S], i) => {
        m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, turn), V.setScalar(size)).multiply(o.matrixWorld));
        if (tint) m.setColorAt(i, tint(i));
      });
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
      made.push(m);
    });
    return made;
  };
  const lids = { mesh: null, base: [] };
  const props = [], covers = { pits: [], meshes: [], spikes: [], spiked: [] };
  // The corridor's pits look like plain floor (a floor tile over each, its spikes hidden) except those in `open`, map cells [x, z] where the explorer has fallen in. Every other page keeps the pits open.
  const setCovers = open => {
    const isOpen = ([x, z]) => open.some(([ox, oz]) => ox === x && oz === z);
    covers.meshes.forEach((m, k) => {
      covers.pits.forEach((p, i) => m.setMatrixAt(i, isOpen(p) ? GONE : covers.base[k][i]));
      m.instanceMatrix.needsUpdate = true;
    });
    covers.spikes.forEach((m, k) => {
      covers.pits.forEach((p, i) => m.setMatrixAt(i, isOpen(p) ? covers.spiked[k][i] : GONE));
      m.instanceMatrix.needsUpdate = true;
    });
  };
  const drawKit = () => {
    for (const g of Object.values(kit)) g.scene.traverse(o => { if (o.isMesh) { o.material.roughness = 0.42; o.material.metalness = 0.05; } });
    const spin = () => Math.floor(rand() * 4) * Math.PI / 2, shade = new THREE.Color(), PAINT = new THREE.Color(0.35, 0.95, 0.9);
    const tile = ([x, z]) => [wx(x), yAt([x, z]), wz(z), spin()];
    const floor = cells.filter(c => !c[2]), pits = cells.filter(c => c[2]);
    instance('floor_tile_large', floor.map(tile), i => (floor[i][3] ? PAINT : shade.setScalar(0.85 + rand() * 0.2)));
    const spiked = instance('floor_tile_big_spikes', pits.map(tile));
    const lead = stops[0], inLead = ([x, z]) => x < lead.x + lead.w && z < lead.z + lead.d, hidden = pits.filter(inLead);
    covers.pits = hidden.map(([x, z]) => [x, z]);
    covers.spiked = spiked.map(m => hidden.map((_, i) => { const a = new THREE.Matrix4(); m.getMatrixAt(i, a); return a; }));
    covers.spikes = spiked;
    covers.meshes = instance('floor_tile_large', hidden.map(([x, z]) => [wx(x), yAt([x, z]) + 0.05, wz(z), 0]));
    covers.base = covers.meshes.map(m => hidden.map((_, i) => { const a = new THREE.Matrix4(); m.getMatrixAt(i, a); return a; }));
    setCovers(covers.pits);
    // Stepped rooms stand on dark plinths, so no gap shows between one level and the next.
    const plinths = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL, DEEP, CELL), new THREE.MeshStandardMaterial({ color: 0x1b1713, roughness: 1 }), cells.length);
    cells.forEach(([x, z], i) => place(plinths, i, wx(x), yAt([x, z]) - DEEP / 2 - 0.06, wz(z)));
    scene.add(plinths);
    instance('wall', walls);
    instance('wall_corner', stops.filter(t => !t.rise && !doorN.has(key(t.x, t.z)) && !doorW.has(key(t.x, t.z))).map(t => [wx(t.x) - CELL / 2 - 0.2, t.y, wz(t.z) - CELL / 2 - 0.2, Math.PI / 2, S * 1.03]));
    instance('pillar', pillars.map(([x, z]) => [wx(x), yAt([x, z]), wz(z), 0, S * 1.2]));
    const lidMesh = instance('chest_gold', chests.map(([x, z, size]) => [wx(x), yAt([x, z]), wz(z), 0, S * 1.5 * size])).find(m => m.name === 'chest_gold_lid');
    lids.mesh = lidMesh;
    lids.base = lidMesh ? chests.map((_, i) => { const a = new THREE.Matrix4(); lidMesh.getMatrixAt(i, a); return a; }) : [];
    if (wide()) {
      const { barrels, coins } = propSpots();
      props.push(...instance('barrel_large', barrels.map(({ x, z, turn }) => [wx(x), yAt([x, z]), wz(z), turn])));
      props.push(...instance('coin_stack_medium', coins.map(({ x, z, turn }) => [wx(x), yAt([x, z]), wz(z), turn, S * 1.3])));
    }
  };
  if (kit) drawKit(); else drawBoxes();

  // One thing in each repeated room that tells its story, from plain shapes.
  const paper = new THREE.MeshStandardMaterial({ color: 0xe9dfc5, roughness: 0.9 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x4a2a1c, roughness: 0.8 });
  const lectern = open => {
    const g = new THREE.Group(), top = new THREE.Group();
    top.position.y = 0.95; top.rotation.x = 0.35;
    top.add(box(0.7, 0.06, 0.55, wood, 0, 0, 0));
    if (open) top.add(box(0.3, 0.04, 0.42, paper, -0.17, 0.05, 0), box(0.3, 0.04, 0.42, paper, 0.17, 0.05, 0), box(0.05, 0.05, 0.44, leather, 0, 0.045, 0));
    g.add(box(0.5, 0.9, 0.4, wood, 0, 0.45, 0), top);
    return g;
  };
  const table = () => {
    const g = new THREE.Group();
    g.add(box(1.4, 0.08, 0.9, wood, 0, 0.75, 0), box(0.9, 0.02, 0.6, paper, 0, 0.8, 0), box(0.09, 0.03, 0.09, new THREE.MeshStandardMaterial({ color: 0xb23a2c }), 0.25, 0.82, -0.1));
    [[-0.6, -0.35], [0.6, -0.35], [-0.6, 0.35], [0.6, 0.35]].forEach(([x, z]) => g.add(box(0.08, 0.75, 0.08, wood, x, 0.375, z)));
    return g;
  };
  const inlay = new THREE.Shape([[-0.3, -0.06], [0.12, -0.06], [0.12, -0.16], [0.38, 0], [0.12, 0.16], [0.12, 0.06], [-0.3, 0.06]].map(([x, y]) => new THREE.Vector2(x, y)));
  const arrows = (x, y, z) => {
    const m = new THREE.InstancedMesh(new THREE.ShapeGeometry(inlay).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xcfa24a }), 4);
    for (let k = 0; k < 4; k++) place(m, k, x + Math.cos(k * Math.PI / 2) * 0.45, y + 0.06, z - Math.sin(k * Math.PI / 2) * 0.45, k * Math.PI / 2);
    return m;
  };
  propSpots().story.forEach(({ x, z, kind }) => {
    const [px, py, pz] = [wx(x), yAt([x, z]), wz(z)];
    if (kind === 'arrows') { const a = arrows(px, py, pz); props.push(a); return scene.add(a); }
    const g = kind === 'table' ? table() : lectern(kind === 'book');
    g.position.set(px, py, pz);
    g.rotation.y = BASE_YAW;
    g.scale.setScalar(1.35);
    props.push(g);
    scene.add(g);
  });

  // The lit path: one line along the walk, gold as far as the explorer has come.
  const GOLD = new THREE.Color(0xffcf5a), DULL = new THREE.Color(0x6b6258);
  const trail = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.05, CELL + 0.3), new THREE.MeshBasicMaterial(), PATH.length - 1);
  PATH.slice(1).forEach((c, i) => { const a = PATH[i]; place(trail, i, (wx(a[0]) + wx(c[0])) / 2, Math.max(yAt(a), yAt(c)) + 0.05, (wz(a[1]) + wz(c[1])) / 2, a[0] === c[0] ? 0 : Math.PI / 2); });
  scene.add(trail);
  let trailAt = -2;
  const setTrail = to => {
    if (to === trailAt) return;
    trailAt = to;
    for (let i = 0; i < PATH.length - 1; i++) trail.setColorAt(i, i < to ? GOLD : DULL);
    trail.instanceColor.needsUpdate = true;
  };

  const glowTex = canvasTex(64, 64, (g, w) => {
    const c = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    c.addColorStop(0, 'rgba(255,210,130,1)'); c.addColorStop(0.3, 'rgba(255,150,50,.5)'); c.addColorStop(1, 'rgba(255,120,30,0)');
    g.fillStyle = c; g.fillRect(0, 0, w, w);
  });
  const halo = size => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sp.scale.setScalar(size);
    return sp;
  };
  const doorMark = new THREE.Group();
  {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.95, 32), new THREE.MeshBasicMaterial({ color: 0xffcf5a, side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false, fog: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
    const glow = halo(3); glow.position.y = 1;
    doorMark.add(ring, glow);
    doorMark.visible = false;
    scene.add(doorMark);
  }
  scene.add(new THREE.HemisphereLight(0x4a5a8c, 0x120c08, 0.5));
  const moon = new THREE.DirectionalLight(0x8ea4d8, 0.35);
  moon.position.set(6, 12, 8);
  scene.add(moon);
  const torches = [];
  const flames = stops.map(s => {
    const span = Math.max(s.w, s.d);
    if (s.rise) {
      const top = [s.x + s.w - 1, s.z + 1];
      scene.add(box(0.2, 2.6, CELL * 1.2, new THREE.MeshBasicMaterial({ color: 0xa9c4e8, fog: false, transparent: true, opacity: 0.8 }), wx(top[0]) + CELL * 0.7, yAt(top) + 1.7, wz(top[1])));
    } else [s.x + 1, s.x + s.w - 2].forEach(x => {
      if (doorN.has(key(x, s.z))) return;
      const y = s.y + (kit ? 1.45 : 1.9), z = wz(s.z) - CELL / 2 + 0.25;
      const h = halo(1.5); h.position.set(wx(x), y + 0.15, z + 0.05);
      scene.add(h);
      if (kit) torches.push([wx(x), s.y + 1.2, wz(s.z) - CELL / 2]);
      else scene.add(box(0.1, 0.5, 0.1, iron, wx(x), y - 0.3, z), box(0.22, 0.1, 0.22, iron, wx(x), y - 0.05, z));
    });
    const p = new THREE.PointLight(s.rise ? 0xcfe3ff : 0xff9a45, 2.2 * span * span, CELL * (span + 3), 2);
    p.position.set(s.cx, s.y + 2.5 + span * 0.3, s.cz);
    p.userData.base = p.intensity; p.userData.lit = 0.3;
    scene.add(p);
    return p;
  });

  if (kit) instance('torch_mounted', torches);

  const hero = new THREE.Group();
  scene.add(hero);
  let warrior = null;
  let heroPos = 0, heroGoal = 0, speed = 4, arrive = null;
  const placeHero = dir => {
    const i = Math.min(Math.floor(heroPos), PATH.length - 1), f = heroPos - i;
    const a = PATH[i], b = PATH[Math.min(i + 1, PATH.length - 1)];
    hero.position.set(wx(a[0] + (b[0] - a[0]) * f), yAt(a) + (yAt(b) - yAt(a)) * f, wz(a[1] + (b[1] - a[1]) * f));
    const [p, n] = f === 0 && dir < 0 ? [PATH[Math.max(i - 1, 0)], a] : [a, b];
    const dx = (n[0] - p[0]) * dir, dz = (n[1] - p[1]) * dir;
    if (dx || dz) hero.rotation.y = Math.atan2(dx, dz);
  };
  placeHero(1);

  const DUST = 900, dustAt = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) dustAt.set([(rand() - 0.5) * MAP_W * CELL, rand() * 9 - 7, (rand() - 0.5) * MAP_D * CELL], i * 3);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustAt, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: glowTex, size: 0.22, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  dust.visible = shadows;
  scene.add(dust);

  const cam = { x: 0, y: 0, z: 0, dist: 100, yaw: BASE_YAW, tilt: MAP_TILT }, goal = { ...cam };
  let mode = 'title', active = -1, state = null, first = true;
  let pad = [0, 0, 0], turned = 0, lastPut = -1e9, heroBase = 0, fall = null, dirty = false, settling = false;
  // A lesson's room fills the free rectangle the stage leaves (pad: top, bottom, right), seen from the map's angle and turned by the learner.
  const fitLesson = () => {
    const s = stops[active], W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    const fit = lessonFrame(s, W, H, pad, turned, camera.fov);
    Object.assign(goal, fit.goal);
    camera.setViewOffset(...fit.offset);
    dirty = true;
  };
  const fov = () => 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const frame = () => {
    if (mode === 'lesson') return fitLesson();
    const aspect = canvas.clientWidth / canvas.clientHeight, focus = active >= 0;
    const w = focus ? stops[active].w + 2 : MAP_W, d = focus ? stops[active].d + 2 : MAP_D;
    const across = (w + d) * CELL * 0.74;
    const need = Math.max(across * 0.76 / aspect, across * 0.62 + CELL * 2);
    goal.dist = need / fov() * (focus ? 1.2 : 1.34);
    goal.x = focus ? stops[active].cx : 0; goal.z = focus ? stops[active].cz : 0; goal.y = focus ? stops[active].y : -3;
    goal.yaw = BASE_YAW; goal.tilt = MAP_TILT;
    if (!focus && !wide()) {
      goal.yaw = 0; goal.y = -5;
      goal.dist = Math.max((MAP_W + 2) * CELL / aspect, (MAP_D + 2) * CELL * Math.sin(MAP_TILT)) / fov();
    }
    if (focus) {
      const gx = Math.sin(BASE_YAW), gz = Math.cos(BASE_YAW);
      if (wide()) { goal.x += gz * goal.dist * 0.1; goal.z -= gx * goal.dist * 0.1; }
      else { goal.x += gx * goal.dist * 0.09; goal.z += gz * goal.dist * 0.09; }
    }
  };

  const lights = () => flames.forEach((p, i) => { p.visible = wide() || (mode === 'lesson' ? i === active : !!state?.lit[i]); });
  let sized = '';
  const resize = () => {
    const size = `${canvas.clientWidth}x${canvas.clientHeight}`;
    if (size === sized) return;
    sized = size;
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    post?.setSize(canvas.clientWidth, canvas.clientHeight);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    if (mode === 'map' || mode === 'lesson') frame();
    lights();
  };

  const aim = () => {
    camera.position.set(...camPos(cam));
    camera.lookAt(cam.x, cam.y, cam.z);
    scene.fog.density = 0.42 / cam.dist;
  };
  const flicker = t => {
    for (let i = 0; i < flames.length; i++) {
      const p = flames[i];
      p.intensity = p.userData.base * p.userData.lit * (calm ? 1 : 1 + Math.sin(t / 90 + i * 2) * 0.06 + Math.sin(t / 43 + i) * 0.03);
    }
    if (warrior && !calm) warrior.light.intensity = 13 * (1 + Math.sin(t / 90) * 0.06 + Math.sin(t / 43) * 0.03);
  };
  const draw = () => (post ? post.render() : renderer.render(scene, camera));

  // The intro reads its own time only. The camera and the room lights ease in fixed steps of 1/60 s replayed from the start, so a frame at a given time never depends on how the page got there.
  const FIXED = 1000 / 60, K_CAM = 1 - Math.exp(-1.8 / 60), K_LIT = 1 - Math.exp(-2 / 60);
  const st = {}, sim = { n: -1 };
  let introMs = 0, introOn = null;
  const aimAt = (x, y, z, dist, tilt, yaw) => { goal.x = x; goal.y = y; goal.z = z; goal.dist = dist; goal.tilt = tilt; goal.yaw = yaw; };
  const stepSim = n => {
    const ms = n * FIXED, fit = Math.min(1, canvas.clientWidth / canvas.clientHeight);
    introAt(ms, calm, st);
    heroPos = st.pos; placeHero(1);
    if (st.camera === 'overview') { frame(); if (wide()) goal.yaw = BASE_YAW + 0.25; }
    else if (st.camera === 'circle') {
      const r = stops[st.stop];
      aimAt(r.cx, r.y, r.cz, CELL * (Math.max(r.w, r.d) * 1.5 + 9) / fit, 0.8, BASE_YAW + (calm ? 0 : Math.sin(st.t / 4000) * 0.35));
    } else aimAt(hero.position.x, hero.position.y + 1, hero.position.z, CELL * 8 / fit, 0.5, BASE_YAW + (calm ? 0 : Math.sin(ms / 6000) * 0.4));
    const snap = calm || n === 0;
    for (const p in cam) cam[p] += (goal[p] - cam[p]) * (snap ? 1 : K_CAM);
    for (let i = 0; i < flames.length; i++) flames[i].userData.lit += ((i < st.lit ? 1 : 0.3) - flames[i].userData.lit) * (snap ? 1 : K_LIT);
  };
  const drawIntro = ms => {
    const n = Math.floor(ms / FIXED);
    if (n < sim.n) sim.n = -1;
    while (sim.n < n) stepSim(++sim.n);
    introAt(ms, calm, st);
    heroPos = st.pos; placeHero(1);
    setTrail(Math.floor(st.pos));
    if (warrior) { warrior.pose(st.moving ? 'Walk_Loop' : 'Idle_Loop'); warrior.mixer.setTime(ms / 1000); }
    dust.position.y = Math.sin(ms / 5000) * 0.5;
    if (!wide()) flames.forEach((p, i) => { p.visible = i < st.lit; });
    aim(); flicker(ms); draw();
    return st;
  };

  const clock = new THREE.Clock(), v = new THREE.Vector3();
  let frames = 0, since = 0, raf = 0;
  const tick = () => {
    const dt = Math.min(clock.getDelta(), 0.05), now = performance.now();
    if (mode === 'intro') {
      introMs += dt * 1000;
      const s = drawIntro(introMs);
      introOn.frame(s);
      if (s.done) introOn.end();
    } else {
      const gap = heroGoal - heroPos, walking = Math.abs(gap) > 1e-3, moving = walking || now - lastPut < 120;
      if (walking) {
        heroPos += Math.sign(gap) * Math.min(Math.abs(gap), speed * dt);
        placeHero(Math.sign(gap));
        if (Math.abs(heroGoal - heroPos) < 1e-3) { arrive?.(); arrive = null; }
      }
      if (warrior) { warrior.play(moving ? 'Walk_Loop' : 'Idle_Loop'); warrior.mixer.update(dt); }
      if (mode === 'title') {
        Object.assign(goal, { x: hero.position.x, y: hero.position.y + 1, z: hero.position.z, dist: CELL * (wide() ? 13 : 17), tilt: 0.5, yaw: BASE_YAW + (calm ? 0.3 : Math.sin(now / 9000) * 0.45) });
        if (wide()) { goal.x -= Math.cos(goal.yaw) * CELL * 3.2; goal.z += Math.sin(goal.yaw) * CELL * 3.2; }
      }
      if (fall) {
        const t = (now - fall.t0) / fall.ms, down = calm ? 1 : Math.min(1, t * t);
        hero.position.y = heroBase - 2.4 * (t < 1 ? down : Math.max(0, 1 - (t - 1) * 4));
        if (t >= 1.25) { hero.position.y = heroBase; fall = null; }
        dirty = true;
      }
      const k = calm || first ? 1 : 1 - Math.exp(-dt * 3.5);
      settling = Object.keys(cam).some(p => Math.abs(goal[p] - cam[p]) > 1e-3);
      for (const p in cam) cam[p] += (goal[p] - cam[p]) * k;
      aim();
      flames.forEach((p, i) => { p.userData.lit += ((mode === 'lesson' ? (i === active ? 1 : 0.08) : state?.lit[i] ? 1 : mode === 'map' ? 0.55 : 0.3) - p.userData.lit) * (calm || first ? 1 : 1 - Math.exp(-dt * 2)); });
      dust.position.y = Math.sin(now / 5000) * 0.5;
      flicker(now);
      draw();
      if (mode === 'lesson' && (settling || dirty)) { dirty = false; onFrame(); }
      if (mode === 'map') {
        const W = canvas.clientWidth, H = canvas.clientHeight;
        onFrame(stops.map(s => {
          v.set(s.cx, s.y + CELL * 0.5, s.cz).project(camera);
          return [Math.round((v.x * 0.5 + 0.5) * W * 10) / 10, Math.round((-v.y * 0.5 + 0.5) * H * 10) / 10];
        }));
      }
    }
    frames++; since += dt; first = false;
    if (since >= 1) { onFps(Math.round(frames / since)); frames = 0; since = 0; }
    raf = requestAnimationFrame(tick);
  };

  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  return {
    start() { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(tick); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    resize,
    setState(s) {
      state = s;
      setTrail(stops[s.here].at);
      lights();
    },
    startIntro(on) {
      mode = 'intro'; active = -1; introMs = 0; sim.n = -1; introOn = on;
    },
    seek: drawIntro,
    // Draws a lesson room from a pose alone: no clock and no easing, so a frame never depends on the one before it. `lit` is the room's torch and the explorer's own light (0 is out).
    seekLesson(pose) {
      const floor = level.get(key(Math.round(pose.at[0]), Math.round(pose.at[1]))) ?? stops[active].y;
      const st = poseState(pose, stops[active], floor, canvas.clientWidth, canvas.clientHeight, pad, camera.fov);
      turned = st.turned;
      Object.assign(goal, st.camera.goal);
      camera.setViewOffset(...st.camera.offset);
      Object.assign(cam, goal);
      heroBase = floor;
      hero.rotation.y = st.hero.yaw;
      hero.position.set(...st.hero.pos);
      setCovers(st.open);
      doorMark.visible = !!st.door;
      if (st.door) doorMark.position.set(...st.door);
      flames.forEach((p, i) => { p.userData.lit = i === active ? st.flames.room : st.flames.rest; });
      if (warrior) { warrior.pose(st.moving ? 'Walk_Loop' : 'Idle_Loop'); warrior.mixer.setTime(st.clock); }
      dust.position.y = 0;
      aim(); flicker(0);
      if (warrior) warrior.light.intensity *= st.lit;
      draw();
    },
    setMode(m) {
      if (mode === 'intro' && m !== 'intro') {
        setTrail(stops[state.here].at);
        heroPos = heroGoal = state.at; placeHero(1);
      }
      mode = m;
      if (m !== 'map' && m !== 'lesson') { active = -1; camera.clearViewOffset(); }
      doorMark.visible = false;
      trail.visible = m !== 'lesson';
      props.forEach(o => { o.visible = m !== 'lesson'; });
      if (m === 'map') frame();
    },
    lesson(stop) {
      active = stop; turned = 0; this.setMode('lesson'); frame(); lights();
    },
    setPad(top, bottom, right) { pad = [top, bottom, right]; if (mode === 'lesson') frame(); },
    turn(rad) { turned = clampTurn(rad); goal.yaw = BASE_YAW + turned; dirty = true; return turned; },
    put(x, z) {
      const dx = wx(x) - hero.position.x, dz = wz(z) - hero.position.z;
      if (Math.abs(dx) + Math.abs(dz) > 1e-4) hero.rotation.y = Math.atan2(dx, dz);
      heroBase = level.get(key(Math.round(x), Math.round(z))) ?? stops[active].y;
      hero.position.set(wx(x), heroBase, wz(z));
      lastPut = performance.now(); fall = null; dirty = true;
    },
    fall(ms) { fall = { t0: performance.now(), ms }; },
    cover(open) { setCovers(open ?? covers.pits); dirty = true; },
    // Opens the lid of the chest on map cell [x, z] by `rad` about its back hinge; 0 is the shut chest every other page draws.
    lid(x, z, rad) {
      const i = chests.findIndex(c => c[0] === x && c[1] === z);
      if (i < 0 || !lids.mesh) return;
      lids.mesh.setMatrixAt(i, M.copy(lids.base[i]).multiply(LID.makeRotationX(-rad)));
      lids.mesh.instanceMatrix.needsUpdate = true; dirty = true;
    },
    project(x, z) {
      v.set(wx(x), stops[active].y, wz(z)).project(camera);
      return [(v.x * 0.5 + 0.5) * canvas.clientWidth, (-v.y * 0.5 + 0.5) * canvas.clientHeight];
    },
    focus(i) { active = i; frame(); },
    stand(at) { heroPos = heroGoal = at; placeHero(1); },
    walk(to) {
      heroGoal = to;
      if (calm) { heroPos = to; placeHero(1); return Promise.resolve(); }
      return new Promise(r => { arrive = r; });
    },
    pick(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2((clientX - r.left) / r.width * 2 - 1, -(clientY - r.top) / r.height * 2 + 1), camera);
      return stops.findIndex(s => {
        ground.constant = -s.y;
        return ray.ray.intersectPlane(ground, hit) && Math.abs(hit.x - s.cx) <= s.w * CELL / 2 && Math.abs(hit.z - s.cz) <= s.d * CELL / 2;
      });
    },
    async addHero() {
      const [ranger, anims] = await heroFiles;
      warrior = makeHero(THREE, ranger, anims, env);
      Object.assign(warrior.light, { intensity: 13, distance: 15, decay: 2, castShadow: shadows });
      warrior.light.shadow.mapSize.set(512, 512);
      warrior.light.shadow.bias = -0.01;
      warrior.light.shadow.camera.near = 0.3;
      warrior.flame.add(halo(3.5));
      hero.add(warrior.root);
    },
  };
}
