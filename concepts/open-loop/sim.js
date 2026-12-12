import { hold, DT, FELL, sec } from '../../worlds/outpost/index.js';

export const N = 450, START = -2, GOAL = 2, DUSTY = { drag: .015 };

const cm = x => `${Math.round(Math.abs(GOAL - x) * 100)} centimetres`;

export const told = r => r.fell ? `fell after ${sec(r.fell)} seconds, ${Math.abs(GOAL - r.x).toFixed(1)} metres short of the flag` : `stopped ${cm(r.x)} from the flag`;

// The target of the drive at tick k: the flag is reached at 1 metre a second after half a second of waiting.
const target = k => {
  const t = k * DT, xt = Math.min(GOAL, START + Math.max(0, t - .5));
  return { xt, vt: t > .5 && xt < GOAL ? 1 : 0 };
};

// One drive or replay, a tick at a time. With a script the motors get its commands and nothing reads the lean; without one the controller drives and `sent` fills with its commands. step() returns the result once the robot falls or the script runs out.
export const runner = (sim, script) => {
  const { s } = sim, sent = [];
  let u = 0, k = 0;
  return {
    sent,
    get u() { return u; },
    get k() { return k; },
    step() {
      if (k % 2 === 0) {
        if (script) u = script[k / 2];
        else { const { xt, vt } = target(k); u = sent[k / 2] = hold(s, xt, vt); }
      }
      sim.tick(u); k++;
      if (Math.abs(s.th) > FELL) return { fell: k * DT, x: s.x };
      if (k >= N * 2) return { x: s.x };
    },
  };
};

const run = (sim, script) => {
  const r = runner(sim, script);
  let result;
  sim.reset(0, START);
  while (!(result = r.step()));
  return { result, script: r.sent };
};

export const drive = sim => run(sim);
export const replay = (sim, script) => run(sim, script).result;

export const WORDS = {
  alt: 'The robot on a marked strip at the drop pad, with a flag 4 metres ahead of it',
  open: {
    story: 'Station 1: the drop pad',
    title: 'Drive the same line twice',
    start: 'Start',
    body: 'The robot can now stand. Its first job is to drive 4 metres to the flag. You record one good drive and then play it back, like a script.',
    rules: [['play', 'Record one drive to the flag.'], ['loop', 'Play the recorded commands back, with nobody looking.'], ['alert', 'Then change the floor a little and play them again.']],
  },
  chips: { flag: d => `${d.toFixed(2)} m to the flag`, drive: 'Controller on', replay: k => `Command ${k} of ${N}`, stop: 'Script finished', down: 'Fell', wait: 'Waiting' },
  go: ['Drive and record', 'Play the script', 'Play the script', 'Drive with the controller'],
  recTitle: 'Record one drive',
  recTask: 'The controller drives the robot 4 metres to the flag. The stage records every command it sends to the motors.',
  recTale: r => `The robot ${told(r)}. The stage recorded ${N} motor commands, one every 20 milliseconds.`,
  recMeans: 'That list of commands is a script. It holds what the motors did, and nothing about what the robot saw.',
  recNext: 'Press <b>Next</b>, then <b>Play the script</b>. Can the robot reach the flag from the recorded commands alone?',
  cleanTitle: 'Play the script back',
  cleanTask: `The controller is off. The motors get the same ${N} commands in the same order. Nothing reads the lean.`,
  cleanTale: r => `With nobody looking, the robot ${told(r)}. When the script ran out the stage stopped the clock, because a script has no way to keep the robot standing.`,
  cleanMeans: 'A script works when the world is exactly as it was when the script was written.',
  cleanNext: 'Press <b>Next</b>, then <b>Play the script</b>. What does the same script do on a dusty floor?',
  dustTitle: 'A little dust',
  dustTask: 'Dust has made the wheels a little harder to turn. Nothing else has changed. Play the same script.',
  dustTale: r => `On the dusty floor the robot ${told(r)}.`,
  dustMeans: 'The script sent the right commands for a floor that is no longer there. Each small error made the next one bigger, and nothing corrected it.',
  dustNext: 'Press <b>Next</b>, then <b>Drive with the controller</b>. Does looking and correcting help on the dusty floor?',
  ctlTitle: 'Look and correct',
  ctlTask: 'Same dusty floor. This time the controller reads the lean and the distance 50 times a second, and corrects.',
  ctlTale: r => `With the controller looking, the robot ${told(r)}.`,
  ctlRows: out => [['The script', 'Clean', told(out.clean)], ['The script', 'Dusty', told(out.dusty)], ['The controller', 'Dusty', told(out.ctl)]],
  ctlMeans: 'Commands sent without looking are called open loop. Looking and correcting is called feedback, and you build it in the next lesson.',
};
