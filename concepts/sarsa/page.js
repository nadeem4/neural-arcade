// Lesson 17 stage: SARSA against Q-learning on the dry floor as four step cards. The learners and cards live in ./sim.js.
import { mountStage, walk, valueRoom } from '../../games/maze/stage-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { QL, bestOf, arrowsOf } from '../q-learning/sim.js';
import { ROOM } from '../mdp/sim.js';
import { SA, CARDS } from './sim.js';

const ctx = mountStage(document.querySelector('.maze-stage'), ROOM);
const { st, chips } = ctx;
let Q = QL.q;

valueRoom(st, ROOM, () => bestOf(Q));

const show = q => { Q = q; st.policy = arrowsOf(q); };
const play = [
  done => walk(st, QL.path, done),
  null,
  done => { show(SA.q); walk(st, SA.path, done); },
  null,
];
stepper(ctx, CARDS.map((c, i) => (play[i] ? { ...c, play: play[i] } : c)), phase => {
  const L = phase < 3 ? QL : SA;
  show(L.q);
  chips(phase < 3 ? 'Q-learning' : 'SARSA', 'Falls in 1,000 walks: ' + L.falls);
});
