// Lesson 7 stage: three ready policies, a tap to turn an arrow, and Run. The rules and the lines it says live in ./sim.js.
import { GAMMA } from '../../games/maze/lesson-room.js';
import { mountStage } from '../../games/maze/stage-view.js';
import { f2 } from '../return/sim.js';
import { ROOM, READY, runPolicy, turn, pickLine, turnLine, resultLine, sayRun } from './sim.js';

const { $, $$, st, say, chips, result, busy } = mountStage(document.querySelector('.maze-stage'), ROOM);
let name, sum = 0, k = 1, walking = false;

const show = () => chips('Policy: ' + name, 'Return ' + f2(sum));
const rewind = () => { st.reset(); sum = 0; show(); };
const unpress = () => $$('[data-p]').forEach(b => b.setAttribute('aria-pressed', false));
st.onStep = c => { sum += k * c.r; k *= GAMMA; show(); };

function pick(key) {
  name = READY[key][0];
  st.policy = READY[key][1].slice();
  $$('[data-p]').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === key));
  rewind(); say(pickLine(name));
}

st.onTile = s => {
  if (walking || st.policy[s] == null) return;
  st.policy[s] = turn(st.policy[s]);
  name = 'Your own policy';
  unpress(); rewind(); say(turnLine(s, st.policy[s]));
};
$$('[data-p]').forEach(b => { b.onclick = () => pick(b.dataset.p); });
$('[data-back]').onclick = rewind;
$('[data-run]').onclick = () => {
  const r = runPolicy(st.policy);
  rewind(); k = 1; walking = true; busy(true);
  st.walk(r.steps, () => {
    walking = false; busy(false);
    result(resultLine(name, r));
    say(sayRun(name, r));
  });
};
pick('right');
