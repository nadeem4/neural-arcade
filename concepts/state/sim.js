// Lesson 5: the explorer in a 4 by 4 room, and the lines it says. Pure, no DOM.
import { makeRoom, run, NAMES, tile, f1 } from '../../games/maze/lesson-room.js';

export const ROOM = makeRoom(['...T', '....', '....', 'S..P']);

const NONE_REACHES = ' No single move reaches the treasure. Try another, or open step 2.';

// Step 1: one move repeated on every tile until the explorer is stuck or falls in.
export function repeatMove(a) {
  const name = NAMES[a], r = run(ROOM, () => a, { g: 1 });
  const n = r.steps.length, reward = r.steps.reduce((t, c) => t + c.r, 0), at = tile(r.steps[n - 1].s2);
  if (r.outcome === 'pit') {
    return {
      steps: r.steps, outcome: r.outcome,
      result: `Always ${name} fell into the pit after ${n} steps. The reward was ${f1(reward)}.`,
      say: `It repeated ${name} and fell into the pit after ${n} steps. ${name} was a good move on tile 13 and a bad move on tile 15.` + NONE_REACHES,
    };
  }
  const moved = r.steps.some(c => c.s2 !== c.from);
  return {
    steps: r.steps, outcome: r.outcome,
    result: `Always ${name} got stuck at the wall on ${at}.`,
    say: (moved ? `It repeated ${name} and now it stands against the wall on ${at}.` : `${name} is a wall on ${tile(ROOM.start)}, so the explorer does not move at all.`) + NONE_REACHES,
  };
}

// Step 2: what the explorer says after one move you chose. `policy` holds the move left on each tile crossed so far.
export function sayMove({ from, a, res, steps, reward, policy }) {
  const name = NAMES[a];
  if (res.outcome === 'big') {
    const used = [...new Set(policy.filter(x => x != null).map(x => NAMES[x]))].join(' and ');
    return `You reached the treasure in ${steps} steps, and the reward is ${f1(reward)}. Look at the arrows you left behind: you used ${used}. The best move depended on the tile you were on.`;
  }
  if (res.outcome === 'pit') return `The explorer fell into the pit. On ${tile(from)}, ${name} ends the try with a reward of ${f1(reward)}. On other tiles ${name} was fine.`;
  if (res.s2 === from) return `${name} is a wall on ${tile(from)}. The state did not change, and the step still cost 0.1.`;
  return `The state was ${tile(from)}. The action was ${name}. The new state is ${tile(res.s2)}.`;
}
