// Lesson 19 stage: the network alone, one push with and without the frozen copy, and the two switches, as three step cards. The cards live in ./sim.js.
import { mountStage, cardPlay, shownTry, mountLive, R, sec } from '../../games/balance/stage-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { CARDS, NAMES, COLS, HINT, settingKey } from './sim.js';

const ctx = mountStage(document.querySelector('.cart-stage'));
const { st, chips } = ctx;

const pick = {
  wire($, changed) {
    let mem = false, frz = false;
    const mBtn = $('[data-mem]'), fBtn = $('[data-frz]');
    mBtn.onclick = () => { mem = !mem; changed(`The memory is ${mem ? 'on' : 'off'}.`); };
    fBtn.onclick = () => { frz = !frz; changed(`The frozen copy is ${frz ? 'on' : 'off'}.`); };
    return { key: () => settingKey(mem, frz), show() {
      mBtn.textContent = `Memory: ${mem ? 'on' : 'off'}`; mBtn.setAttribute('aria-pressed', mem);
      fBtn.textContent = `Frozen copy: ${frz ? 'on' : 'off'}`; fBtn.setAttribute('aria-pressed', frz);
    } };
  },
};

const steps = CARDS.map(c => (c.key ? { ...c, play: done => cardPlay(ctx, NAMES, c.key)(done) } : c));
stepper(ctx, steps, phase => {
  const last = steps.slice(0, phase).reverse().find(s => s.key);
  if (phase === steps.length) return mountLive(ctx, NAMES, pick, COLS, HINT);
  if (last) { const run = shownTry(last.key); st.pose(run.tr); st.curve(R[last.key].curve); chips(NAMES[last.key], `This try: ${sec(run.len)} s`); }
  else { st.pose(); st.curve([]); chips('Tries: 0', ''); }
});
