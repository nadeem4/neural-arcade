// Lesson 15 stage: the value of each move on tile 26 as four step cards. The tries and cards live in ./sim.js.
import { f2, NAMES } from '../../games/maze/lesson-room.js';
import { mountStage, walk, valueRoom } from '../../games/maze/stage-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { SAFE } from '../bellman-equation/sim.js';
import { TD } from '../td-learning/sim.js';
import { ROOM, FOCUS, MV, CARDS } from './sim.js';

const ctx = mountStage(document.querySelector('.maze-stage'), ROOM);
const { st, chips } = ctx;
let V = TD.v3;

valueRoom(st, ROOM, () => V);

const steps = CARDS.map((c, i) => (i === 1 ? { ...c, play: done => walk(st, MV.demo.steps, done) } : c));
stepper(ctx, steps, phase => {
  V = phase < 4 ? TD.v3 : MV.best;
  st.policy = phase < 4 ? SAFE : MV.arrows;
  st.s = FOCUS;
  chips('Tile 26', phase < 2 ? 'Value: ' + f2(TD.v3[FOCUS]) : 'Best move: ' + NAMES[MV.arrows[FOCUS]]);
});
