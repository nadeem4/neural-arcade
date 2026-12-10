import { NO_3D } from './says.js';

export { STOPS } from './stops.js';
export { makeSim, hold, clamp, sec, count, deg, DT, FELL, PAD, DRAG } from './robot.js';
export { LAB, makeLab } from './lab.js';
export { loadMujoco } from './mujoco.js';
export { ship, keepBest } from './ship.js';
export { fk, ik, frame, unframe, L1, REACH } from './arm.js';

const hasGl2 = () => !!document.createElement('canvas').getContext('webgl2');

// Mounts `make(kit)` on the outpost stage (play.js). Three, the scene and MuJoCo load only where WebGL 2 exists; `{ physics: false }` leaves MuJoCo out for a lesson that never steps it.
export const mount = (root, make, opts) => {
  if (hasGl2()) return import('./play.js').then(m => m.play(root, make, opts));
  const box = root.querySelector('[data-st="box"]');
  box.innerHTML = `<p class="st-note">${NO_3D}</p>`;
  box.classList.remove('st-wait');
};
