// Lesson 18 stage: a table of 100 slices against a small network on the cart, as three step cards. The cards live in ./sim.js.
import { mountStage, cardPlay, shownTry, mountLive, R, sec } from '../../games/balance/stage-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { CARDS, NAMES, COLS, HINT } from './sim.js';

const ctx = mountStage(document.querySelector('.cart-stage'));
const { $, st, chips } = ctx;

const pick = {
  wire($, changed) {
    let key = 't3';
    const buttons = $('[data-set]').parentNode.querySelectorAll('[data-set]');
    buttons.forEach(b => { b.onclick = () => { key = b.dataset.set; changed(`The cart now learns with ${NAMES[key].toLowerCase()}.`); }; });
    return { key: () => key, show: () => buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.set === key)) };
  },
};

const steps = CARDS.map(c => (c.key ? { ...c, play: done => cardPlay(ctx, NAMES, c.key)(done) } : c));
stepper(ctx, steps, phase => {
  const last = steps.slice(0, phase).reverse().find(s => s.key);
  if (phase === steps.length) return mountLive(ctx, NAMES, pick, COLS, HINT);
  if (last) { const run = shownTry(last.key); st.pose(run.tr); st.curve(R[last.key].curve); chips(NAMES[last.key], `This try: ${sec(run.len)} s`); }
  else { st.pose(); st.curve([]); chips('Tries: 0', ''); }
});
