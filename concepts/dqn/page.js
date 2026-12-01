// Lesson 19 stage: the network alone, one push with and without the frozen copy, and the two switches, as three step cards. The cards live in ./sim.js.
import { mountCartLesson } from '../../games/balance/stage-view.js';
import * as lesson from './sim.js';

const { settingKey } = lesson;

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

mountCartLesson(document.querySelector('.cart-stage'), lesson, pick);
