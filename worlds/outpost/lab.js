import { R, TORSO, HEAD_Y } from './robot.js';

// The lab: the robot as plain arithmetic, no MuJoCo. It has the yard robot's shape (`s`, `reset`, `tick`, `push`, `pose`) so a controller runs in either.
// The body is robotXml's chassis: [mass, height of centre above the axle, inertia about its own centre] for the axle, stem, torso and head (a rod, a cylinder, two boxes).
const parts = load => [
  [0.6, 0, 0.6 * 0.1 ** 2 / 2],
  [0.3, 0.3, 0.3 * (3 * 0.1 ** 2 + 0.44 ** 2) / 12],
  [1.6 + load, TORSO.y, (1.6 + load) * (0.36 ** 2 + TORSO.h ** 2) / 12],
  [0.5, HEAD_Y, 0.5 * (0.36 ** 2 + 0.27 ** 2) / 12],
];
// `load` kilograms ride on the torso, as in the yard robot. `turn` is the body's inertia about the axle without its own mass at `arm`.
const bodyOf = load => {
  const P = parts(load), body = P.reduce((s, p) => s + p[0], 0), arm = P.reduce((s, p) => s + p[0] * p[1], 0) / body;
  return { body, arm, turn: P.reduce((s, p) => s + p[2] + p[0] * p[1] ** 2, 0) - body * arm ** 2 };
};
// `spin` is the two wheels' turning inertia as a mass at the rim (2 x half of 0.5 kg).
export const LAB = { R, ...bodyOf(0), wheels: 1.0, spin: 0.5, g: 9.81 };

// drag: wheel bearing resistance. load: extra kilograms on the torso. slope: degrees the floor rises toward +x; x and v run along it, th stays the lean from upright. dt: seconds per step of the rule; a tick is always 10 ms, made of 0.01 / dt steps.
export const makeLab = ({ drag = 0.01, load = 0, slope = 0, dt = 0.002 } = {}) => {
  const { wheels, spin, g } = LAB, { body: m, arm, turn } = bodyOf(load);
  const s = { x: 0, v: 0, th: 0, w: 0 };
  const a = slope * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  let shove = 0, shoveN = 0;
  // one step of the rule: forces, then accelerations, then speeds, then positions
  const step = (torque, h) => {
    const T = 2 * torque - 2 * drag * (s.v / R - s.w), F = shove > 0 ? shoveN : 0, c = Math.cos(s.th), sn = Math.sin(s.th);
    const A = m + wheels + spin, B = m * arm * Math.cos(s.th + a), D = turn + m * arm * arm;
    const e1 = T / R + m * arm * Math.sin(s.th + a) * s.w * s.w - (m + wheels) * g * sa + F * ca, e2 = -T + m * g * arm * sn + F * arm * c;
    const det = A * D - B * B, acc = (e1 * D - B * e2) / det, alpha = (A * e2 - B * e1) / det;
    s.v += acc * h; s.w += alpha * h; s.x += s.v * h; s.th += s.w * h;
  };
  return {
    s, drag, look: 'lab', step,
    reset(th = 0, x = 0) { s.x = x; s.v = 0; s.th = th; s.w = 0; shove = 0; },
    tick(torque) {
      const n = Math.round(0.01 / dt);
      for (let i = 0; i < n; i++) step(torque, 0.01 / n);
      if (shove > 0) shove--;
    },
    push(dir, newtons = 40) { shove = 10; shoveN = dir * newtons; },
    // the poses MuJoCo gives (z up): 1 is the chassis, 2 and 3 the wheels
    pose(i) {
      const h = (i === 1 ? s.th : s.x / R) / 2;
      return { p: [s.x, i === 1 ? 0 : i === 2 ? .37 : -.37, R], q: [Math.cos(h), 0, Math.sin(h), 0] };
    },
    // one step of `dt` by hand: the numbers before and after, and the lean acceleration it worked out
    explain(torque) {
      const before = { ...s }; step(torque, dt);
      return { before, after: { ...s }, alpha: (s.w - before.w) / dt };
    },
  };
};
