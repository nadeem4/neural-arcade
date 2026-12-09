import { R } from './robot.js';

// The lab: the robot as plain arithmetic, no MuJoCo. It has the yard robot's shape (`s`, `reset`, `tick`, `push`, `pose`) so a controller runs in either.
// Masses and heights are the yard robot's: the torso, head, stem and axle weigh `body` kilograms with their centre `arm` metres above the axle, the two wheels `wheels`.
// `spin` is the wheels' turning inertia as a mass at the rim, and `turn` the body's inertia about the axle without its own mass, from the yard's boxes and cylinders.
export const LAB = { R, body: 3.0, wheels: 1.0, spin: 0.5, arm: 0.709, turn: 0.71, g: 9.81 };

// drag: wheel bearing resistance. dt: seconds per step of the rule; a tick is always 10 ms, made of 0.01 / dt steps.
export const makeLab = ({ drag = 0.01, dt = 0.002 } = {}) => {
  const { wheels, spin, arm, turn, g, body: m } = LAB;
  const s = { x: 0, v: 0, th: 0, w: 0 };
  let shove = 0, shoveN = 0;
  // one step of the rule: forces, then accelerations, then speeds, then positions
  const step = (torque, h) => {
    const T = 2 * torque - 2 * drag * (s.v / R - s.w), F = shove > 0 ? shoveN : 0, c = Math.cos(s.th), sn = Math.sin(s.th);
    const A = m + wheels + spin, B = m * arm * c, D = turn + m * arm * arm;
    const e1 = T / R + m * arm * sn * s.w * s.w + F, e2 = -T + m * g * arm * sn + F * arm * c;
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
    // one step of `dt` by hand: the numbers before and after, and the acceleration it worked out
    explain(torque) {
      const before = { ...s }; step(torque, dt);
      return { before, after: { ...s }, acc: (s.v - before.v) / dt, alpha: (s.w - before.w) / dt };
    },
  };
};
