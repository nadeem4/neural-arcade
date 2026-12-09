import * as THREE from 'three';

export const canvasTex = (w, h, paint) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};

export const M3 = (color, rough = .7, metal = 0, extra) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, envMapIntensity: .9, ...extra });

export const put = (parent, geo, material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, material);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
  parent.add(o);
  return o;
};

export const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const CYL = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);

export const rbox = (w, h, d, r = .06, b = .025) => {
  const W = w / 2 - b, H = h / 2 - b, q = Math.min(r, W, H), sh = new THREE.Shape();
  sh.moveTo(-W + q, -H); sh.lineTo(W - q, -H); sh.quadraticCurveTo(W, -H, W, -H + q); sh.lineTo(W, H - q); sh.quadraticCurveTo(W, H, W - q, H);
  sh.lineTo(-W + q, H); sh.quadraticCurveTo(-W, H, -W, H - q); sh.lineTo(-W, -H + q); sh.quadraticCurveTo(-W, -H, -W + q, -H);
  return new THREE.ExtrudeGeometry(sh, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 }).center();
};

// The dusk both outpost scenes share: sky, stars, moon and the three lights. `stars` is [lowest, spread] in radians of height, `moon` is [x, y, z, size], `sun` and `rim` place the two directional lights. Returns what the caller builds on.
export function dusk(scene, rnd, { stars: [lo, spread], moon: [mx, my, mz, size], hemi, sun: s, rim: r }) {
  const sky = canvasTex(8, 512, (g, w, h) => {
    const k = g.createLinearGradient(0, 0, 0, h);
    for (const [p, c] of [[0, '#05040f'], [.2, '#120f2e'], [.34, '#3a1d4f'], [.43, '#8a3a52'], [.485, '#f08a4b'], [.505, '#ffc27a'], [.53, '#5a2740'], [.62, '#1b1030'], [1, '#07050f']]) k.addColorStop(p, c);
    g.fillStyle = k; g.fillRect(0, 0, w, h);
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, depthWrite: false })));
  const pos = new Float32Array(700 * 3);
  for (let i = 0; i < 700; i++) {
    const a = rnd() * Math.PI * 2, e = lo + rnd() * spread;
    pos.set([Math.cos(e) * Math.sin(a) * 380, Math.sin(e) * 380, Math.cos(e) * Math.cos(a) * 380], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff1dc, size: 1.6, sizeAttenuation: false, transparent: true, opacity: .8, depthWrite: false, fog: false })));
  const moonTex = canvasTex(256, 256, (g, w) => {
    const rad = w / 2;
    let k = g.createRadialGradient(rad * .7, rad * .75, rad * .1, rad, rad, rad * .96);
    k.addColorStop(0, '#ffe2c2'); k.addColorStop(.6, '#d98a66'); k.addColorStop(1, '#5a2a3a');
    g.fillStyle = k; g.beginPath(); g.arc(rad, rad, rad * .96, 0, 7); g.fill();
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(40,10,30,.35)';
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rnd() * w, rnd() * w, 8 + rnd() * 26, 5 + rnd() * 14, rnd() * 3, 0, 7); g.fill(); }
    k = g.createLinearGradient(w * .3, 0, w, w); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(1, 'rgba(10,4,20,.92)'); g.fillStyle = k; g.fillRect(0, 0, w, w);
  });
  const moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, depthWrite: false }));
  moonSprite.position.set(mx, my, mz); moonSprite.scale.setScalar(size); scene.add(moonSprite);
  const glowTex = canvasTex(128, 128, (g, w) => {
    const k = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(.25, 'rgba(255,255,255,.5)'); k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k; g.fillRect(0, 0, w, w);
  });
  scene.add(new THREE.HemisphereLight(0x8f86e0, 0x5a2a1c, hemi));
  const sun = new THREE.DirectionalLight(0xffb37a, 3.6);
  sun.position.set(...s.at); sun.target.position.set(...s.to); sun.castShadow = true;
  Object.assign(sun.shadow, { bias: -.0004, normalBias: .04, radius: s.radius });
  Object.assign(sun.shadow.camera, s.camera);
  const rim = new THREE.DirectionalLight(0x6f8cff, r.k);
  rim.position.set(...r.at);
  scene.add(sun, sun.target, rim);
  return { glowTex, sun };
}

export function duskEnv(scene, renderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x140c1c);
  for (const [w, h, col, k, x, y, z] of [[40, 40, 0x8a7ad8, 1.2, 0, 16, 0], [14, 7, 0xffb070, 8, -12, 5, 8], [10, 6, 0x6f8cff, 3, 12, 5, -8]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    p.position.set(x, y, z); p.lookAt(0, 1, 0); env.add(p);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, 0).texture;
}

export function kitMaterials(atlas) {
  return {
    kitMat: new THREE.MeshStandardMaterial({ map: atlas, roughness: .62, metalness: 0, envMapIntensity: .8 }),
    landMat: new THREE.MeshStandardMaterial({ map: atlas, color: 0xe6d2cc, roughness: .9, metalness: 0, envMapIntensity: .5 }),
  };
}

// Draws `model`'s meshes once per tile matrix. Returns the model's first uv, the one atlas texel of its ground colour.
export function groundTiles(scene, model, tiles, landMat) {
  let texel;
  model.updateMatrixWorld(true);
  model.traverse(m => {
    if (!m.isMesh) return;
    texel ??= m.geometry.attributes.uv.array.slice(0, 2);
    const ground = new THREE.InstancedMesh(m.geometry, landMat, tiles.length);
    tiles.forEach((t, k) => ground.setMatrixAt(k, t.clone().multiply(m.matrixWorld)));
    ground.receiveShadow = true;
    scene.add(ground);
  });
  return texel;
}
