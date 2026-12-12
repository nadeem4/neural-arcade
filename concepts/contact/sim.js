import { LAB, hold } from '../../worlds/outpost/index.js';

export const V = .8, START = -2.8, YARD_DRAG = .17, TOL = .04, TICKS = 600;
export const FRICTION = [0, .4, .01, .1], STIFF = [3, 6, .25, 5.5];
export const STIFF_AUTO = [3.25, 5.5, 4.25];
const FROM = .1, MASS = LAB.body + LAB.wheels, DAMP = 150, SINK_OK = 5, HOP_BAD = 3;

const f = (v, d = 2) => v.toFixed(d);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
export const kN = k => { const v = k / 1000; return v < 10 ? f(v, 1) : String(Math.round(v)); };

// One 6 second drive: the robot starts at START, waits half a second, then holds V metres a second. step() returns the result after the last tick; the motor torque is read from the middle of the run, ticks 300 to 550, where both robots roll steadily.
export const cruise = sim => {
  let k = 0, u = 0;
  const us = [];
  return {
    get u() { return u; },
    step() {
      const t = k / 100, go = t > .5;
      u = hold(sim.s, START + (go ? V * (t - .5) : 0), go ? V : 0);
      sim.tick(u); us.push(u);
      if (++k < TICKS) return null;
      return { drag: sim.drag, u: mean(us.slice(300, 550)), pts: Array.from({ length: 24 }, (_, i) => [i * .25 + .125, mean(us.slice(i * 25, i * 25 + 25))]) };
    },
  };
};
export const near = (r, yard) => Math.abs(r.u - yard.u) < TOL;

// In steady rolling the motor turns the wheel against the bearings, so the torque is about the drag times V / R.
export const nextDrag = (drag, yard, lab) => {
  const d = Math.round((drag + (yard.u - lab.u) / (V / LAB.R)) * 100) / 100;
  return Math.max(FRICTION[0], Math.min(FRICTION[1], d));
};

// The robot's weight dropped from 10 cm onto a spring and a damper, in 10 ms steps, the speed changed first and then the height. `tr` is the height of the wheel's underside above the floor line, in metres; the run stops when it passes half a metre either way.
export const drop = k => {
  let z = FROM, v = 0, blow = false, hop = 0;
  const tr = [z];
  for (let i = 1; i <= 200 && !blow; i++) {
    const F = z < 0 ? Math.max(0, -k * z - DAMP * v) : 0;
    v += (F / MASS - LAB.g) * .01; z += v * .01; tr.push(z);
    if (i > 50) hop = Math.max(hop, z);
    blow = !(Math.abs(z) < .5);
  }
  const rest = blow ? Infinity : -mean(tr.slice(-50)) * 1000;
  return { k, tr, blow, rest, hop: hop * 1000, good: !blow && Math.abs(rest) <= SINK_OK && hop * 1000 < HOP_BAD };
};
export const soft = r => !r.blow && r.rest > SINK_OK && r.hop < HOP_BAD;
export const stiff = r => r.blow || r.hop >= HOP_BAD;

export const how = r => r.blow ? 'blew up'
  : r.hop >= HOP_BAD ? `bounced ${Math.round(r.hop)} millimetres into the air`
  : r.rest > SINK_OK ? `sank ${Math.round(r.rest)} millimetres and stayed there`
  : `sank ${f(r.rest, 1)} millimetres and stayed still`;

export const closingRows = (lab, good) => [
  ['Friction', 'How much the wheels resist rolling', 'The robot rolls too easily', 'It needs too much torque', `${f(lab.drag)} matched the yard`],
  ['Stiffness', 'How hard the floor pushes back', 'The wheel sinks', 'The wheel bounces or blows up', `${kN(good.k)} kN/m settled in ${f(good.rest, 1)} mm`],
];

export const WORDS = {
  alt: 'The robot rolling along the lab strip, then a single wheel dropped onto a spring floor',
  open: {
    story: 'Station 6: the lab',
    title: 'The ground is the hard part',
    start: 'Start',
    body: 'A simulator has to guess how a wheel touches the floor. You will tune two guesses, friction and stiffness, and see how wrong each can go.',
    rules: [
      ['play', 'Friction slows the wheels. Match the lab to the yard.'],
      ['alert', 'A soft floor lets the wheel sink and a stiff floor can bounce it.'],
      ['percent', 'There is only a small range of settings that works.'],
    ],
  },
  chipTorque: u => `Motor torque ${f(u)} N m`,
  chipFriction: sim => sim.look === 'lab' ? `Friction ${f(sim.drag)}` : 'Friction hidden',
  chipSink: z => `Wheel sinks ${f(Math.max(0, -z) * 1000, 1)} mm`,
  chipStiff: k => `Stiffness ${kN(k)} kN/m`,
  note: z => `Height ${f(z * 1000, 0)} mm, drawn 5 times taller`,
  noteBlown: 'The numbers blew up',
  floatBlown: 'The simulation blew up.',
  frictionTitle: 'Match the friction',
  frictionTask: `The yard has a friction setting you cannot see. Run the yard once: it rolls at ${V} metres per second and the chip shows the motor torque it needs. Then set the lab's dial until the lab needs the same torque, within ${TOL} newton metres.`,
  frictionLabel: d => `Friction in the wheels: ${f(d)}`,
  runYard: 'Run the yard',
  runLab: 'Run the lab',
  frictionTale: (yard, lab) => `The yard needed ${f(yard.u)} newton metres to keep rolling. The lab needed ${f(lab.u)} newton metres at a friction of ${f(lab.drag)}. The yard's real friction was ${f(YARD_DRAG)}.`,
  frictionMeans: 'Nobody can measure friction by looking at it. The way to find it is to run the same test in the world and in the simulator and move the setting until the two results agree.',
  plotX: 'seconds', plotTorque: 'motor torque, N m', plotHeight: 'height, mm',
  frictionNext: 'Press <b>Next</b>, set the <b>Floor stiffness</b> dial, then press <b>Drop the wheel</b>. What does the wheel do on a floor that is too soft or too stiff?',
  dropTitle: 'Soft floor, stiff floor',
  dropTask: `A wheel carrying the robot's whole weight of ${f(MASS, 0)} kilograms is dropped from ${f(FROM * 100, 0)} centimetres onto a floor made of a spring and a damper. Turn the stiffness dial and drop it. Find a stiffness where the wheel sinks ${SINK_OK} millimetres or less and stays still.`,
  stiffLabel: k => `Floor stiffness: ${kN(k)} kilonewtons per metre`,
  dropBtn: 'Drop the wheel',
  dropTale: (good, soft, stiff) => `At ${kN(good.k)} kilonewtons per metre the wheel ${how(good)}.${soft ? ` On the soft floor of ${kN(soft.k)} kilonewtons per metre it ${how(soft)}.` : ''}${stiff ? ` On the stiff floor of ${kN(stiff.k)} kilonewtons per metre it ${how(stiff)}.` : ''}`,
  dropMeans: 'A stiff floor needs a smaller time step, because the wheel moves a long way inside one step. With the step fixed at 10 milliseconds, a floor that is too stiff makes the numbers blow up, and a floor that is too soft lets the wheel sink.',
  dropNext: 'Press <b>Next</b> to see your two settings in a table. What goes wrong when each one is too low or too high?',
  endTitle: 'Where simulators differ',
  endTale: 'The lab, the yard and the floor all follow the same rule. They differ only in the settings that describe touching.',
  endHead: ['Setting', 'What it describes', 'Too low', 'Too high', 'What you found'],
  endMeans: 'Every simulator guesses at touching and sliding, so a robot that works in simulation can still slip or bounce on a real floor. This is where a simulator and the world differ most.',
};
