// Lesson 5 stage: the explorer walks where you send it, one move at a time. The rules and the lines it says live in ./sim.js.
import { stepEnv } from '../../games/maze/sim.js';
import { tile, f1 } from '../../games/maze/lesson-room.js';
import { mountStage, arrowSvg } from '../../games/maze/stage-view.js';
import { ROOM, afterMove } from './sim.js';

const START = 'The explorer stands on tile 13. The treasure is on tile 4.';
const { $, $$, st, say, chips, result, busy, finish } = mountStage(document.querySelector('.maze-stage'), ROOM);
let reward = 0, steps = 0, ended = false, moves = [];

st.label = s => (ROOM.cells[s] === '.' ? s + 1 : null);
const show = () => chips('State: ' + tile(st.s), 'Total ' + f1(reward));
const fresh = () => { st.reset(); st.policy = Array(ROOM.nStates).fill(null); reward = 0; steps = 0; ended = false; moves = []; show(); };
st.onStep = c => { st.policy[c.from] = c.a; reward += c.r; steps++; show(); };

$('[data-back]').onclick = () => { fresh(); say(START); };
$$('[data-a]').forEach(b => {
  b.insertAdjacentHTML('afterbegin', arrowSvg(+b.dataset.a));
  b.onclick = () => {
    if (ended) fresh();
    const a = +b.dataset.a, from = st.s, res = stepEnv(ROOM, from, a);
    moves.push(a);
    busy(true);
    st.walk([{ from, a, s2: res.s2, r: res.r, outcome: res.outcome }], () => {
      busy(false); ended = res.done;
      const out = afterMove({ from, a, res, steps, reward, earlier: moves.slice(0, -1) });
      if (out.result) { result(out.result); finish(); }
      say(out.say);
    });
  };
});
fresh(); say(START);
