// Lesson 11 stage: value iteration on the slippery room as five step cards. The sweeps and cards live in ./sim.js.
import { lightOf } from '../../games/maze/render.js';
import { f2 } from '../../games/maze/lesson-room.js';
import { mountStage } from '../../games/maze/stage-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { ROOM, START, SWEEPS, PRESSES, BEST, CARDS, bestWalk } from './sim.js';

const ctx = mountStage(document.querySelector('.maze-stage'), ROOM);
const { st, chips } = ctx;
let V = SWEEPS[0];

st.label = s => (V[s] > 0 ? V[s].toFixed(1) : null);
st.shade = s => (ROOM.cells[s] === '.' ? 0.66 * (1 - lightOf(V[s])) : 0);

const steps = CARDS.map((c, i) => (i === 4 ? { ...c, play: done => { st.policy = BEST; st.walk(bestWalk().steps, done); } } : c));
stepper(ctx, steps, phase => {
  const n = PRESSES[phase];
  V = SWEEPS[n];
  st.policy = phase > 4 ? BEST : null;
  chips('Sweeps: ' + n, 'Start tile: ' + (n ? f2(V[START]) : '?'));
});
