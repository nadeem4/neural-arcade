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
