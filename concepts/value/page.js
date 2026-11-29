// Lesson 8 stage: a dark room that lights up as value spreads back from the treasure. The rules and the lines it says live in ./sim.js.
import { lightOf } from '../../games/maze/render.js';
import { GAMMA, f2 } from '../../games/maze/lesson-room.js';
import { mountStage } from '../../games/maze/stage-view.js';
import { ROOM, sweep, bestWalk, saySweep, sayBest } from './sim.js';

const { $, st, say, chips, busy } = mountStage(document.querySelector('.maze-stage'), ROOM);
let V, presses, sum, k;

const known = () => V[ROOM.start] > 0;
const show = () => {
  chips('Presses: ' + presses, sum == null ? 'Start tile: ' + (known() ? f2(V[ROOM.start]) : '?') : 'Return ' + f2(sum));
  $('[data-best]').disabled = !known();
  $('[data-sweep]').disabled = known();
};

function clear() {
  V = Array(ROOM.nStates).fill(0); presses = 0; sum = null;
  st.reset(); show(); say('No tile has a value yet. Press Spread one step.');
}

st.label = s => (V[s] > 0 ? V[s].toFixed(1) : null);
st.shade = s => (ROOM.cells[s] === '.' ? 0.66 * (1 - lightOf(V[s])) : 0);
st.onStep = c => { sum += k * c.r; k *= GAMMA; show(); };

$('[data-clear]').onclick = clear;
$('[data-sweep]').onclick = () => { V = sweep(V); presses++; sum = null; show(); say(saySweep(V, presses)); };
$('[data-best]').onclick = () => {
  const r = bestWalk(V);
  st.reset(); sum = 0; k = 1; busy(true);
  st.walk(r.steps, () => { busy(false); show(); say(sayBest(r.ret)); });
};
clear();
