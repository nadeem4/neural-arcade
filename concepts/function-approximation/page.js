// Lesson 18 stage: a table of 100 slices against a small network on the cart, as three step cards. The cards live in ./sim.js.
import { mountCartLesson } from '../../games/balance/stage-view.js';
import * as lesson from './sim.js';

const { NAMES } = lesson;

const pick = {
  wire($, changed) {
    let key = 't3';
    const buttons = $('[data-set]').parentNode.querySelectorAll('[data-set]');
    buttons.forEach(b => { b.onclick = () => { key = b.dataset.set; changed(`The cart now learns with ${NAMES[key].toLowerCase()}.`); }; });
    return { key: () => key, show: () => buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.set === key)) };
  },
};

mountCartLesson(document.querySelector('.cart-stage'), lesson, pick);
