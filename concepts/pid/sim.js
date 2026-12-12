import { clamp, count, DT, FELL, PAD } from '../../worlds/outpost/index.js';

export const FROM = -1.5, SLOPE = 3;
export const NEAR = .1, OVER = .2, PARK = .03;
export const FLAT_TIME = 800, SLOPE_TIME = 1500;
// the settings the D scene and the I scene hold fixed
export const P_HELD = 6, D_HELD = 9;

export const startOf = sim => sim.slope > 0 ? 0 : FROM;
export const limitOf = sim => sim.slope > 0 ? SLOPE_TIME : FLAT_TIME;

export const tryPid = (sim, { P, D, I }) => {
  const from = startOf(sim);
  sim.reset(0, from);
  const t = trial(sim, { P, D, I }, limitOf(sim));
  let r;
  while (!(r = t.step()));
  return r;
};

export const trial = (sim, { P, D, I }, limit = Infinity) => {
  const { s } = sim;
  let u = 0, k = 0, sum = 0, over = s.x;
  return {
    get u() { return u; },
    get k() { return k; },
    step() {
      if (k % 2 === 0) { sum += s.x * .02; u = clamp(60 * s.th + 14 * s.w + P * s.x + D * s.v + I * sum); }
      sim.tick(u); k++; over = Math.max(over, s.x);
      const fell = Math.abs(s.th) > FELL, off = !fell && Math.abs(s.x) >= PAD;
      if (fell || off || k >= limit) return { P, D, I, t: k * DT, fell, off, over, x: s.x };
    },
  };
};

export const settled = r => !r.fell && !r.off && r.over < OVER && Math.abs(r.x) < NEAR;
export const parked = r => !r.fell && !r.off && Math.abs(r.x) < PARK;

const cm = x => count(Math.round(Math.abs(x) * 100), 'centimetre');
export const pastMark = r => r.fell ? 'fell over' : r.off ? 'reached the mark, kept going and ran off the strip' : r.over <= 0 ? 'had not reached the mark when the clock stopped' : `ran ${r.over.toFixed(1)} metres past the mark`;

export const rows = (p, d, i) => [
  ['P', 'How big the error is now', `At P ${p.P} the robot ${pastMark(p)}`],
  ['D', 'How fast the error is changing', `At D ${d.D} the robot stopped ${cm(d.x)} from the mark`],
  ['I', 'How long the error has lasted', `At I ${i.I} the robot parked ${cm(i.x)} from the mark`],
];

export const WORDS = {
  alt: 'The robot on a marked strip at the balance rig, with a flag on its parking mark',
  open: {
    story: 'Station 2: the balance rig',
    title: 'Park on the mark',
    start: 'Start',
    body: 'The robot can stay upright. Now it has to drive to a mark and stop on it. The error is its distance from the mark, and you build the controller for it one part at a time.',
    rules: [['flag', `The flag is the mark. The robot starts ${-FROM} metres away.`], ['percent', 'Each scene gives you one more dial: P, then D, then I.'], ['alert', 'The last test is on a slope.']],
  },
  dial: (n, v) => `${n} is set to ${v}`,
  chips: { off: x => `${cm(x)} from the mark`, set: (P, I, D) => `P ${P}, I ${I}, D ${D}` },
  floatFell: 'The robot fell.',
  floatOff: 'The robot rolled off the strip.',
  floatNear: x => `The robot stopped ${cm(x)} from the mark.`,
  pTitle: 'P: how big is the error?',
  pTask: 'P pushes toward the mark in proportion to the distance. Try two settings of P.',
  pTale: (a, b) => `At P ${a.P} the robot ${pastMark(a)}. At P ${b.P} it ${pastMark(b)}.`,
  pMeans: 'At the mark the error is zero, so P stops pushing. The robot is still moving, so it sails past. This is why one dial never gets it right.',
  pNext: 'Press <b>Next</b>, raise the <b>D</b> dial, then press <b>Let go</b>. Can braking stop the robot before it sails past the mark?',
  dTitle: 'D: how fast is it changing?',
  dTask: `P stays at ${P_HELD}. D brakes against the speed. Raise D until the robot stops within ${NEAR * 100} centimetres of the mark.`,
  dTale: (ok, bad) => `With D at ${ok.D} the robot slowed as it came in and stopped ${cm(ok.x)} from the mark.${bad ? ` With D at ${bad.D} the braking itself knocked it over.` : ''}`,
  dMeans: 'D looks at how fast the error is changing and pushes against the change. It calms the swing that P leaves.',
  dNext: 'Press <b>Next</b>, raise the <b>I</b> dial, then press <b>Let go</b>. Can the robot park on the mark when the strip tilts?',
  iTitle: 'I: how long has it lasted?',
  iTask: `The strip now tilts ${SLOPE} degrees, with P at ${P_HELD} and D at ${D_HELD}. Let go with I at 0 first. Then raise I until the robot parks within ${PARK * 100} centimetres of the mark.`,
  iTale: (zero, ok) => `${zero ? `With I at 0 the robot parked ${cm(zero.x)} downhill and stayed there. ` : ''}With I at ${ok.I} it parked ${cm(ok.x)} from the mark.`,
  iMeans: 'On a slope, P and D settle where the pull of the slope and the push of P cancel, which is off the mark. I adds up the error for as long as it lasts, so an error that stays keeps raising the push until it is gone.',
  iNext: 'Press <b>Next</b> to see the three parts side by side. What does each part look at?',
  endTitle: 'Three looks at one error',
  endTale: 'A PID controller adds the three parts together and sends the sum to the motors.',
  endMeans: 'The robot uses this idea twice: once on its lean, to stay upright, and once on its distance, to stay on the mark. You tuned the second one.',
  table: ['', 'It looks at', 'What it did here'],
};
