// Lesson 13 stage: Monte Carlo on the slippery safe path as four step cards. The walks and cards live in ./sim.js.
import { f2 } from '../../games/maze/lesson-room.js';
import { mountStage, walk, valueRoom } from '../../games/maze/stage-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { zeros } from '../../games/maze/sampling.js';
import { SAFE } from '../bellman-equation/sim.js';
import { ROOM, MC, CARDS } from './sim.js';

const ctx = mountStage(document.querySelector('.maze-stage'), ROOM);
const { st, chips } = ctx;
const START = ROOM.start, NONE = zeros(ROOM.nStates);
let V = NONE;

st.policy = SAFE;
valueRoom(st, ROOM, () => V);

const steps = CARDS.map((c, i) => (i < 2 ? { ...c, play: done => walk(st, [MC.w1, MC.w2][i].steps, done) } : c));
stepper(ctx, steps, phase => {
  V = [NONE, MC.v1, MC.v2, MC.v3, MC.v3][phase];
  chips('Walks: ' + [0, 1, 2, '1,000', '1,000'][phase], 'Start tile: ' + f2(V[START]));
});
