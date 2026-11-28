// Lesson 2 on Coin Runner: one turn of the loop. The agent follows a written rule that reads the environment's last answer. No DOM.
import { PRESETS, DECIDE, N_IN, startTry, tickHuman, sense } from '../../games/runner/sim.js';

const RUN = 1, LEAP = 2;

// Leap when the last answer shows a pit within 2 tiles, an enemy within 3 tiles or a wall ahead; otherwise Run.
export const danger = s => s[0] > 0 || s[1] > 0 || (s[5] > 0 && s[4] < 0.5) || s[3] > 0;

export function startLoop(cut) {
  const run = startTry(null, PRESETS.balanced.rules, null);
  return { run, cut, answer: sense(run.g, new Float32Array(N_IN)), turns: 0 };
}

export const chooseAction = loop => (danger(loop.answer) ? LEAP : RUN);

// The environment runs DECIDE steps for the action, one per next(), and returns the reward: the score change over them.
// Cut: the agent never gets the new answer.
export function* turnSteps(loop, action) {
  const { run } = loop, before = run.score;
  for (let i = 0; i < DECIDE && !run.outcome; i++) yield tickHuman(run, action);
  loop.turns++;
  if (!loop.cut) loop.answer = sense(run.g, new Float32Array(N_IN));
  return run.score - before;
}

export const reward = r => (r < 0 ? '-' : '+') + Math.abs(r).toFixed(2);

// The situation the environment answers with, from the same twelve numbers the hero senses.
export function inWords({ run, answer: s }) {
  if (run.outcome === 'finished') return 'at the flag, try over';
  if (run.outcome === 'died') return 'in the pit, try over';
  if (s[0] > 0) return 'pit next tile';
  if (s[1] > 0) return 'pit 2 tiles ahead';
  if (s[5] > 0 && s[4] < 0.5) return 'enemy close';
  if (s[3] > 0) return 'wall ahead';
  if (s[6] < 0) return 'in the air';
  return 'clear ahead';
}
