// Lesson 9 stage: two paths run 1,000 times, with the floor dry or slippery. The rules and the lines it says live in ./sim.js.
import { mountStage } from '../../games/maze/stage-view.js';
import { ROOM, PATHS, batch, resultRow, sayBatch } from './sim.js';

const { $$, st, say, chips, result, busy } = mountStage(document.querySelector('.maze-stage'), ROOM);
let slip = false;
const avg = {};

const show = falls => chips('Slip: ' + (slip ? 'on' : 'off'), falls == null ? '' : `Falls: ${falls} of 1,000`);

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
      busy(false); show(out.falls); avg[slip + path] = out.avg;
      result(resultRow(slip, name, out));
      say(sayBatch(slip, name, out, avg[slip + 'short'], avg[slip + 'safe']));
    });
  };
});

show(); say('Every move does what it is told. Run both paths.');
