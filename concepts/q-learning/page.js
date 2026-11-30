// Lesson 16 stage: Q-learning on the dry floor as four step cards. The learner and cards live in ./sim.js.
import { f2 } from '../../games/maze/lesson-room.js';
import { mountStage, walk, valueRoom } from '../../games/maze/stage-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { ROOM, QL, CARDS, WALKS, many, bestOf, arrowsOf } from './sim.js';

const ctx = mountStage(document.querySelector('.maze-stage'), ROOM);
const { st, chips } = ctx;
const START = ROOM.start, NONE = QL.q1.map(m => m.map(() => 0));
let Q = NONE;

valueRoom(st, ROOM, () => bestOf(Q));

const show = q => { Q = q; st.policy = arrowsOf(q); };
const play = [
  done => { Q = Q.map(m => m.slice()); walk(st, QL.w1.steps, done, c => { Q[c.up.s][c.up.a] = c.up.now; }); },
  null,
  null,
  done => { show(QL.q); walk(st, QL.path, done); },
];
stepper(ctx, CARDS.map((c, i) => (play[i] ? { ...c, play: play[i] } : c)), phase => {
  show([NONE, QL.q1, QL.q200, QL.q200, QL.q][phase]);
  chips('Walks: ' + [0, 1, 200, 200, many(WALKS)][phase], 'Best move at the start: ' + f2(Math.max(...Q[START])));
});
