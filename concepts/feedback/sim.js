import { clamp, count, sec, DT, FELL, PAD } from '../../worlds/outpost/index.js';

export const LEAN = .05, TRY = 10;

// One try, from a robot the caller has stood up at a lean of 0.05 radians: the motors push back with `kp` times the lean, read every second tick (50 a second). step() returns the result once the robot falls, rolls off the strip or the time is up; `limit` is in ticks.
export const trial = (sim, kp, limit = TRY / DT) => {
  const { s } = sim;
  let u = 0, k = 0, sw = 0, side = 1;
  return {
    get u() { return u; },
    get k() { return k; },
    step() {
      if (k % 2 === 0) u = clamp(kp * s.th);
      sim.tick(u); k++;
      const sign = Math.sign(s.th);
      if (sign && sign !== side) { sw++; side = sign; }
      const fell = Math.abs(s.th) > FELL, off = !fell && Math.abs(s.x) >= PAD;
      if (fell || off || k >= limit) return { kp, t: k * DT, fell, off, sw, x: s.x };
    },
  };
};

export const tryKp = (sim, kp) => {
  sim.reset(LEAN);
  const t = trial(sim, kp);
  let result;
  while (!(result = t.step()));
  return result;
};

export const LOW = 3, HIGH = 30;
export const isLow = t => t.kp <= LOW;
export const isHigh = t => t.kp >= HIGH && t.fell;
export const isOk = t => !t.fell && !t.off;

export const told = t => t.fell ? `Fell after ${sec(t.t)} seconds` : t.off ? 'Rolled off the strip' : `Stayed up, ${count(t.sw, 'swing')}`;

export const WORDS = {
  alt: 'The robot on a marked strip at the balance rig',
  open: {
    story: 'Station 2: the balance rig',
    title: 'Build the first controller',
    start: 'Start',
    body: 'The robot can stand, and a controller held it up. Now you build a controller of your own from its simplest part: measure the lean, and push back in proportion to it. One dial sets how hard.',
    rules: [['percent', 'The dial sets how hard the motors push back for each bit of lean.'], ['play', `Let go, and the robot runs on your setting for ${TRY} seconds.`], ['flag', 'Find out what a low number does, and what a high one does.']],
  },
  dial: kp => `Push back strength: ${kp}`,
  chips: { up: t => `Upright <span class="st-pos">${sec(t)} s</span>`, lean: d => `Lean ${count(d, 'degree')}` },
  floatFell: t => `The robot fell after ${sec(t)} seconds.`,
  floatOff: 'The robot rolled off the strip.',
  floatUp: `The robot stayed up for ${TRY} seconds.`,
  lowTitle: 'A gentle push back',
  lowTask: `Set the dial to ${LOW} or lower. Then let go of the robot.`,
  lowTale: t => `At ${t.kp} the robot fell after ${sec(t.t)} seconds. The push back was too weak to catch the lean.`,
  lowMeans: 'The controller measures the lean and pushes back in proportion to it. With a small number, a small lean gets almost no push.',
  lowNext: `Press <b>Next</b>, set the <b>Push back strength</b> dial to ${HIGH} or higher, then press <b>Let go</b>. What goes wrong when the push back is too strong?`,
  highTitle: 'A hard push back',
  highTask: `Set the dial to ${HIGH} or higher. Then let go.`,
  highTale: t => `At ${t.kp} the robot fell after ${sec(t.t)} seconds. It swung through upright ${count(t.sw, 'time')} on the way, and each push threw it further past.`,
  highMeans: 'A big number catches the lean and then overshoots. The correction itself becomes the problem.',
  highNext: `Press <b>Next</b>, then try settings of the <b>Push back strength</b> dial between the two and press <b>Let go</b>. Is there one that keeps the robot up for ${TRY} seconds?`,
  okTitle: 'Somewhere in between',
  okTask: `Find a setting that keeps the robot up for ${TRY} seconds.`,
  okTale: t => `At ${t.kp} the robot stayed up for ${TRY} seconds. It still swung through upright ${count(t.sw, 'time')}, and it ended ${Math.round(Math.abs(t.x) * 100)} centimetres from where it started.`,
  okMeans: 'One dial can keep the robot up. It cannot stop the swinging, and it cannot stop the drifting.',
  okNext: 'Press <b>Next</b> to watch the robot run on your setting. What can one dial not fix?',
  endTitle: 'What one dial cannot do',
  endTale: kp => `The robot is running on your setting, ${kp}, with nothing else. Watch it rock back and forth and wander along the strip.`,
  endMeans: 'Pushing back in proportion to the error is the P in PID. The next lesson adds the two parts that calm the swing and remove the drift.',
  table: ['Setting', 'What happened'],
};
