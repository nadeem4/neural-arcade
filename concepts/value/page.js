// Lesson 8 stage: a dark room that lights up as the five step cards spread value back from the treasure. The cards and numbers live in ./sim.js.
import { lightOf } from '../../games/maze/render.js';
import { f2 } from '../../games/maze/lesson-room.js';
import { mountStage } from '../../games/maze/stage-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { ROOM, valuesAfter, PRESSES, CARDS, BEST_STEPS } from './sim.js';

const ctx = mountStage(document.querySelector('.maze-stage'), ROOM);
const { st, chips } = ctx;
let V = valuesAfter(0);

st.label = s => (V[s] > 0 ? V[s].toFixed(1) : null);
st.shade = s => (ROOM.cells[s] === '.' ? 0.66 * (1 - lightOf(V[s])) : 0);

const steps = CARDS.map((c, i) => (i === 4 ? { ...c, play: done => st.walk(BEST_STEPS, done) } : c));
stepper(ctx, steps, phase => {
  V = valuesAfter(PRESSES[phase]);
  chips('Start tile: ' + (V[ROOM.start] > 0 ? f2(V[ROOM.start]) : '?'), '');
});
