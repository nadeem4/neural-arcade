// Lesson 9 stage: two paths run 1,000 times, with the floor dry or slippery, and one table of the results. The rules and the lines it says live in ./sim.js.
import { mountStage } from '../../games/maze/stage-view.js';
import { ROOM, PATHS, batch, mdpTable, sayBatch, allRun } from './sim.js';

const { $, $$, st, say, chips, busy, finish } = mountStage(document.querySelector('.maze-stage'), ROOM);
let slip = false;
const seen = {};

const show = falls => chips('Slip: ' + (slip ? 'on' : 'off'), falls == null ? '' : `Falls: ${falls} of 1,000`);
const draw = () => { $('[data-score]').innerHTML = mdpTable(seen); };

$$('[data-slip]').forEach(b => {
  b.onclick = () => {
    slip = b.dataset.slip === '1';
    $$('[data-slip]').forEach(x => x.setAttribute('aria-pressed', x === b));
    st.reset(); show();
    say(slip ? 'The floor is slippery now. Run both paths again.' : 'Every move does what it is told. Run both paths.');
  };
});

$$('[data-path]').forEach(b => {
  b.onclick = () => {
    const path = b.dataset.path, { name, arrow } = PATHS[path], out = batch(path, slip);
    st.policy = ROOM.cells.map((c, s) => (c === '.' ? arrow(s) : null));
    st.reset(); show(); busy(true);
    st.walk(out.runs[0].steps, () => {
      busy(false); show(out.falls); seen[slip + path] = out; draw();
      say(sayBatch(slip, name, out, seen[slip + 'short']?.avg, seen[slip + 'safe']?.avg));
      if (allRun(seen)) finish();
    });
  };
});

draw(); show(); say('Every move does what it is told. Run both paths.');
