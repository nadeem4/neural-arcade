// Lesson 7 stage: three ready policies, a tap to turn an arrow, Run, and one table of what each earned. The rules and the lines it says live in ./sim.js.
import { GAMMA, f2 } from '../../games/maze/lesson-room.js';
import { mountStage } from '../../games/maze/stage-view.js';
import { ROOM, READY, runPolicy, turn, pickLine, turnLine, sayRun, policyTable } from './sim.js';

const { $, $$, st, say, chips, busy, finish } = mountStage(document.querySelector('.maze-stage'), ROOM);
let name, sum = 0, k = 1, walking = false;
const seen = {};

const show = () => chips('Policy: ' + name, 'Return ' + f2(sum));
const draw = () => { $('[data-score]').innerHTML = policyTable(seen); };
const rewind = () => { st.reset(); sum = 0; show(); };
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
  $$('[data-p]').forEach(b => b.setAttribute('aria-pressed', false));
  rewind(); say(turnLine(s, st.policy[s]));
};
$$('[data-p]').forEach(b => { b.onclick = () => pick(b.dataset.p); });
$('[data-run]').onclick = () => {
  const r = runPolicy(st.policy);
  rewind(); k = 1; walking = true; busy(true);
  st.walk(r.steps, () => {
    walking = false; busy(false);
    seen[name] = r; draw();
    const left = Object.values(READY).filter(([n]) => !seen[n]).length;
    say(sayRun(name, r, left));
    if (!left) finish();
  });
};
draw(); pick('right');
