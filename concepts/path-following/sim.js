import { count } from '../../worlds/outpost/index.js';

export const P = [[0, 0], [4, 0], [4, 3], [0, 3]];
export const V = 1.2, TAU = .25, WM = 2, LIM = 30, FLIPS = 3;
const DT = .01;
export const YARD = [6, 5], OFF = 1;
export const NEAR = .5, FAR = 2.2, MIN_AIM = .2, MAX_AIM = 3, AIM_STEP = .1;
const TIMEOUT = 40;

const segs = [];
for (let i = 0, s = 0; i < 3; i++) {
  const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
  segs.push({ a: P[i], b: P[i + 1], l, s }); s += l;
}

const END = segs[2].s + segs[2].l;

const at = s => {
  const q = segs.find(q => s <= q.s + q.l) || segs[2], t = Math.min(1, (s - q.s) / q.l);
  return [q.a[0] + (q.b[0] - q.a[0]) * t, q.a[1] + (q.b[1] - q.a[1]) * t];
};

// The gap to the nearest stretch of path within a short way of where the robot already is, and how far along the path that stretch is.
const near = (x, y, from) => {
  let best = 9, bs = from;
  for (const q of segs) {
    const dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], t = Math.max(0, Math.min(1, ((x - q.a[0]) * dx + (y - q.a[1]) * dy) / (q.l * q.l)));
    const d = Math.hypot(x - q.a[0] - dx * t, y - q.a[1] - dy * t), s = q.s + t * q.l;
    if (s >= from - .05 && s < from + 1.5 && d < best) { best = d; bs = s; }
  }
  return [best, bs];
};

export const fresh = L => ({ L, x: 0, y: .2, th: 0, w: 0, sp: 0, dev: 0, ch: 0, last: 0, t: 0, aim: at(L), trace: [[0, .2]], on: true });

// One tick of the follower: aim at the path point L ahead, command a turn toward it, let the motors reach that turn with a lag of TAU, and move.
export const step = r => {
  const [d, sp] = near(r.x, r.y, r.sp), aim = at(sp + r.L);
  const dx = aim[0] - r.x, dy = aim[1] - r.y, bearing = Math.atan2(dy, dx);
  const al = Math.atan2(Math.sin(bearing - r.th), Math.cos(bearing - r.th));
  const wc = Math.max(-WM, Math.min(WM, V * 2 * Math.sin(al) / (Math.hypot(dx, dy) || 1e-6)));
  let { ch, last } = r;
  if (Math.abs(wc) > .15) { const sg = Math.sign(wc); if (last && sg !== last) ch++; last = sg; }
  const w = r.w + (wc - r.w) * DT / TAU, th = r.th + w * DT, x = r.x + V * Math.cos(th) * DT, y = r.y + V * Math.sin(th) * DT, t = r.t + DT;
  const done = sp >= END - .15 || t > TIMEOUT, keep = Math.round(t * 100) % 5 === 0;
  return { ...r, x, y, th, w, t, sp, aim, ch, last, dev: Math.max(r.dev, d), trace: keep || done ? [...r.trace, [x, y]] : r.trace, on: !done };
};

const cm = d => Math.round(d * 100);
export const result = r => ({ L: r.L, cm: cm(r.dev), ch: r.ch, trace: r.trace });

export const drive = L => {
  let r = fresh(L);
  while (r.on) r = step(r);
  return result(r);
};

export const passed = q => q.cm <= LIM && q.ch <= FLIPS;
export const midMiss = q => (q.ch > FLIPS ? 'It wobbled.' : 'It cut the corners.');

const metres = L => `${L.toFixed(1)} metres`;
const lead = q => `Aiming ${metres(q.L)} ahead, the steering changed direction ${count(q.ch, 'time')} and the robot strayed up to ${q.cm} centimetres from the path`;

export const WORDS = {
  alt: 'A path with two corners seen from above, and a robot driving along it, aiming at a point ahead of it',
  label: L => `Aim ${metres(L)} ahead`,
  chipAim: L => `Aim ${L.toFixed(1)} m ahead`,
  chipRun: r => `Farthest from the path ${r.cm} cm, steering flips ${r.ch}`,
  goal: 'goal',
  open: {
    story: 'Station 4: the cargo maze',
    title: 'A plan is not a motion',
    start: 'Start',
    body: 'The planner has drawn a path with two corners. Now the robot has to drive along it. It does this by aiming at a point a little way ahead on the path and steering toward it. You choose how far ahead that point is. The robot here is a simple model of a robot, not the balancing robot of lessons 1 to 5.',
    rules: [
      ['flag', 'The dashed line is the path. The gold ring is the point the robot aims at.'],
      ['loop', `The robot goes ${V} metres each second, and its motors take ${TAU} seconds to follow a steering command.`],
      ['alert', `To pass, stay within ${LIM} centimetres of the path and change steering direction no more than ${FLIPS} times.`],
    ],
  },
  closeTitle: 'Aim close',
  closeTask: `Turn the Aim dial down to ${metres(NEAR)} or less, then press Drive.`,
  closeTale: q => `${lead(q)}. It wobbled.`,
  closeMeans: `Aiming at a point just ahead turns every small error into a sharp correction. The motors answer ${TAU} seconds late, so each correction arrives too late and pushes the robot the other way.`,
  closeNext: `Press <b>Next</b>, turn the <b>Aim</b> dial up to ${metres(FAR)} or more, then press <b>Drive</b>. What goes wrong when the robot aims far ahead?`,
  farTitle: 'Aim far',
  farTask: `Now turn the Aim dial up to ${metres(FAR)} or more, then press Drive.`,
  farTale: q => `${lead(q)}. It did not wobble, but it cut the corners.`,
  farMeans: 'A point far ahead lies beyond the corner, so the robot starts turning early and takes the corner on the inside. The drive is smooth, but it is not on the path.',
  farNext: 'Press <b>Next</b>, turn the <b>Aim</b> dial to a distance between the two, then press <b>Drive</b>. Is there a distance that passes both limits?',
  midTitle: 'Find the middle',
  midTask: last => `Find an aim distance that passes both limits: within ${LIM} centimetres of the path and at most ${FLIPS} changes of steering direction.${last ? ` Your last drive strayed ${last.cm} centimetres and changed direction ${last.ch} times${passed(last) ? '.' : `. ${midMiss(last)}`}` : ''}`,
  midTale: q => `${lead(q)}. That passes both limits.`,
  midHead: ['Aim distance', 'Strayed', 'Steering changes', 'Passed'],
  midRow: q => [`${q.L.toFixed(1)} m`, `${q.cm} cm`, q.ch, passed(q) ? 'yes' : 'no'],
  midMeans: 'The aim distance is a trade. Too near and the robot wobbles, too far and it cuts corners. A middle range passes both limits, and where it lies depends on the robot and how fast its motors answer.',
  driveBtn: 'Drive',
  midNext: 'Press <b>Next</b> to see the three layers behind the drive. What did the planner, the follower and the motors each do?',
  layersTitle: 'Three layers',
  layersTale: 'The path was good in every drive. What changed was the follower that turned the path into steering, and the robot behaved differently each time.',
  layersHead: ['Layer', 'Its job', 'What you saw'],
  layersRows: (close, far, pass) => [
    ['The planner', 'Picks the path: the corners to go through', 'It drew the same path every time'],
    ['The follower', 'Turns the path into a speed and a turn', `Aim ${close.L.toFixed(1)} m: ${close.ch} direction changes. Aim ${far.L.toFixed(1)} m: ${far.cm} cm off the path. Aim ${pass.L.toFixed(1)} m: passed`],
    ['Feedback on the motors', 'Makes the wheels really do the speed and turn asked for', `Its ${TAU} seconds of lateness is why aiming close wobbled`],
  ],
  layersMeans: 'A robot is layers. The planner picks a path, a follower turns it into speeds, and feedback turns speeds into motor force.',
};
