import { NO_3D } from './says.js';

export { STOPS } from './stops.js';
export { makeSim, hold, clamp, sec, count, deg, DT, FELL, PAD, DRAG } from './robot.js';
export { loadMujoco } from './mujoco.js';

const hasGl2 = () => !!document.createElement('canvas').getContext('webgl2');

// Mounts `make(kit)` on the outpost stage (play.js). Three, the scene and MuJoCo load only where WebGL 2 exists.
export const mount = (root, make) => {
  if (hasGl2()) return import('./play.js').then(m => m.play(root, make));
  const box = root.querySelector('[data-st="box"]');
  box.innerHTML = `<p class="st-note">${NO_3D}</p>`;
  box.classList.remove('st-wait');
};
