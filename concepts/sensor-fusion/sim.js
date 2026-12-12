import { clamp, count, deg, sec, DT, FELL, PAD } from '../../worlds/outpost/index.js';
import { mulberry32, randn } from '../../engine/rng.js';

export const LEAN = .03, SECONDS = 10;
export const SIG = .15, BIAS = .05;
const SEED = 5, TICKS = SECONDS / DT, GRAVITY = 9.81;
export const ACCEL_ONLY = 0, GYRO_ONLY = 1, BLEND = .99;
export const STEP = .005, DEFAULT = .9, MIN = .9;

// One drive from a robot the caller has stood up at a lean of LEAN. The controller reads every second tick (20 ms): the accelerometer gives the true lean plus noise plus the push of its own speeding up, the gyro the lean rate plus a steady bias, and the estimate follows the gyro by the share `a` and the accelerometer by the rest. step() returns the result when the robot falls, leaves the strip or the time is up.
export const trial = (sim, a) => {
  const { s } = sim, rnd = mulberry32(SEED);
  let k = 0, u = 0, est = 0, v0 = 0, sq = 0, n = 0;
  return {
    get u() { return u; },
    get est() { return est; },
    step() {
      if (k % 2 === 0) {
        const acc = s.th + SIG * randn(rnd) + .5 * (s.v - v0) / (2 * DT) / GRAVITY, gyro = s.w + BIAS;
        v0 = s.v;
        est = a * (est + gyro * DT * 2) + (1 - a) * acc;
        u = clamp(60 * est + 14 * gyro + 6 * s.x + 9 * s.v);
      }
      sim.tick(u); k++;
      if (Math.abs(s.th) < .3) { sq += (est - s.th) ** 2; n++; }
      const fell = Math.abs(s.th) > FELL, off = !fell && Math.abs(s.x) >= PAD;
      if (fell || off || k >= TICKS) return { a, fell, off, t: k * DT, rms: Math.sqrt(sq / Math.max(n, 1)) };
    },
  };
};

export const drive = (sim, a) => {
  sim.reset(LEAN);
  const t = trial(sim, a);
  let r;
  while (!(r = t.step()));
  return r;
};

export const ok = r => !r.fell && !r.off;

export const told = r => r.fell ? `fell after ${sec(r.t)} seconds` : r.off ? `ran off the strip after ${sec(r.t)} seconds` : `stayed up for the full ${SECONDS} seconds`;
const percent = a => (a * 100).toFixed(1);
const row = (name, r) => [name, told(r), `${count(deg(r.rms), 'degree')}`];

export const WORDS = {
  alt: 'The robot on a marked strip at the sensor mast, steering by two tilt sensors',
  open: {
    story: 'Station 3: the sensor mast',
    title: 'Two sensors, both wrong',
    start: 'Start',
    body: 'So far the robot knew its lean exactly. A real robot has to measure it, and every real sensor is wrong in its own way. Here are two of them, and a dial to mix them.',
    rules: [['alert', 'The accelerometer feels which way is down. It is right on average but shakes from reading to reading.'], ['loop', 'The gyro feels how fast the robot is turning. It is smooth, but it reads a little off, and the error adds up.'], ['percent', 'You choose how much to trust each one.']],
  },
  chips: {
    lean: d => `True lean ${count(d, 'degree')}`,
    says: d => `Sensors say ${count(d, 'degree')}`,
  },
  floatUp: 'The robot stayed up.',
  floatFell: 'The robot fell.',
  floatOff: 'The robot rolled off the strip.',
  dial: a => `Trust in the gyro: ${percent(a)} percent`,
  shakyTitle: 'The shaky sensor',
  shakyTask: `Let the robot balance for ${SECONDS} seconds using only the accelerometer.`,
  shakyBtn: 'Use the accelerometer only',
  shakyTale: r => `Using the accelerometer only, the robot ${told(r)}. While it was still upright, its readings were wrong by ${count(deg(r.rms), 'degree')} on average.`,
  shakyMeans: 'The controller treats every wrong reading as a real lean and pushes the wheels to fix it. The pushes shake the robot, and the shaking makes more wrong readings.',
  shakyNext: 'Press <b>Next</b>, then <b>Use the gyro only</b>. Is the smooth sensor better than the shaky one?',
  driftTitle: 'The drifting sensor',
  driftTask: 'Now use only the gyro. It tells the controller how the lean changes, and the controller adds those changes up to know the lean.',
  driftBtn: 'Use the gyro only',
  driftTale: r => `Using the gyro only, the robot ${told(r)}. Its idea of the lean was off by ${count(deg(r.rms), 'degree')} on average, because a small error added up with every second.`,
  driftMeans: 'The gyro reads a little wrong all the time, so the sum slowly leaves the truth. The robot trusts a lean that is not real and drives away to correct it.',
  driftNext: 'Press <b>Next</b>, move the <b>Trust in the gyro</b> dial, then press <b>Try this blend</b>. Can mixing the two sensors keep the robot up?',
  blendTitle: 'Find the blend',
  blendTask: `Move the Trust in the gyro dial and try again. Every 20 milliseconds the controller moves its estimate along with the gyro, then pulls it back toward the accelerometer by the share you leave. The dial starts at ${percent(DEFAULT)} percent trust in the gyro. Find a setting that keeps the robot up for ${SECONDS} seconds.`,
  blendBtn: 'Try this blend',
  blendTale: (r, accel, failed) => `At ${percent(r.a)} percent trust in the gyro the robot stayed up for ${SECONDS} seconds. The estimate was off by ${count(deg(r.rms), 'degree')} on average, against ${count(deg(accel.rms), 'degree')} from the accelerometer alone.${failed ? ` ${failed} other ${failed === 1 ? 'try' : 'tries'} failed.` : ''}`,
  blendMeans: 'Over one moment the gyro is better, so the estimate follows it. Over many moments the accelerometer is better, so it keeps pulling the estimate back to the truth. Mixed this way, each sensor covers the other fault.',
  blendNext: 'Press <b>Next</b> to compare the three runs. Which of them kept the robot up and on the strip?',
  endTitle: 'What blending bought',
  endTask: 'Compare the three runs.',
  endTale: 'The blend was the only one that kept the robot up and on the strip.',
  endMeans: 'Trust the fast sensor over a short time and the steady one over a long time. Blending two bad readings gives one good one.',
  table: ['Sensor', 'What happened', 'Average error'],
  rows: (accel, gyro, blend) => [row('Accelerometer only', accel), row('Gyro only', gyro), row('Blend', blend)],
};
