// Lesson 5 stage: the explorer repeats one move, or walks where you send it. The rules and the lines it says live in ./sim.js.
import { stepEnv } from '../../games/maze/sim.js';
import { tile, f1 } from '../../games/maze/lesson-room.js';
import { mountStage, arrowSvg } from '../../games/maze/stage-view.js';
import { ROOM, repeatMove, sayMove } from './sim.js';

const ASK = { one: 'Pick the one move the explorer repeats:', each: 'Pick the next move:' };
const START = { one: 'The explorer stands on tile 13. The treasure is on tile 4.', each: 'Now you choose a move on every tile. Walk the explorer from tile 13 to the treasure.' };

const { $, $$, st, say, chips, result, busy } = mountStage(document.querySelector('.maze-stage'), ROOM);
let mode = 'one', reward = 0, steps = 0, ended = false;

st.label = s => (ROOM.cells[s] === '.' ? s + 1 : null);
const show = () => chips('State: ' + tile(st.s), 'Reward ' + f1(reward));
const fresh = () => { st.reset(); st.policy = Array(ROOM.nStates).fill(null); reward = 0; steps = 0; ended = false; show(); };
st.onStep = c => { st.policy[c.from] = c.a; reward += c.r; steps++; show(); };

function setMode(m) {
  mode = m;
  $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  $('[data-ask]').textContent = ASK[m];
  fresh(); say(START[m]);
}

function repeat(a) {
  fresh();
  const out = repeatMove(a);
  st.walk(out.steps, () => { busy(false); result(out.result); say(out.say); });
}

function choose(a) {
  if (ended) fresh();
  const from = st.s, res = stepEnv(ROOM, from, a);
  st.walk([{ from, a, s2: res.s2, r: res.r, outcome: res.outcome }], () => {
    busy(false); ended = res.done;
    say(sayMove({ from, a, res, steps, reward, policy: st.policy }));
  });
}

$$('[data-mode]').forEach(b => { b.onclick = () => setMode(b.dataset.mode); });
$$('[data-a]').forEach(b => {
  b.insertAdjacentHTML('afterbegin', arrowSvg(+b.dataset.a));
  b.onclick = () => { busy(true); (mode === 'one' ? repeat : choose)(+b.dataset.a); };
});
setMode('one');
