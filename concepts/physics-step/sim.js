import { makeLab, LAB, hold, sec, FELL, DT } from '../../worlds/outpost/index.js';

const LEAN_HAND = .1; export const LEAN_FALL = .05, LEAN_RUN = .03, SECONDS = 5;
export const MS_MIN = 10, MS_MAX = 250, MS_STEP = 10, MS_DEFAULT = 60;
const HAND_MS = 10;

const f = (v, d = 2) => v.toFixed(d);
const degrees = (v, d = 1) => f(Math.abs(v) * 180 / Math.PI, d);

// One step of the lab's rule from a robot at rest and leaning, motor off, worked out stage by stage.
export const handRow = bench => {
  const gravity = LAB.body * LAB.g * LAB.arm * Math.sin(bench.s.th);
  return { gravity, ...bench.explain(0) };
};
export const newBench = () => { const b = makeLab({ dt: HAND_MS / 1000 }); b.reset(LEAN_HAND, 0); return b; };
export const FIRST = handRow(newBench());

// The lab's own rule with the controller looking once per step, so a bigger step is also a slower controller.
export const simulate = ms => {
  const h = ms / 1000, w = makeLab();
  w.reset(LEAN_RUN, 0);
  const pts = [{ s: { ...w.s }, t: 0 }];
  let t = 0, fell = null;
  while (t < SECONDS - 1e-9 && fell === null) {
    w.step(hold(w.s), h); t += h; pts.push({ s: { ...w.s }, t });
    if (!(Math.abs(w.s.th) < FELL)) fell = t;
  }
  return { ms, fell, pts };
};
export const BOUND = (() => { let b = MS_MIN; while (b < MS_MAX && !simulate(b + MS_STEP).fell) b += MS_STEP; return b; })();

// One fall from the lean the caller has set, motor off. step() returns the seconds once the robot has fallen.
export const trial = sim => {
  let k = 0;
  return { step() { sim.tick(0); k++; if (Math.abs(sim.s.th) > FELL) return k * DT; } };
};

const line = r => r.fell ? `fell after ${sec(r.fell)} seconds` : `balanced for ${SECONDS} seconds`;

export const stepRows = rows => rows.map((r, i) => [i + 1,
  r.shown >= 1 ? `${f(r.gravity)} N m` : '',
  r.shown >= 2 ? `${f(r.alpha)} rad/s²` : '',
  r.shown >= 3 ? `${f(r.before.w, 3)} to ${f(r.after.w, 3)} rad/s` : '',
  r.shown >= 4 ? `${degrees(r.before.th, 2)} to ${degrees(r.after.th, 2)} degrees` : '']);

export const closingRows = () => [
  ['Forces', 'The state and the motor', 'The pull on each part', `${f(FIRST.gravity)} N m of gravity`],
  ['Acceleration', 'The forces', 'How fast the speed changes', `${f(FIRST.alpha)} rad/s²`],
  ['Speed', 'Acceleration and step size', 'The new speed', `${f(FIRST.after.w, 3)} rad/s`],
  ['Position', 'Speed and step size', 'The new position', `${degrees(FIRST.after.th, 2)} degrees`],
  ['Step size', 'Your choice', 'Whether it works', `${BOUND} ms balanced, ${BOUND + MS_STEP} ms fell`],
];

export const WORDS = {
  alt: 'The robot leaning in the lab, with its numbers worked out one step at a time',
  open: {
    story: 'Station 6: the lab',
    title: 'A world in steps',
    start: 'Start',
    body: `From lesson 14 the robot carries a copy that needed many demonstrations, and a real robot is slow to give them. A simulator is a world made of numbers and one rule that turns them into the next numbers, so a try costs no time at all. You will run that rule by hand, then ask how small its steps must be.`,
    rules: [
      ['play', 'Each step works out forces, then acceleration, then speed, then position.'],
      ['loop', 'The same rule repeats, once for every small step of time.'],
      ['alert', 'If the steps are too big, the numbers go wrong.'],
    ],
  },
  chipLean: v => `Lean ${degrees(v)} degrees`,
  chipStep: ms => `${ms} ms steps`,
  chipRow: n => `Step ${n}`,
  handTitle: 'One step by hand',
  handTask: `The robot leans ${degrees(LEAN_HAND)} degrees and its motor is off. Press Next stage to work out one step of ${HAND_MS} milliseconds, or Whole step for all four stages at once. Finish three steps.`,
  nextStage: 'Next stage',
  wholeStep: 'Whole step',
  handHead: ['Step', 'Force in', 'Lean acceleration', 'Lean speed', 'Lean'],
  handTale: `Each step starts with the force, which is the pull of gravity on the lean: ${f(FIRST.gravity)} newton metres in the first step. It gives an acceleration of ${f(FIRST.alpha)} radians per second squared, the acceleration adds to the lean speed, and the speed adds to the lean.`,
  handMeans: 'Because the lean grows, the force grows with it, so every step pushes the robot over a little faster than the last.',
  handNext: "Press <b>Next</b>, then <b>Run the lab</b> and <b>Run the yard</b>. Does the lab's rule make the robot fall the way the yard does?",
  runTitle: 'Run the steps',
  runTask: `Press Run the lab: it repeats the rule from a lean of ${degrees(LEAN_FALL)} degrees with the motor off. Then press Run the yard, which runs the real physics simulator, called MuJoCo.`,
  runLab: 'Run the lab',
  runYard: 'Run the yard',
  runTale: (lab, yard) => `From the same lean, the lab's robot fell in ${sec(lab)} seconds and the yard's robot fell in ${sec(yard)} seconds.`,
  runMeans: 'The lab is only the rule repeated, yet it falls as the yard does, so the rule is a good one.',
  runNext: 'Press <b>Next</b>, set the <b>Time step</b> dial, then press <b>Try this step</b>. How big can a step be before the robot falls?',
  floatFell: 'The robot fell.',
  sizeTitle: 'How big a step?',
  sizeTask: last => `The controller now looks once per step. Find the largest time step that still balances the robot for ${SECONDS} seconds. Run it, and run the next size up.${last ? ` The last step, ${last.ms} milliseconds, ${line(last)}. Try a ${last.fell ? 'smaller' : 'bigger'} step.` : ''}`,
  sizeLabel: ms => `Time step: ${ms} milliseconds`,
  sizeBtn: 'Try this step',
  sizeTale: (a, b) => `With ${a.ms} millisecond steps the robot ${line(a)}. With ${b.ms} millisecond steps it ${line(b)}.`,
  plotX: 'seconds',
  plotY: 'lean in radians',
  sizeMeans: 'A big step is a long time with no new forces worked out, so the robot has already tipped past where the controller thinks it is. Small steps all give nearly the same answer, a step near the limit makes the robot wobble, and a step past it makes it fall. The lab uses a small step to stay well inside the limit.',
  sizeNext: 'Press <b>Next</b> to see the four stages of one step in a table. What goes in and what comes out of each?',
  endTitle: 'What a simulator is',
  endTale: 'Every simulator, from this lab to a game engine, is the same rule applied again and again.',
  endHead: ['Stage', 'What goes in', 'What comes out', 'You saw'],
  endMeans: 'You choose the step. Small steps cost more computer time and big ones give wrong answers, so a simulator picks the biggest step that is still right.',
};
