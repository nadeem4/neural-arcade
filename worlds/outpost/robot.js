// MuJoCo is z up, x forward. The body's origin is the axle.
export const R = 0.26;
export const DT = 0.01, FELL = 0.8, PAD = 3, DRAG = 0.01;
export const TORSO = { y: 0.92, h: 0.8 }, HEAD_Y = 1.6;

// A sim that never moves, for a lesson that does not step MuJoCo: the robot stands upright at the origin.
export const AT_REST = { s: { x: 0, v: 0, th: 0, w: 0 }, drag: DRAG, slope: 0, pose: i => ({ p: [0, [0, 0, .37, -.37][i], R], q: [1, 0, 0, 0] }) };

export const sec = v => v.toFixed(1);
export const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const deg = v => Math.round(Math.abs(v) * 180 / Math.PI);
export const clamp = (v, lim = 8) => Math.max(-lim, Math.min(lim, v));
// the balancing controller, steering toward position xt at speed vt
export const hold = (s, xt = 0, vt = 0) => clamp(60 * s.th + 14 * s.w + 6 * (s.x - xt) + 9 * (s.v - vt));

// drag: how hard the wheel bearings resist turning. slope: degrees the floor rises toward +x. load: extra kilograms on the torso
export const robotXml = ({ drag = DRAG, slope = 0, load = 0 } = {}) => `
<mujoco model="outpost-robot">
  <option timestep="0.002"/>
  <worldbody>
    <geom name="floor" type="plane" size="40 20 0.1" euler="0 ${-slope} 0"/>
    <body name="chassis" pos="0 0 ${R}">
      <freejoint name="root"/>
      <geom name="axle" type="capsule" fromto="0 -0.23 0 0 0.23 0" size="0.1" mass="0.6"/>
      <geom name="stem" type="cylinder" fromto="0 0 0.08 0 0 0.52" size="0.1" mass="0.3"/>
      <geom name="torso" type="box" pos="0 0 ${TORSO.y}" size="0.18 0.26 ${TORSO.h / 2}" mass="${1.6 + load}"/>
      <geom name="head" type="box" pos="0 0 ${HEAD_Y}" size="0.18 0.24 0.135" mass="0.5"/>
      <body name="wheel_l" pos="0 0.37 0">
        <joint name="hinge_l" type="hinge" axis="0 1 0" damping="${drag}"/>
        <geom type="cylinder" fromto="0 -0.04 0 0 0.04 0" size="${R}" mass="0.5"/>
      </body>
      <body name="wheel_r" pos="0 -0.37 0">
        <joint name="hinge_r" type="hinge" axis="0 1 0" damping="${drag}"/>
        <geom type="cylinder" fromto="0 -0.04 0 0 0.04 0" size="${R}" mass="0.5"/>
      </body>
    </body>
  </worldbody>
  <actuator>
    <motor name="motor_l" joint="hinge_l" ctrlrange="-8 8"/>
    <motor name="motor_r" joint="hinge_r" ctrlrange="-8 8"/>
  </actuator>
</mujoco>`;

// shortcut: never frees the model or data; a page builds one sim and calls reset(), add a free() if a page rebuilds sims
export const makeSim = (mj, opts) => {
  const { drag = DRAG, slope = 0 } = opts ?? {};
  const a = slope * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const model = mj.MjModel.from_xml_string(robotXml(opts)), data = new mj.MjData(model);
  // x and v are along the floor; th is the lean from upright, toward +x; w is how fast the lean changes
  const s = { x: 0, v: 0, th: 0, w: 0 };
  let shove = 0, shoveN = 0;
  const read = () => {
    const q = data.qpos, qv = data.qvel, [w, x, y, z] = [q[3], q[4], q[5], q[6]];
    s.th = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y));
    s.x = q[0] * ca + q[2] * sa; s.v = qv[0] * ca + qv[2] * sa; s.w = qv[4];
  };
  const reset = (th = 0, x = 0) => {
    mj.mj_resetData(model, data);
    const q = data.qpos; q[0] = x * ca - R * sa; q[1] = 0; q[2] = x * sa + R * ca;
    q[3] = Math.cos(th / 2); q[4] = 0; q[5] = Math.sin(th / 2); q[6] = 0;
    shove = 0; mj.mj_forward(model, data); read();
  };
  // one 10 ms tick is five MuJoCo steps with the same torque on both wheels
  const tick = torque => {
    const c = data.ctrl; c[0] = torque; c[1] = torque;
    data.xfrc_applied[6] = shove > 0 ? shoveN : 0; if (shove > 0) shove--;
    for (let i = 0; i < 5; i++) mj.mj_step(model, data);
    read();
  };
  const push = (dir, newtons = 40) => { shove = 10; shoveN = dir * newtons; };
  // world position and orientation of body i (0 world, 1 chassis, 2 and 3 the wheels), for the picture
  const pose = i => ({ p: data.xpos.subarray(3 * i, 3 * i + 3), q: data.xquat.subarray(4 * i, 4 * i + 4) });
  reset(0);
  return { s, drag, slope, reset, tick, push, pose };
};
