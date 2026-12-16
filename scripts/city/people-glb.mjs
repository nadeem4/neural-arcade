// Shrinks the Quaternius Ultimate Modular Men and Women characters (CC0) into the .glb files in games/city/art/people/.
// Usage: node scripts/city/people-glb.mjs <women folder> <men folder>   (the folders hold the original .gltf files)
// Each output keeps the 62-joint skeleton, only the clips the loader bakes, and ONE skinned primitive: every mesh merged,
// its flat material colours baked into COLOR_0, so a baked frame is one draw call. Normals and UVs are dropped (the loader
// recomputes normals; nothing is textured).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../games/city/art/people');
const CLIPS = ['Walk', 'Idle', 'Run_Back'];
const PEOPLE = [
  ['woman-casual', 0, 'Casual'], ['woman-suit', 0, 'Suit'],
  ['man-hoodie', 1, 'Casual_Hoodie'], ['man-suit', 1, 'Suit'],
];
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, BYTES = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };

function convert(src) {
  const j = JSON.parse(readFileSync(src, 'utf8'));
  const bin = Buffer.from(j.buffers[0].uri.split(',')[1], 'base64');
  const raw = (i) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView];
    const n = a.count * SIZE[a.type] * BYTES[a.componentType], at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
    return { a, bytes: bin.subarray(at, at + n) };
  };

  const BODY = /_(Body|Feet|Head|Legs)$/; // the men's Suit also has a held Pistol mesh
  const meshNodes = j.nodes.flatMap((n, i) => (n.mesh !== undefined && BODY.test(n.name) ? [i] : []));
  const keep = j.nodes.map((_, i) => i).filter((i) => j.nodes[i].mesh === undefined), remap = new Map(keep.map((o, i) => [o, i]));
  const parent = j.nodes.findIndex((n) => n.children?.includes(meshNodes[0]));
  const nodes = keep.map((o) => {
    const { mesh, skin, ...n } = j.nodes[o];
    if (n.children) n.children = n.children.filter((c) => remap.has(c)).map((c) => remap.get(c));
    return n;
  });

  const pos = [], joints = [], weights = [], color = [], index = [], seen = new Map();
  let base = 0;
  for (const m of meshNodes.map((i) => j.meshes[j.nodes[i].mesh])) {
    for (const p of m.primitives) {
      const P = raw(p.attributes.POSITION), J = raw(p.attributes.JOINTS_0), W = raw(p.attributes.WEIGHTS_0), I = raw(p.indices);
      if (J.a.componentType !== 5121 || I.a.componentType !== 5123) throw new Error(`${src}: joints must be u8 and indices u16`);
      const rgb = j.materials[p.material].pbrMetallicRoughness.baseColorFactor.slice(0, 3).map((c) => Math.round(c * 255));
      const ix = new Uint16Array(I.bytes.buffer.slice(I.bytes.byteOffset, I.bytes.byteOffset + I.bytes.length));
      const w = new Float32Array(W.bytes.buffer.slice(W.bytes.byteOffset, W.bytes.byteOffset + W.bytes.length));
      const slot = new Map();
      const vertex = (v) => {
        if (slot.has(v)) return slot.get(v);
        const q = Array.from(w.subarray(v * 4, v * 4 + 4), (x) => Math.round(x * 255));
        q[q.indexOf(Math.max(...q))] += 255 - q.reduce((s, x) => s + x, 0);
        const at = P.bytes.subarray(v * 12, v * 12 + 12), jn = J.bytes.subarray(v * 4, v * 4 + 4);
        const key = `${at.toString('hex')}|${jn.toString('hex')}|${q}|${rgb}`;
        if (!seen.has(key)) { seen.set(key, base++); pos.push(Buffer.from(at)); joints.push(Buffer.from(jn)); weights.push(Buffer.from(q)); color.push(Buffer.from([...rgb, 255])); }
        slot.set(v, seen.get(key));
        return slot.get(v);
      };
      for (const v of ix) index.push(vertex(v));
    }
  }
  if (base > 65535) throw new Error(`${src}: ${base} vertices do not fit u16 indices`);

  const views = [], accessors = [];
  const add = (data, componentType, type, count, extra = {}) => {
    const byteOffset = views.reduce((s, v) => s + Math.ceil(v.byteLength / 4) * 4, 0);
    views.push({ buffer: 0, byteOffset, byteLength: data.length, data });
    accessors.push({ bufferView: views.length - 1, componentType, count, type, ...extra });
    return accessors.length - 1;
  };
  const positions = Buffer.concat(pos), pf = new Float32Array(positions.buffer.slice(positions.byteOffset, positions.byteOffset + positions.length));
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pf.length; i++) { lo[i % 3] = Math.min(lo[i % 3], pf[i]); hi[i % 3] = Math.max(hi[i % 3], pf[i]); }
  const attributes = {
    POSITION: add(positions, 5126, 'VEC3', base, { min: lo, max: hi }),
    JOINTS_0: add(Buffer.concat(joints), 5121, 'VEC4', base),
    WEIGHTS_0: add(Buffer.concat(weights), 5121, 'VEC4', base, { normalized: true }),
    COLOR_0: add(Buffer.concat(color), 5121, 'VEC4', base, { normalized: true }),
  };
  const indices = add(Buffer.from(Uint16Array.from(index).buffer), 5123, 'SCALAR', index.length);

  const copied = new Map(), copy = (i) => {
    if (!copied.has(i)) { const { a, bytes } = raw(i); copied.set(i, add(Buffer.from(bytes), a.componentType, a.type, a.count, { ...(a.min && { min: a.min, max: a.max }) })); }
    return copied.get(i);
  };
  const skin = j.skins[0];
  const outSkin = { joints: skin.joints.map((o) => remap.get(o)), inverseBindMatrices: copy(skin.inverseBindMatrices) };
  const animations = CLIPS.map((name) => {
    const a = j.animations.find((x) => x.name === name);
    return {
      name,
      samplers: a.samplers.map((s) => ({ input: copy(s.input), output: copy(s.output), interpolation: s.interpolation })),
      channels: a.channels.map((c) => ({ sampler: c.sampler, target: { node: remap.get(c.target.node), path: c.target.path } })),
    };
  });

  nodes.push({ name: 'Body', mesh: 0, skin: 0 });
  const bodyIndex = nodes.length - 1, host = nodes[remap.get(parent)];
  host.children = [...(host.children ?? []), bodyIndex];

  const total = views.reduce((s, v) => s + Math.ceil(v.byteLength / 4) * 4, 0), blob = Buffer.alloc(total);
  for (const v of views) v.data.copy(blob, v.byteOffset);
  const json = {
    asset: { version: '2.0', generator: 'scripts/city/people-glb.mjs' },
    scene: 0, scenes: [{ nodes: j.scenes[j.scene ?? 0].nodes.map((n) => remap.get(n)) }],
    nodes, skins: [outSkin], animations,
    meshes: [{ primitives: [{ attributes, indices, material: 0 }], extras: { parts: meshNodes.map((i) => j.nodes[i].name.split('_').pop()) } }],
    materials: [{ pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.9 } }],
    accessors, bufferViews: views.map(({ data, ...v }) => v), buffers: [{ byteLength: total }],
  };
  const text = Buffer.from(JSON.stringify(json)), pad = (4 - (text.length % 4)) % 4;
  const jsonChunk = Buffer.concat([text, Buffer.alloc(pad, 0x20)]);
  const head = Buffer.alloc(12), c1 = Buffer.alloc(8), c2 = Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + jsonChunk.length + 8 + total, 8);
  c1.writeUInt32LE(jsonChunk.length, 0); c1.writeUInt32LE(0x4e4f534a, 4);
  c2.writeUInt32LE(total, 0); c2.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, c1, jsonChunk, c2, blob]);
}

const [women, men] = process.argv.slice(2);
if (!women || !men) throw new Error('usage: node scripts/city/people-glb.mjs <women folder> <men folder>');
mkdirSync(OUT, { recursive: true });
for (const [name, who, file] of PEOPLE) {
  const glb = convert(join([women, men][who], `${file}.gltf`));
  writeFileSync(join(OUT, `${name}.glb`), glb);
  console.log(`${name}.glb ${(glb.length / 1024).toFixed(0)} KB`);
}
