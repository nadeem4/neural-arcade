// Lesson 2 on Coin Runner: one turn of the loop. The agent follows a written rule that reads the environment's last answer. No DOM.
import { PRESETS, DECIDE, N_IN, ACTIONS, startTry, tickHuman, sense } from '../../games/runner/sim.js';

const RUN = ACTIONS.indexOf('Run');
export const LEAP = ACTIONS.indexOf('Leap');
const look = run => sense(run.g, new Float32Array(N_IN));

// The situation the environment answers with, from the same twelve numbers the hero senses.
function situation(s) {
  if (s[0] > 0) return 'pit next tile';
  if (s[1] > 0) return 'pit 2 tiles ahead';
  if (s[5] > 0 && s[4] < 0.5) return 'enemy close';
  if (s[3] > 0) return 'wall ahead';
  if (s[6] < 0) return 'in the air';
  return 'clear ahead';
}

// Leap when the last answer shows a pit within 2 tiles, an enemy within 3 tiles or a wall ahead; otherwise Run.
const CALM = ['in the air', 'clear ahead'];
export const chooseAction = loop => (CALM.includes(situation(loop.answer)) ? RUN : LEAP);

export function startLoop(cut) {
  const run = startTry(null, PRESETS.balanced.rules, null);
  return { run, cut, answer: look(run), turns: 0 };
}

// The environment runs DECIDE steps for the action, one per next(), and returns the reward: the score change over them.
// Cut: the agent never gets the new answer.
export function* turnSteps(loop, action) {
  const { run } = loop, before = run.score;
  for (let i = 0; i < DECIDE && !run.outcome; i++) yield tickHuman(run, action);
  loop.turns++;
  if (!loop.cut) loop.answer = look(run);
  return run.score - before;
}

export const reward = r => (r < 0 ? '-' : '+') + Math.abs(r).toFixed(2);

export function inWords({ run, answer }) {
  if (run.outcome === 'finished') return 'at the flag, try over';
  if (run.outcome === 'died') return 'in the pit, try over';
  return situation(answer);
}
