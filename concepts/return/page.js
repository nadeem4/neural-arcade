// Lesson 6 stage: walk to either treasure at a discount of 1 or 0.5, and read the returns in one table. The rules and the lines it says live in ./sim.js.
import { f2 } from '../../games/maze/lesson-room.js';
import { mountStage } from '../../games/maze/stage-view.js';
import { ROOM, walkTo, sayWalk, sumHtml, returnTable } from './sim.js';

const { $, $$, st, say, chips, busy, finish } = mountStage(document.querySelector('.maze-stage'), ROOM);
let g = 1, sum = 0, k = 1;
const seen = {};

const show = () => chips('Discount ' + g, 'Return ' + f2(sum));
const draw = () => { $('[data-score]').innerHTML = returnTable(seen); };
st.onStep = c => { sum += k * c.r; k *= g; show(); };

$$('[data-g]').forEach(b => {
  b.onclick = () => {
    g = +b.dataset.g;
    $$('[data-g]').forEach(x => x.setAttribute('aria-pressed', x === b));
    st.reset(); sum = 0; show();
    say(`The discount is now ${g}. Walk to both treasures.`);
  };
});
$$('[data-go]').forEach(b => {
  b.onclick = () => {
    const which = b.dataset.go, r = walkTo(which, g);
    st.reset(); sum = 0; k = 1; busy(true);
    st.walk(r.steps, () => {
      busy(false); seen[g + which] = r.ret; draw();
      $('[data-sum]').innerHTML = sumHtml(which, g, r.ret);
      say(sayWalk({ which, g, r, near: seen[g + 'near'], far: seen[g + 'far'] }));
      if (seen[g + 'near'] != null && seen[g + 'far'] != null) finish();
    });
  };
});
draw(); show();
say('The explorer can reach two treasures. Which walk is worth more?');
