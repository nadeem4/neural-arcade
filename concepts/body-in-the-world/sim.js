import { hold, DT, FELL, PAD, sec, count, deg } from '../../worlds/outpost/index.js';

// Tuned with the robot's head height so each watched try lasts about two seconds, and differently.
export const HAND = 0.28;
export const STARTS = [.01, .065, .015];
const DELAYS = [20, 30, 20];

export const doublingTime = sim => {
  const { s } = sim;
  sim.reset(.02);
  let t = 0, from = 0;
  while (s.th < .32) { sim.tick(0); t += DT; if (!from && s.th >= .04) from = t; }
  return (t - from) / 3;
};

// A person who sees the lean late and holds one button at a time: step(s) gives the torque for this tick and counts a press whenever the button changes.
export const person = i => {
  const seen = [];
  let last = 0;
  const me = { presses: 0, step(s) {
    seen.push(s.th + .4 * s.w);
    const force = Math.sign(seen[Math.max(0, seen.length - 1 - DELAYS[i])]) * HAND;
    if (force !== last) me.presses++;
    last = force;
    return force;
  } };
  return me;
};

const watchedTry = (sim, i) => {
  const { s } = sim, p = person(i);
  sim.reset(STARTS[i]);
  let t = 0;
  for (;;) {
    sim.tick(p.step(s)); t += DT;
    if (Math.abs(s.th) > FELL || Math.abs(s.x) >= PAD) return { t, off: Math.abs(s.x) >= PAD, presses: p.presses };
  }
};

export const watched = sim => {
  const tries = [0, 1, 2].map(i => watchedTry(sim, i));
  return { tries, best: Math.max(...tries.map(r => r.t)) };
};

// The controller reads the lean every second tick, 50 times a second.
export const controller = () => {
  let u = 0, n = 0;
  return s => (n++ % 2 === 0 && (u = hold(s)), u);
};

export const pushed = sim => {
  const { s } = sim, ctl = controller();
  let worst = 0;
  sim.reset(.06);
  for (const dir of [1, -1]) {
    sim.push(dir);
    for (let i = 0; i < 170; i++) {
      sim.tick(ctl(s));
      worst = Math.max(worst, Math.abs(s.th));
    }
  }
  return worst;
};

export const fellFloat = (t, off) => off ? `The robot rolled off the strip after ${sec(t)} seconds.` : `The robot fell after ${sec(t)} seconds.`;

export const WORDS = {
  alt: 'The robot on a marked strip at the drop pad, with the lander and cargo crates behind it',
  open: {
    story: 'Station 1: the drop pad',
    title: 'Keep the robot upright',
    start: 'Take the controls',
    body: 'The robot has just come out of its crate. It stands on two wheels and it cannot stand by itself, so it keeps falling over. Try to hold it up by hand.',
    rules: [['move', 'Hold Left or Right to turn the wheel motors and drive the wheels under the robot.'], ['alert', 'The robot falls if it leans too far or rolls off the strip.'], ['flag', 'Keep it up for 5 seconds, or try 3 times.']],
  },
  handTitle: 'Your turn',
  handTask: watching => watching ? 'This is a person with ordinary reactions, holding one button at a time. Watch three tries.' : 'Hold Left or Right to start. Keep the robot up for 5 seconds, or try 3 times.',
  handTale: (best, presses) => `Your best try lasted ${sec(best)} seconds, and you pressed ${count(presses, 'time')} in it. You can keep trying.`,
  watchedTale: best => `A person with ordinary reactions kept the robot up for ${sec(best)} seconds at best, in three tries.`,
  handNext: 'Press <b>Next</b> to watch the robot fall with nobody steering. How fast does a small lean grow?',
  pushed: 'The robot was pushed.',
  handMeans: 'Nothing is wrong with the hands on the buttons. The robot starts to fall faster than a person can correct it.',
  fallTitle: 'Why it is so hard',
  fallTale: doubling => `Nobody is steering now. Left alone, the robot's lean doubles about every ${doubling.toFixed(2)} seconds. The stage shows that fall at a third of its real speed.`,
  fallExtra: '<p><b>Your moves are forces.</b> A press does not place the robot. It pushes it, and the push keeps acting after you let go.</p><p><b>The world does not wait.</b> There are no turns. The robot keeps falling while you decide.</p><p><b>There is no undo.</b> A late correction has to be bigger, and a bigger one overshoots.</p>',
  fallNext: 'Press <b>Next</b>, then <b>Push it</b> twice. Can software hold the robot up when it is pushed?',
  fallMeans: 'In a game a move is a choice. For a body a move is a force, and the world keeps going while you choose.',
  controlTitle: 'A controller takes over',
  controlTask: 'Software now reads the lean and corrects it 50 times a second. Push the robot twice.',
  pushTale: lean => `You pushed the robot twice and it leaned as far as ${count(deg(lean), 'degree')}. The controller drove the wheels back under it both times.`,
  controlNext: 'Press <b>Next</b> to see a person and the controller side by side. Which one keeps the robot up?',
  controlMeans: 'A controller is software that reads the lean and corrects it many times a second. You build this one in lessons 3 to 5.',
  endTitle: 'This is physical AI',
  endTale: 'Physical AI is software that senses and acts fast enough to keep a body doing its job in the real world.',
  endMeans: 'The rest of this track builds that software one part at a time. Next you see why a script is not enough.',
  endRows: (best, presses, watching) => [[watching ? 'A person' : 'You, by hand', `${sec(best)} seconds`, `${presses} ${presses === 1 ? 'press' : 'presses'}`], ['The controller', 'Still standing', '50 corrections a second']],
};
