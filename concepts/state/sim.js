// Lesson 5: the explorer in a 4 by 4 room, and the lines it says. Pure, no DOM.
import { makeRoom, NAMES, tile, f1 } from '../../games/maze/lesson-room.js';

export const ROOM = makeRoom(['...T', '....', '....', 'S..P']);

// What the explorer says after one move you chose; `earlier` lists the moves already made in this walk. `result` is the finished try to list, or null while the walk goes on.
export function afterMove({ from, a, res, steps, reward, earlier }) {
  const name = NAMES[a];
  if (res.outcome === 'big') {
    return {
      result: `You reached the treasure in ${steps} steps. The total was ${f1(reward)}.`,
      say: `You reached the treasure in ${steps} steps, and the total is ${f1(reward)}. Look at the arrows you left behind. The best move depended on the tile you were on.`,
    };
  }
  if (res.outcome === 'pit') {
    return {
      result: `On ${tile(from)}, ${name} fell into the pit. The total was ${f1(reward)}.`,
      say: `On ${tile(from)}, ${name} falls into the pit.${earlier.includes(a) ? ` On the tiles before it, ${name} was a safe move. The move is the same and the result is different, because the state is different.` : ''} Now walk to the treasure.`,
    };
  }
  if (res.s2 === from) return { result: null, say: `${name} is a wall on ${tile(from)}. The state did not change, and the step still cost 0.1.` };
  return { result: null, say: `The state was ${tile(from)}. The action was ${name}. The new state is ${tile(res.s2)}.` };
}
