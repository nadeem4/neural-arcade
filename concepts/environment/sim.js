import { makeLab, hold, clamp, deg, FELL, DT } from '../../worlds/outpost/index.js';
import { mulberry32 } from '../../engine/rng.js';

export const CARDS = ['reset', 'observation', 'action', 'reward', 'done'];
export const CAP = 250, TRIES = 20, SHORT = 3, STRENGTHS = [8, 4];
const TICKS = 2, GUST_STEP = 50, LEAN = .1, HELD = 1.5, TORQUE = clamp(Infinity);

const f = (v, d = 1) => v.toFixed(d);
const sec = steps => f(steps * TICKS * DT);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const degrees = v => f(v * 180 / Math.PI);
export const scores = r => r.res.map(t => t.score);
export const lasted = r => scores(r).filter(s => s >= CAP).length;

const gust = mulberry32(4);
export const GUSTS = Array.from({ length: TRIES }, () => 60 + 110 * gust());

// The lab has no floor, so a robot that falls is held lying at HELD radians. The environment is the lab wrapped in five calls; a card that is off takes away that call's job.
const makeEnv = (cards, rec) => {
  const w = makeLab(), lean = mulberry32(11);
  let n = -1, t = 0;
  return {
    w,
    reset() { n++; t = 0; if (cards.reset) w.reset((lean() - .5) * LEAN, 0); return this.obs(); },
    obs: () => cards.observation ? [w.s.x, w.s.v, w.s.th, w.s.w] : [0, 0, 0, 0],
    step(a) {
      if (t === GUST_STEP) w.push(1, GUSTS[n]);
      for (let i = 0; i < TICKS; i++) {
        w.tick(cards.action ? clamp(a) : 0);
        if (Math.abs(w.s.th) > FELL) Object.assign(w.s, { th: Math.sign(w.s.th) * HELD, w: 0, v: 0 });
        rec.push({ ...w.s });
      }
      t++;
      const up = Math.abs(w.s.th) < FELL;
      return { reward: cards.reward && up ? 1 : 0, done: cards.done && (!up || t >= CAP), up };
    },
  };
};

export const control = o => hold({ x: o[0], v: o[1], th: o[2], w: o[3] });
export const randomPolicy = strength => { const r = mulberry32(5 + strength); return () => (r() * 2 - 1) * strength; };
export const ALL = Object.fromEntries(CARDS.map(c => [c, true]));

// A try that never ends is cut at twice CAP steps so the page does not wait for ever. `rec` holds every tick for the replay.
export const rollout = (cards, policy, tries) => {
  const rec = [], env = makeEnv(cards, rec), res = [];
  for (let i = 0; i < tries; i++) {
    let o = env.reset(), score = 0, steps = 0, ended = false, up = 0;
    const start = env.w.s.th;
    while (steps < CAP * 2 && !ended) {
      const r = env.step(policy(o));
      o = env.obs(); score += r.reward; steps++; up += r.up ? 1 : 0; ended = r.done;
    }
    res.push({ score, steps, up, start });
  }
  return { cards: { ...cards }, res, rec };
};
export const byStrength = runs => [...new Map(runs.map(r => [r.strength, r])).values()].slice(-2);
export const full = r => CARDS.every(c => r.cards[c]);

const upFor = r => `the robot was upright for ${sec(mean(r.res.map(x => x.up)))} seconds a try`;
export const phrase = (card, r) => ({
  reset: `try 2 began leaning ${deg(r.res[1].start)} degrees, left over from try 1`,
  observation: `the controller was given only zeros, so ${upFor(r)}`,
  action: `the controller's commands never reached the motors, so ${upFor(r)}`,
  reward: `${upFor(r)} and every score was still 0`,
  done: `try 1 had not ended after ${sec(r.res[0].steps)} seconds, ${sec(r.res[0].steps - r.res[0].up)} of them with the robot on the floor`,
})[card];

const missing = runs => CARDS.map(c => { const r = runs.findLast(x => !x.cards[c]); return r && `without ${c}, ${phrase(c, r)}`; }).filter(Boolean);
const joined = runs => { const m = missing(runs); return m.length ? (m.join('; ') + '. ').replace(/^./, x => x.toUpperCase()) : ''; };

const gustLine = r => {
  const g = fell => GUSTS.filter((_, i) => (r.res[i].score < CAP) === fell);
  return `Every try that fell had a gust of at least ${Math.floor(Math.min(...g(true)))} newtons, and every try that stayed up had one of at most ${Math.ceil(Math.max(...g(false)))}.`;
};

export const WORDS = {
  alt: 'The robot in the lab, with five cards for the parts of an environment',
  open: {
    story: 'Station 6: the lab',
    title: 'The environment',
    start: 'Start',
    body: 'From lesson 16 the robot carries a lab whose friction and floor you could tune. A learner does not talk to a simulator, though. It talks to an environment, which wraps the simulator in five cards. You switch the cards on one at a time and see what breaks when one is missing.',
    rules: [
      ['play', 'Each card is one small piece of code around the lab.'],
      ['alert', 'A seeded gust of wind shoves the robot one second into every try.'],
      ['flag', `A try is one go, from a start to an end. The lab has no floor, so a robot that falls is held lying at ${f(HELD * 180 / Math.PI, 0)} degrees.`],
    ],
  },
  chipCards: n => `${n} of 5 cards on`,
  chipLean: v => `Lean ${deg(v)} degrees`,
  cardsTitle: 'Five cards',
  cardsTask: 'All five cards are off. Switch them on, press Run 3 tries to see what each missing card does, and keep going until all five are on and the tries end by themselves.',
  run3: `Run ${SHORT} tries`,
  run20: `Run ${TRIES} tries`,
  cardsLive: runs => joined(runs),
  cardsTale: runs => `${joined(runs)}With all five cards on, the tries ended after ${runs.at(-1).res.map(t => sec(t.steps)).join(', ')} seconds and scored ${scores(runs.at(-1)).join(', ')}.`,
  cardsHead: ['Card', 'The code', 'Without it'],
  cardsRows: [
    ['Reset', 'Puts the robot at a new start with a small seeded lean', 'The next try starts where the last one ended'],
    ['Observation', 'Returns lean, lean speed, position and speed', 'The controller sees only zeros'],
    ['Action', 'Sends a torque to the motors', 'The commands go nowhere'],
    ['Reward', 'Gives 1 for every step the robot is upright', 'Every score is 0'],
    ['Done', `Ends the try on a fall or after ${sec(CAP)} seconds`, 'A try never ends'],
  ],
  cardsMeans: 'Each card is a few lines of code, and a learner needs all five. Without one of them the learner gets nothing to learn from, or no way to act, or no way to start again.',
  cardsNext: `Press <b>Next</b>, set the <b>Random push strength</b> dial, then press <b>Run ${TRIES} tries</b>. How well does a learner that pushes at random do?`,
  randTitle: 'A random learner',
  randTask: `Put a learner with no skill into the environment. It pushes at random with the strength you set. Run ${TRIES} tries at two different strengths.`,
  randLabel: s => `Random push strength: ${s} newton metres`,
  randTale: runs => `${byStrength(runs).map(r => `At strength ${r.strength} the ${TRIES} tries scored ${Math.min(...scores(r))} at the lowest, ${Math.max(...scores(r))} at the highest and ${f(mean(scores(r)))} on average, which is ${f(mean(scores(r)) * TICKS * DT)} seconds upright`).join('. ')}.`,
  randMeans: 'A score is only the reward added up over one try. A random learner tips over within three seconds, so its scores are small whatever its strength.',
  randNext: `Press <b>Next</b>, then <b>Run ${TRIES} tries</b>. Does a real controller beat the random learner in the same environment?`,
  ctlTitle: 'A real controller',
  ctlTask: `Now put the balance controller in the same environment, through the same five calls. Run ${TRIES} tries.`,
  ctlTale: (ctl, rand) => `The controller scored ${f(mean(scores(ctl)))} on average, and ${lasted(ctl)} of the ${TRIES} tries lasted the full ${CAP} steps. The best random learner scored ${f(Math.max(...rand.map(r => mean(scores(r)))))} on average. ${gustLine(ctl)}`,
  ctlMeans: 'The environment did not change. Only the thing that chooses the actions changed, and the score shows the difference.',
  ctlNext: 'Press <b>Next</b> to see all five cards in one table. What breaks when a card is missing?',
  randLine: s => `Strength ${s}`,
  ctlLine: 'Controller',
  plotX: 'try', plotY: 'score',
  endTitle: 'The five cards',
  endTale: 'An environment is a simulator wrapped in five things.',
  endHead: ['Card', 'In this lab', 'Without it'],
  endRows: [
    ['Reset', `Seeded lean up to ${degrees(LEAN / 2)} degrees`, 'A try can start on the floor'],
    ['Observation', 'Four numbers', 'The learner is blind'],
    ['Action', `A torque from -${TORQUE} to ${TORQUE}`, 'The learner cannot act'],
    ['Reward', '1 per upright step', 'Every score is 0'],
    ['Done', `A fall, or ${CAP} steps`, 'A try never ends'],
  ],
  endMeans: 'Every learner in the rest of this course meets the world through these five cards.',
};
