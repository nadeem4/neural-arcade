// Lesson 14 stage: temporal difference learning on the slippery safe path as four step cards. The walks and cards live in ./sim.js.
import { f2 } from '../../games/maze/lesson-room.js';
import { mountStage, walk, valueRoom } from '../../games/maze/stage-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { zeros } from '../../games/maze/sampling.js';
import { SAFE } from '../bellman-equation/sim.js';
import { ROOM, TD, CARDS } from './sim.js';

const ctx = mountStage(document.querySelector('.maze-stage'), ROOM);
const { st, chips } = ctx;
const START = ROOM.start, NONE = zeros(ROOM.nStates);
let V = NONE;

st.policy = SAFE;
valueRoom(st, ROOM, () => V);

const live = w => done => { V = V.slice(); walk(st, w.steps, done, c => { V[c.from] = c.up.now; }); };
const steps = CARDS.map((c, i) => (i < 2 ? { ...c, play: live([TD.w1, TD.w2][i]) } : c));
stepper(ctx, steps, phase => {
  V = [NONE, TD.v1, TD.v2, TD.v3, TD.v3][phase];
  chips('Walks: ' + [0, 1, 2, '1,000', '1,000'][phase], 'Start tile: ' + f2(V[START]));
});
