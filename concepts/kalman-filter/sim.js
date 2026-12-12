import { hold, count, DT } from '../../worlds/outpost/index.js';
import { mulberry32, randn } from '../../engine/rng.js';

export const START = -2, TICKS = 480;
const GOAL = 2, SPEED = .9;
const SLIP = 1.1, WHEEL_NOISE = .003, SPREAD = .05, PROCESS = .03;
export const EVERY = 20, ROUND_TICKS = 60, ROUNDS = 3;
export const MIN = 2, MAX = 40, DEFAULT = 10, QUIET = 8, NOISY = 30, AUTO_QUIET = 3, AUTO_NOISY = 35;
const WHEEL_SEED = 3, SENSOR_SEED = 9, TICK_SPREAD = PROCESS ** 2 * DT / .2;

export const predict = (g, moved) => ({ est: g.est + moved, P: g.P + TICK_SPREAD });
export const measure = (x, sig, rnd) => x + sig * randn(rnd);
export const blend = (g, z, sig) => {
  const K = g.P / (g.P + sig * sig);
  return { est: g.est + K * (z - g.est), P: g.P * (1 - K), K };
};

const rms = (errs, i) => Math.sqrt(errs.reduce((a, e) => a + e[i] ** 2, 0) / errs.length);

// One drive along the strip with the sensor noise `cm` centimetres. The target moves at SPEED and the controller reads the true state; only the filter's picture of where the robot is gets noisy. tick() is one 10 ms tick of the wheels and the predict; step() adds a reading and a blend every EVERY ticks and returns the result after TICKS.
export const drive = (sim, cm) => {
  const { s } = sim, sig = cm / 100, rw = mulberry32(WHEEL_SEED), rs = mulberry32(SENSOR_SEED), errs = [];
  const d = {
    k: 0, u: 0, est: START, P: SPREAD ** 2, xw: START, z: 0, K: 0,
    tick() {
      if (d.k % 2 === 0) {
        const xt = Math.min(GOAL, START + SPEED * d.k * DT);
        d.u = hold(s, xt, xt < GOAL ? SPEED : 0);
      }
      const x0 = s.x;
      sim.tick(d.u); d.k++;
      const moved = (s.x - x0) * SLIP + WHEEL_NOISE * randn(rw);
      d.xw += moved;
      Object.assign(d, predict(d, moved));
    },
    measure() { d.z = measure(s.x, sig, rs); },
    blend() { Object.assign(d, blend(d, d.z, sig)); },
    step() {
      d.tick();
      if (d.k % EVERY === 0) { d.measure(); d.blend(); errs.push([d.xw - s.x, d.z - s.x, d.est - s.x]); }
      if (d.k >= TICKS) return { cm, K: d.K, w: rms(errs, 0), s: rms(errs, 1), f: rms(errs, 2) };
    },
  };
  return d;
};

export const run = (sim, cm) => {
  sim.reset(0, START);
  const d = drive(sim, cm);
  let r;
  while (!(r = d.step()));
  return r;
};

export const quiet = r => r.cm <= QUIET;
export const noisy = r => r.cm >= NOISY;
export const best = r => Math.min(r.w, r.s);

const m = v => `${v.toFixed(2)} metres`;
const centi = v => count(Math.round(v * 100), 'centimetre');
const pct = K => Math.round(K * 100);

export const WORDS = {
  alt: 'The robot driving along a marked strip, with a flag showing where the filter thinks it is',
  open: {
    story: 'Station 3: the sensor mast',
    title: 'The Kalman filter',
    start: 'Start',
    body: 'The robot drives along one straight line and has to know where it is. The wheels say how far it went, but they slip. A range sensor on its head says where it is, but each reading is off. The filter combines the two.',
    rules: [['play', 'Predict: move the guess by what the wheels counted.'], ['flag', 'Measure: take a reading from the range sensor, the dish on its head.'], ['percent', 'Blend: move the guess toward the reading, by how sure you are of each.']],
  },
  chips: {
    at: x => `Really at ${x.toFixed(2)} m`,
    says: (est, P) => `Filter says ${est.toFixed(2)} m, give or take ${Math.round(Math.sqrt(P) * 100)} cm`,
  },
  floatSensor: z => `The range sensor says the robot is at ${z.toFixed(2)} m.`,
  roundsTitle: 'Predict, measure, blend',
  roundsTask: `Press the three buttons in turn, ${ROUNDS} times. The robot drives while you predict. The gold flag is where the filter thinks it is.`,
  roundsTale: r => `In the last round the wheels moved the guess to ${m(r.p)}, which was ${centi(Math.abs(r.p - r.t))} from the truth. The sensor read ${m(r.z)}, ${centi(Math.abs(r.z - r.t))} from the truth. The blend gave ${m(r.b)}, ${centi(Math.abs(r.b - r.t))} from the truth. The gain was ${r.K.toFixed(2)}, so the guess took ${pct(r.K)} percent of the way to the reading.`,
  roundsMeans: 'The gain says how much one reading changes the guess. Each predict makes the filter more unsure, because the wheels slip. Each blend makes it less unsure, because a reading adds something known.',
  roundsNext: 'Press <b>Next</b>, set the <b>Range sensor noise</b> dial, then press <b>Drive the strip</b>. How does the filter treat a quiet sensor and a noisy one?',
  roundsHead: ['Round', 'After predict', 'Sensor', 'Gain', 'After blend', 'Really at', 'Unsure after'],
  roundsRow: (r, i) => [i + 1, r.p.toFixed(2), r.z.toFixed(2), r.K.toFixed(2), r.b.toFixed(2), r.t.toFixed(2), `${Math.round(r.u * 100)} cm`],
  noiseTitle: 'How noisy is the sensor?',
  noiseTask: `The robot drives the whole strip with the filter running. Run it once with a quiet sensor, ${QUIET} centimetres of noise or less, and once with a noisy one, ${NOISY} centimetres or more.`,
  noiseBtn: 'Drive the strip',
  dial: v => `Range sensor noise: ${v} centimetres`,
  noiseTale: (a, b) => `With a quiet sensor the gain settled at ${a.K.toFixed(2)}, so the filter followed the readings, and its error was ${centi(a.f)} on average. With a noisy sensor the gain settled at ${b.K.toFixed(2)}, so the filter leaned on the wheels, and its error was ${centi(b.f)}.`,
  noiseMeans: 'The filter trusts a quiet sensor and doubts a noisy one. Neither the wheels alone nor the sensor alone beats the blend.',
  noiseNext: 'Press <b>Next</b> to compare every drive you ran. Did the filter beat the wheels and the sensor on their own?',
  endTitle: 'What the blend gives you',
  endTask: 'Compare every drive you ran.',
  endTale: tries => `Over ${count(tries.length, 'drive')}, the wheels were off by ${centi(tries[0].w)} on average. The filter beat the better of the two in ${tries.filter(t => t.f < best(t)).length} of them.`,
  endMeans: 'Predict where you should be, then correct with the reading. Weigh each by how sure you are of it.',
  tableHead: ['Sensor noise', 'Gain', 'Wheels only', 'Sensor only', 'Filter'],
  tableRow: t => [`${t.cm} cm`, t.K.toFixed(2), centi(t.w), centi(t.s), centi(t.f)],
};
