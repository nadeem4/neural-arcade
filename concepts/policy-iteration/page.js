// Lesson 12 stage: policy iteration from the short path as five step cards. The rounds and cards live in ./sim.js.
import { f2 } from '../../games/maze/lesson-room.js';
import { mountStage } from '../../games/maze/stage-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { ROOM, SHORT, ROUNDS, CARDS } from './sim.js';

const ctx = mountStage(document.querySelector('.maze-stage'), ROOM);
const { st, chips } = ctx;
const START = ROOM.start, [A, B, C] = ROUNDS;
let W = null, lit = null;

st.label = s => (W && ROOM.cells[s] === '.' ? W[s].toFixed(1) : null);
st.shade = s => (lit && ROOM.cells[s] === '.' && !lit.includes(s) ? 0.6 : 0);

// Per finished step: the scores shown, the arrows, the tiles turned, the round.
const SHOWN = [[null, SHORT, null, 1], [A, A.pol, null, 1], [A, B.pol, A.turned, 1], [B, C.pol, B.turned, 2], [C, C.pol, null, 3], [C, C.pol, null, 3]];
stepper(ctx, CARDS, phase => {
  const [r, pol, turned, round] = SHOWN[phase];
  W = r && r.W; lit = turned; st.policy = pol;
  chips('Round: ' + round, 'Start tile: ' + (r ? f2(r.W[START]) : '?'));
});
