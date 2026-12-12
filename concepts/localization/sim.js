import { count } from '../../worlds/outpost/index.js';
import { mulberry32, randn } from '../../engine/rng.js';

export const YARD = [10, 6];
const GUESSES = 300, GOOD = .5;
export const START = { x: 1.5, y: 1, h: 0 }, CENTRE = { x: 5, y: 3 };
export const AUTO_MISS = { x: .3, y: 3 }, AUTO_HIT = { x: 5, y: 3.5 };
export const ROUTE = [[8.5, 1], [8.5, 5], [1.5, 5], [1.5, 1], [8.5, 1], [8.5, 5]];
const STEP = .1, SPEED_NOISE = .04, TURN_NOISE = .02, BEACON_NOISE = .3, EVERY = 5, JITTER = .03, ARRIVE = .3, TURN_RATE = 1.5;
const TRUE_SEED = 11, GUESS_SEED = 1;

// The cloud's width is the root-mean-square distance of the guesses from their mean; the error is how far that mean is from the robot.
export const stats = (P, t) => {
  const mx = P.reduce((a, p) => a + p.x, 0) / P.length, my = P.reduce((a, p) => a + p.y, 0) / P.length;
  const v = P.reduce((a, p) => a + (p.x - mx) ** 2 + (p.y - my) ** 2, 0) / P.length;
  return { width: Math.sqrt(v), error: Math.hypot(mx - t.x, my - t.y) };
};

const move = (p, turn, rnd) => {
  p.h += turn * STEP + TURN_NOISE * randn(rnd);
  const v = 1 + SPEED_NOISE * randn(rnd);
  p.x += v * STEP * Math.cos(p.h); p.y += v * STEP * Math.sin(p.h);
};

// Keeps each guess in proportion to how well its distance to the beacon matches the reading, with a little jitter so copies come apart.
export const resample = (P, beacon, z, rnd) => {
  const ws = P.map(p => Math.exp(-((z - Math.hypot(p.x - beacon.x, p.y - beacon.y)) ** 2) / (2 * BEACON_NOISE ** 2)) + 1e-12);
  const sum = ws.reduce((a, b) => a + b), next = [];
  let c = ws[0] / sum, i = 0;
  const u0 = rnd() / P.length;
  for (let j = 0; j < P.length; j++) {
    const u = u0 + j / P.length;
    while (u > c && i < P.length - 1) c += ws[++i] / sum;
    next.push({ ...P[i], x: P[i].x + JITTER * randn(rnd), y: P[i].y + JITTER * randn(rnd) });
  }
  return next;
};

// One drive of the route by the true robot and the cloud of guesses. step() is one 0.1 second tick and returns the result after the last one.
export const makeRun = (withBeacon, beacon) => {
  const rt = mulberry32(TRUE_SEED), rp = mulberry32(GUESS_SEED), widths = [], trail = [];
  const r = { t: { ...START }, P: Array.from({ length: GUESSES }, () => ({ ...START })), trail, ring: 0, done: false, w: 0, k: 0 };
  r.step = () => {
    if (r.done) return;
    const [tx, ty] = ROUTE[r.w];
    if (Math.hypot(tx - r.t.x, ty - r.t.y) < ARRIVE) {
      if (++r.w >= ROUTE.length) { r.done = true; return r.result(); }
      return;
    }
    const turn = Math.max(-TURN_RATE, Math.min(TURN_RATE, 2 * (((Math.atan2(ty - r.t.y, tx - r.t.x) - r.t.h + 3 * Math.PI) % (2 * Math.PI)) - Math.PI)));
    move(r.t, turn, rt);
    for (const p of r.P) move(p, turn, rp);
    if (withBeacon && ++r.k % EVERY === 0) {
      r.ring = Math.hypot(r.t.x - beacon.x, r.t.y - beacon.y) + BEACON_NOISE * randn(rt);
      r.P = resample(r.P, beacon, r.ring, rp);
    }
    trail.push([r.t.x, r.t.y]); widths.push(stats(r.P, r.t).width);
  };
  r.result = () => {
    const late = widths.slice(widths.length >> 1), { width, error } = stats(r.P, r.t);
    return { ...beacon, width, error, avg: late.reduce((a, b) => a + b, 0) / late.length };
  };
  return r;
};

export const run = (withBeacon, beacon = CENTRE) => {
  const r = makeRun(withBeacon, beacon);
  let out;
  while (!(out = r.step()));
  return out;
};

export const good = r => r.avg <= GOOD;

const mm = v => `${v.toFixed(1)} metres`;
const centi = v => count(Math.round(v * 100), 'centimetre');
const at = r => `(${r.x.toFixed(1)}, ${r.y.toFixed(1)})`;
export const byWidth = tries => [...tries].sort((p, q) => p.avg - q.avg);
const line = r => `${mm(r.avg)} wide on average and ${mm(r.error)} off at the end`;

export const WORDS = {
  alt: 'The yard seen from above: a cloud of dots, each one a guess of where the robot is, around the robot and a marked route',
  scale: '1 square is 1 metre',
  tap: 'Tap the yard to place the beacon',
  open: {
    story: 'Station 3: the sensor mast',
    title: 'Where am I?',
    start: 'Start',
    body: `The yard is seen from above. The robot drives a set route, and its wheels slip a little on every turn. The dots are ${GUESSES} guesses of where it is. Every guess moves as the wheels say, but each with its own small random slip, because nobody knows how the real wheels slipped.`,
    rules: [['play', 'Each dot is one guess of where the robot is.'], ['alert', 'Driving spreads the guesses out.'], ['flag', 'A beacon at a known place gives each guess a test.']],
  },
  chips: st => [`Cloud width ${mm(st.width)}`, `Robot is ${mm(st.error)} from the cloud's middle`],
  btn: 'Drive the route',
  wheelsTitle: 'Wheels alone',
  wheelsTask: 'Drive the route using only the wheels. Watch the dots spread.',
  wheelsTale: off => `By the end the dots were ${mm(off.width)} wide, and the middle of the cloud was ${mm(off.error)} from the robot. After a long drive, the wheels alone could not say where the robot was.`,
  wheelsMeans: 'Each slip is small, but the errors add up and no wheel can tell it slipped. The cloud is the honest picture of how unsure the robot is.',
  wheelsNext: 'Press <b>Next</b>, switch the <b>Beacon</b> to <b>On</b>, then press <b>Drive the route</b>. Can a beacon shrink the cloud of guesses?',
  beaconTitle: 'Switch on the beacon',
  beaconTask: `A beacon stands in the middle of the yard at a known place. Switch it on and drive the same route. The beacon measures how far away the robot is, ${centi(BEACON_NOISE)} off either way.`,
  beaconLabel: 'Beacon', beaconOff: 'Off', beaconOn: 'On',
  beaconTale: (on, off) => `With the beacon on, the dots ended ${mm(on.width)} wide, against ${mm(off.width)} with the wheels alone. The middle of the cloud was ${mm(on.error)} from the robot, against ${mm(off.error)}.`,
  beaconMeans: 'Each reading says how far away the robot is. Guesses at the wrong distance from the beacon are dropped and the rest are copied, so the cloud shrinks.',
  beaconNext: 'Press <b>Next</b>, tap the yard to place the beacon, then press <b>Drive the route</b>. Does it matter where the beacon stands?',
  placeTitle: 'Where should the beacon go?',
  placeTask: `Tap the yard to place the beacon, then drive. Try at least two places. Find one where the cloud stays under ${mm(GOOD)} wide on average.`,
  placeTale: tries => {
    const b = byWidth(tries), w = b.at(-1);
    return `The best place was ${at(b[0])}: the cloud was ${line(b[0])}.${(w.x !== b[0].x || w.y !== b[0].y) ? ` The worst of your ${count(tries.length, 'drive')}, at ${at(w)}, left it ${line(w)}.` : ''}`;
  },
  placeMeans: 'One beacon only says how far away the robot is, so the guesses are left on an arc around it. The route, moving across that arc from many sides, is what finally pins the robot down.',
  placeNext: 'Press <b>Next</b> to compare your drives. What did moving and the beacon each do to the guesses?',
  placeHead: ['Beacon at', 'Width on average', 'Error at the end'],
  placeRow: r => [at(r), mm(r.avg), mm(r.error)],
  endTitle: 'What the cloud told you',
  endTask: 'Compare the drives.',
  endTale: 'Moving made the guesses spread out, and every reading from the beacon took the wrong ones away.',
  endMeans: 'Keep many guesses. Moving spreads them out, and a landmark removes the wrong ones.',
  endHead: ['Drive', 'Cloud width at the end', 'Error at the end'],
  endRows: (off, on, last) => [['Wheels alone', mm(off.width), mm(off.error)], ['Beacon in the middle', mm(on.width), mm(on.error)], ...(last ? [[`Your beacon at ${at(last)}`, mm(last.width), mm(last.error)]] : [])],
};
