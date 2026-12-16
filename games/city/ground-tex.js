// Ground textures: the CC0 asphalt, paving and grass photos laid over the street by world position in the shader, so the merged street meshes need no UVs.
import * as THREE from '../../assets/vendor/three/three.module.min.js';

export function groundTexture(image, anisotropy) {
  const tex = new THREE.Texture(image);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

// A top-down shade map of the city: white where a building stands, blurred outward, so the ground can darken toward walls.
export function shadeMap(city) {
  const S = 2048, W = city.cols * city.cellM, H = city.rows * city.cellM;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.userData.size = [W, H];
  if (!('filter' in ctx)) return tex; // no canvas blur here: a flat black map, never hard-edged shade
  ctx.filter = `blur(${Math.round(7 * S / W)}px)`; // about 7 m of falloff
  ctx.fillStyle = '#fff';
  for (const b of city.buildings ?? []) {
    if ((b.minH ?? 0) > 0) continue;
    ctx.beginPath();
    b.ring.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x / W * S, S - y / H * S));
    ctx.closePath(); ctx.fill();
  }
  return tex;
}

// Lays `tex` on a ground material by world position: `metres` is how much ground one tile covers.
// A second, much larger read of the same texture shades the first, so the tiling does not show from the map.
export function paintGround(mat, tex, metres, shade) {
  mat.map = tex;
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTile = { value: 1 / metres };
    s.uniforms.uShade = { value: shade }; s.uniforms.uShadeSize = { value: new THREE.Vector2(...shade.userData.size) };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTile;\nuniform vec2 uShadeSize;\nvarying vec2 vGroundUv;\nvarying vec2 vShadeUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec2 gxz = (modelMatrix * vec4(position, 1.0)).xz;\nvGroundUv = gxz * uTile;\nvShadeUv = vec2(gxz.x, -gxz.y) / uShadeSize;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uShade;\nvarying vec2 vGroundUv;\nvarying vec2 vShadeUv;')
      .replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vGroundUv);\ndiffuseColor.rgb *= 0.72 + 0.5 * texture2D(map, vGroundUv * 0.137 + 0.31).g;\ndiffuseColor.rgb *= 1.0 - 0.62 * smoothstep(0.02, 0.75, texture2D(uShade, vShadeUv).r);');
  };
  mat.customProgramCacheKey = () => 'ground';
}
