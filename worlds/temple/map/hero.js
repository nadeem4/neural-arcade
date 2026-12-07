// The warrior: the CC0 Quaternius Ranger body and Universal Animation Library clips,
// with armour, sword, shield and torch built here and pinned to his bones.
export function makeHero(THREE, ranger, anims, envMap) {
  const root = ranger.scene;
  root.traverse(o => {
    if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; }
    if (/Head_Hood/.test(o.name)) o.visible = false;
  });
  root.updateMatrixWorld(true);

  const steel = new THREE.MeshStandardMaterial({ color: 0xaab2bc, metalness: 0.9, roughness: 0.34, envMap, envMapIntensity: 1.1 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: 0.6, roughness: 0.6, envMap, envMapIntensity: 0.5 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9973a, metalness: 0.9, roughness: 0.4, envMap });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x8e1f1f, roughness: 0.85 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a3d24, roughness: 0.8 });
  const black = new THREE.MeshBasicMaterial({ color: 0x050505 });

  const bone = n => root.getObjectByName(n);
  const at = n => bone(n).getWorldPosition(new THREE.Vector3());
  const part = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true;
    return m;
  };
  // Parts are laid out in world space on the rest pose, then handed to a bone, which keeps them where they are.
  const pin = (name, group) => { root.add(group); group.updateMatrixWorld(true); bone(name).attach(group); return group; };

  const head = at('Head'), neck = at('neck_01');
  const hs = head.y - neck.y;
  const r = hs * 1.25;
  const helm = new THREE.Group();
  helm.position.copy(head);
  helm.add(
    part(new THREE.SphereGeometry(r, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), steel, 0, r * 0.95, r * 0.12, 1, 1.05, 1.12),
    part(new THREE.CylinderGeometry(r, r * 0.9, r * 1.25, 24), steel, 0, r * 0.33, r * 0.12, 1, 1, 1.12),
    part(new THREE.BoxGeometry(r * 1.5, r * 0.16, r * 0.3), black, 0, r * 0.62, r * 1.12),
    part(new THREE.BoxGeometry(r * 0.16, r * 1.25, r * 0.2), steel, 0, r * 0.4, r * 1.2),
    part(new THREE.CylinderGeometry(r * 1.03, r * 1.03, r * 0.12, 24), brass, 0, r * 0.95, r * 0.12, 1, 1, 1.12),
    part(new THREE.CylinderGeometry(r * 0.95, r * 1.55, r * 0.9, 20), dark, 0, -r * 0.6, r * 0.05, 1, 1, 0.9),
    part(new THREE.BoxGeometry(r * 0.2, r * 0.75, r * 1.9), cloth, 0, r * 2.05, -r * 0.05),
  );
  pin('Head', helm);

  const chest = at('spine_03'), waist = at('spine_01');
  const th = (chest.y - waist.y) * 2.1;
  const sw = Math.abs(at('upperarm_l').x - at('upperarm_r').x);
  const cuirass = new THREE.Group();
  cuirass.position.set(0, (chest.y + waist.y) / 2 + th * 0.12, chest.z);
  cuirass.add(
    part(new THREE.CylinderGeometry(sw * 0.56, sw * 0.44, th, 20), steel, 0, 0, 0, 1, 1, 0.72),
    part(new THREE.CylinderGeometry(sw * 0.455, sw * 0.455, th * 0.1, 20), brass, 0, -th * 0.5, 0, 1, 1, 0.74),
    part(new THREE.BoxGeometry(sw * 0.07, th * 0.9, sw * 0.05), brass, 0, 0, sw * 0.385),
  );
  pin('spine_02', cuirass);

  for (const side of ['l', 'r']) {
    const s = at(`upperarm_${side}`);
    const p = new THREE.Group();
    p.position.set(s.x * 1.06, s.y + sw * 0.03, s.z);
    p.add(
      part(new THREE.SphereGeometry(sw * 0.25, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), steel, 0, 0, 0, 1.05, 0.8, 1.15),
      part(new THREE.TorusGeometry(sw * 0.255, sw * 0.022, 8, 22), brass, 0, 0, 0, 1.05, 1.15, 1),
    );
    p.children[1].rotation.x = Math.PI / 2;
    pin(`upperarm_${side}`, p);
  }

  const height = head.y + r * 2;
  const hr = at('hand_r');
  const sword = new THREE.Group();
  sword.position.copy(hr);
  const L = height * 0.5;
  sword.add(
    part(new THREE.BoxGeometry(L * 0.065, L, L * 0.014), steel, 0, L * 0.58, 0),
    part(new THREE.BoxGeometry(L * 0.3, L * 0.035, L * 0.05), brass, 0, L * 0.07, 0),
    part(new THREE.CylinderGeometry(L * 0.022, L * 0.022, L * 0.2, 10), wood, 0, -L * 0.04, 0),
    part(new THREE.SphereGeometry(L * 0.04, 10, 8), brass, 0, -L * 0.15, 0),
  );
  pin('hand_r', sword);
  sword.rotation.set(0, 0, -Math.PI / 2);

  const hl = at('hand_l');
  const torch = new THREE.Group();
  torch.position.copy(hl);
  const T = height * 0.3;
  const flame = part(new THREE.SphereGeometry(T * 0.13, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc35a }), 0, T * 0.78, 0, 1, 1.5, 1);
  flame.castShadow = false;
  const light = new THREE.PointLight(0xffa040, 1, 1, 1.7);
  light.position.set(0, T * 0.85, 0);
  torch.add(
    part(new THREE.CylinderGeometry(T * 0.045, T * 0.035, T, 8), wood, 0, T * 0.2, 0),
    part(new THREE.CylinderGeometry(T * 0.09, T * 0.055, T * 0.2, 10), dark, 0, T * 0.66, 0),
    flame, light,
  );
  pin('hand_l', torch);
  torch.rotation.set(Math.PI / 2, 0, 0);

  const shield = new THREE.Group();
  shield.position.set(0, chest.y, chest.z - sw * 0.42);
  const disc = part(new THREE.CylinderGeometry(sw * 0.62, sw * 0.62, sw * 0.06, 28), cloth, 0, 0, 0);
  const rim = part(new THREE.TorusGeometry(sw * 0.62, sw * 0.035, 8, 32), steel, 0, 0, -sw * 0.01);
  const boss = part(new THREE.SphereGeometry(sw * 0.16, 14, 10), brass, 0, 0, -sw * 0.03, 1, 1, 0.6);
  disc.rotation.x = Math.PI / 2;
  shield.add(disc, rim, boss);
  shield.rotation.z = 0.25;
  pin('spine_03', shield);

  const mixer = new THREE.AnimationMixer(root);
  const torchArm = /^(clavicle|upperarm|lowerarm|hand)_l\./;
  const clips = {};
  for (const clip of anims.animations) {
    // Positions come from another body, so only the hips keep theirs.
    clip.tracks = clip.tracks.filter(t => !/\.(position|scale)$/.test(t.name) || /^pelvis\.position$/.test(t.name));
    clips[clip.name] = clip;
  }
  // The left arm always holds the torch up, so the body clips leave that arm alone.
  const hold = clips.Idle_Torch_Loop.clone();
  hold.tracks = hold.tracks.filter(t => torchArm.test(t.name));
  mixer.clipAction(hold).play();
  const actions = {};
  for (const name of ['Walk_Loop', 'Idle_Loop']) {
    clips[name].tracks = clips[name].tracks.filter(t => !torchArm.test(t.name));
    actions[name] = mixer.clipAction(clips[name]);
  }
  let now = null;
  const play = name => {
    if (now === name) return;
    actions[name].reset().fadeIn(0.25).play();
    if (now) actions[now].fadeOut(0.25);
    now = name;
  };
  // No fade, so a pose depends only on the time the mixer is set to.
  const pose = name => {
    for (const n in actions) { actions[n].setEffectiveWeight(n === name ? 1 : 0); actions[n].play(); }
    now = name;
  };

  return { root, mixer, play, pose, light, flame, height };
}
