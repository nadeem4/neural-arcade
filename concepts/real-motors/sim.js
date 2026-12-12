import { clamp, count, deg, FELL } from '../../worlds/outpost/index.js';

export const LEAN = .03, SETTLE = 100;
export const BIG = 60, SMALL = 40, BIG_TICKS = 250, SMALL_TICKS = 500;
export const FULL = 8, WEAK = 2;
export const READ = 2, SLOW = 10, LATE_READS = 2, MS_PER_TICK = 10;
export const CALM = 4;
export const STRENGTH = [40, 100, 5];

export const FAULTS = { lim: FULL, late: 0, every: READ, g: 1 };

// One push test: the robot balances for SETTLE ticks, is pushed for 10 ticks, and is watched for `ticks` more. The controller reads every `every` ticks; its command reaches the motor `late` reads after it was made and is cut off at `lim`. The caller has reset the robot to a lean of LEAN.
export const trial = (sim, faults, newtons, ticks = Infinity) => {
  const { lim, late, every, g } = { ...FAULTS, ...faults };
  const { s } = sim;
  let u = 0, k = 0, lean = 0, rev = 0, side = 0, queue = [];
  return {
    get u() { return u; },
    step() {
      if (k === SETTLE) sim.push(1, newtons);
      if (k % every === 0) {
        queue.push(clamp(g * (60 * s.th + 14 * s.w + 6 * s.x + 9 * s.v), lim));
        u = queue.length > late ? queue.shift() : 0;
      }
      sim.tick(u); k++;
      const fell = Math.abs(s.th) > FELL;
      if (k > SETTLE) {
        lean = Math.max(lean, Math.abs(s.th));
        const sign = Math.sign(s.v);
        if (sign && sign !== side) { if (side) rev++; side = sign; }
      }
      if (fell || k >= SETTLE + ticks) return { g, fell, lean, rev };
    },
  };
};

export const pushTest = (sim, faults, newtons, ticks) => {
  sim.reset(LEAN);
  const t = trial(sim, faults, newtons, ticks);
  let r;
  while (!(r = t.step()));
  return r;
};

export const calm = r => !r.fell && r.rev <= CALM;

const shake = r => r.fell ? 'the robot fell' : `the wheels changed direction ${count(r.rev, 'time')} in 5 seconds and the robot leaned as far as ${count(deg(r.lean), 'degree')}`;
const percent = g => Math.round(g * 100);

export const WORDS = {
  alt: 'The robot balancing on a marked strip at the balance rig',
  open: {
    story: 'Station 2: the balance rig',
    title: 'Meet the real motor',
    start: 'Start',
    body: 'The controller works on paper, with a motor as strong as it likes that answers at once. No real motor does either. Switch on three faults of a real motor, one at a time, and see what each does.',
    rules: [['alert', 'A real motor has a force limit.'], ['loop', 'A real motor answers late, and a real computer checks less often.'], ['percent', 'Then you retune the controller for the motor it really has.']],
  },
  chips: {
    lean: d => `Lean ${count(d, 'degree')}`,
    motor: lim => lim < FULL ? `Motor limited to ${WEAK} newton metres` : 'Motor at full force',
    late: late => `Motor ${late ? `${late * READ * MS_PER_TICK} ms late` : 'on time'}`,
    loop: every => `Loop every ${every * MS_PER_TICK} ms`,
  },
  floatFell: 'The robot fell.',
  late: `${LATE_READS * READ * MS_PER_TICK} ms late`,
  every: [`Every ${READ * MS_PER_TICK} ms`, `Every ${SLOW * MS_PER_TICK} ms`],
  dial: g => `Controller strength: ${percent(g)} percent`,
  weakTitle: 'A weaker motor',
  weakTask: `Push the robot at full force. Then limit the motor to ${WEAK} newton metres and push it again.`,
  weakTale: (full, weak) => `At full force the robot ${full.fell ? 'fell' : `took the push and leaned as far as ${count(deg(full.lean), 'degree')}`}. Limited to ${WEAK} newton metres, ${weak.fell ? 'the motor could not answer the same push, and the robot fell' : `it leaned as far as ${count(deg(weak.lean), 'degree')}`}.`,
  weakMeans: 'The controller asked for more force than the motor has. No tuning fixes a motor that is too weak for the job.',
  weakNext: `Press <b>Next</b>, then <b>${LATE_READS * READ * MS_PER_TICK} ms late</b>. What does a motor that answers late do to the robot?`,
  lateTitle: 'A late motor',
  lateTask: `A real motor answers a command a little late. Switch on a delay of ${LATE_READS * READ * MS_PER_TICK} milliseconds. The stage gives the robot a small push and counts for 5 seconds.`,
  lateTale: (late, ontime) => `With the motor ${LATE_READS * READ * MS_PER_TICK} milliseconds late, ${shake(late)}.${ontime ? ` On time, ${shake(ontime)}.` : ''}`,
  lateMeans: 'Each correction arrives after the robot has already moved on, so it pushes the wrong way for a moment. The robot shakes.',
  lateNext: `Press <b>Next</b>, then <b>Every ${SLOW * MS_PER_TICK} ms</b>. What does a controller that checks less often do?`,
  slowTitle: 'A slow loop',
  slowTask: `The controller has been checking the lean every ${READ * MS_PER_TICK} milliseconds. Make it check every ${SLOW * MS_PER_TICK} milliseconds.`,
  slowTale: (slow, fast) => `Checking every ${SLOW * MS_PER_TICK} milliseconds, ${shake(slow)}.${fast ? ` Every ${READ * MS_PER_TICK} milliseconds, ${shake(fast)}.` : ''}`,
  slowMeans: 'Between two checks the controller is blind, and the last command keeps running. A slow loop acts like a late motor.',
  slowNext: 'Press <b>Next</b>, turn the <b>Controller strength</b> dial down, then press <b>Try it</b>. Can a gentler controller calm a late motor?',
  tuneTitle: 'Retune for this machine',
  tuneTask: `The motor is ${LATE_READS * READ * MS_PER_TICK} milliseconds late again. Turn the controller strength down until the wheels change direction ${CALM} times or fewer in 5 seconds.`,
  tuneTale: (ok, late) => `At ${percent(ok.g)} percent, ${shake(ok)}. At full strength, ${shake(late)}.`,
  tuneMeans: 'The controller was tuned for a motor that answers at once. A late motor needs gentler corrections. A controller is tuned for the machine it runs on, not for the numbers on paper.',
  tuneNext: 'Press <b>Next</b> to watch the robot run on your setting. Does it stay calm when it is pushed every few seconds?',
  endTitle: 'The motor you have',
  endTale: g => `The robot is running at ${percent(g)} percent on a motor that is ${LATE_READS * READ * MS_PER_TICK} milliseconds late, and gets the same push every few seconds.`,
  endMeans: 'Real motors have limits and delays. Retuning for them is the work of every real controller, and it is why the next lessons look at what the robot can sense.',
};
