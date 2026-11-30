// Lesson 10 stage: tile 21 scored the long way, the short way and on the slippery floor, as four step cards. The cards and numbers live in ./sim.js.
import { f2 } from '../../games/maze/lesson-room.js';
import { mountStage } from '../../games/maze/stage-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { ROOM, SAFE, START, NEXT, DRY, DRY_NEXT, VAL, LANDS, CARDS, BLANK, longWay, thousandWalks } from './sim.js';

const ctx = mountStage(document.querySelector('.maze-stage'), ROOM);
const { st, chips } = ctx;
ctx.$('.ms-eqline').innerHTML = BLANK;
let phase = 0;
const slippery = () => phase >= 3;

st.policy = SAFE;
st.label = s => {
  if (slippery()) return LANDS.some(o => o.s2 === s) ? VAL[s].toFixed(2) : null;
  if (s !== NEXT) return null;
  return phase === 1 ? String(NEXT + 1) : phase === 2 ? DRY_NEXT.toFixed(2) : null;
};
st.shade = s => (ROOM.cells[s] !== '.' || s === START || phase < 2 || (slippery() ? LANDS.some(o => o.s2 === s) : s === NEXT) ? 0 : 0.62);

const walk = (steps, done, onStep = null) => { st.onStep = onStep; st.walk(steps, () => { st.onStep = null; done(); }); };
const steps = [...CARDS];
steps[0] = { ...CARDS[0], play: (done, live) => { let n = 0; walk(DRY.steps, done, () => live(longWay(++n))); } };
steps[3] = { ...CARDS[3], play: done => walk(thousandWalks().runs[0].steps, done) };

stepper(ctx, steps, p => {
  phase = p;
  chips('Floor: ' + (slippery() ? 'slippery' : 'dry'), 'Tile 21: ' + (p === 0 ? '?' : f2(slippery() ? VAL[START] : DRY.ret)));
});
