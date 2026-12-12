// Lesson 14 on the temple stage: four scenes that correct a tile after every step of a walk on the safe arrows. The walks live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable, bell } from '../../assets/stage/stage.js';
import { f1, f2, tile } from '../../games/maze/lesson-room.js';
import { REWARD } from '../../games/maze/sim.js';
import { labelsOf } from '../../games/maze/sampling.js';
import { ROOM, ALT, cap } from '../mdp/sim.js';
import { SAFE, VAL } from '../bellman-equation/sim.js';
import { MC, BIG, MANY } from '../monte-carlo/sim.js';
import { TD, flash, targetCells, nudgeLine } from './sim.js';

const START = ROOM.start, TIMES = MANY.toLocaleString('en'), VS = [null, TD.v1, TD.v2, TD.v3], { u1, u2 } = TD;
const working = u => bell(targetCells(u)) + `<p>The value moves a tenth of the way to the target.</p><p class="st-line">${nudgeLine(u)}</p>`;

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn }) => {
  let n, checked;
  const reset = () => { n = 0; checked = false; };
  const hall = patch => view.set({ at: START, arrows: SAFE.slice(), labels: n ? labelsOf(VS[n]) : [], nums: false, ...patch });
  const show = (at, lit = []) => {
    hall(at === START ? { lit } : { at, lit, outcome: 'big', e: 0.4 });
    chips(n ? `${n < 3 ? n : TIMES} ${n === 1 ? 'walk' : 'walks'}` : '', n ? `${cap(tile(START))}: ${f2(VS[n][START])}` : '');
  };
  const play = async (w, beat) => {
    const labels = n ? labelsOf(VS[n]) : [];
    hall({ labels });
    for (const c of w.steps) {
      await view.walk([c], { beat });
      labels[c.up.s] = f2(c.up.now);
      chips(cap(tile(c.up.s)), f2(c.up.now));
    }
  };
  reset();

  const STEPS = [{
    title: 'Correct a tile after every step',
    task: 'Press Walk. After each step the explorer corrects the tile it just left, using the reward it got and the number on the tile it landed on.',
    controls: () => btn('Walk', 'w', { off: n >= 1 }),
    act: async () => { await play(TD.w1, 220); n = 1; show(BIG, [u1.s]); },
    done: () => n >= 1,
    tale: () => `The last step went from ${tile(u1.s)} onto the chest. Its reward was ${f2(u1.r)}: ${REWARD.big} gold less ${f1(-REWARD.step)} gold of oil. Nothing comes after the chest, so the next value is 0.`,
    extra: () => working(u1),
    means: () => `${cap(tile(u1.s))} moved a tenth of the way from 0 to ${f2(u1.target)}. Every other tile on the walk paid for a step and saw 0 ahead, so it dropped a little below 0.`,
    next: 'Press <b>Next</b>, then <b>Walk again</b>. What happens when a step lands on a tile that already holds a number?',
    sync() { show(n >= 1 ? BIG : START, n >= 1 ? [u1.s] : []); },
  }, {
    title: 'Learn from a guess',
    task: () => `${cap(tile(u2.s2))} now holds a number. Press Walk again and watch the step that lands on it.`,
    controls: () => btn('Walk again', 'w', { off: n >= 2 }),
    act: async () => { await play(TD.w2, 220); n = 2; show(BIG, [u2.s, u2.s2]); },
    done: () => n >= 2,
    tale: () => `On this walk the explorer stepped from ${tile(u2.s)} onto ${tile(u2.s2)}, which held ${f2(u2.next)}. The step cost ${f1(-REWARD.step)} gold of oil.`,
    extra: () => working(u2),
    means: () => `${cap(tile(u2.s))} learned from the guess on ${tile(u2.s2)}. It did not wait for the chest.`,
    next: `Press <b>Next</b>, then <b>Walk ${TIMES} times</b>. After many walks, do the numbers reach the start tile?`,
    sync() { show(n >= 2 ? BIG : START, n >= 2 ? [u2.s, u2.s2] : []); },
  }, {
    title: `Walk ${TIMES} times`,
    task: `After 2 walks the gold of the chest has only reached the last tiles before it. Press Walk ${TIMES} times.`,
    controls: () => btn(`Walk ${TIMES} times`, 'w', { off: n >= 3 }),
    act: async () => { for (const w of flash()) await play(w, 90); n = 3; show(START); },
    done: () => n >= 3,
    tale: 'Each walk carried the numbers about one tile further back from the chest, and every step corrected them a little.',
    extra: () => sheetTable(['', `Value of ${tile(START)}`], [['After 2 walks', f2(TD.v2[START])], [`After ${TIMES} walks`, f2(TD.v3[START])]]),
    means: 'Correcting one guess with the next guess, after every step, is called temporal difference learning.',
    next: 'Press <b>Next</b>, then <b>Compare</b>. Is the number from single-step corrections close to the number from whole walks?',
    sync() { show(START); },
  }, {
    title: 'Compare the two ways',
    task: 'Press Compare to put this number beside the page of old sums that survived and beside the Monte Carlo average of lesson 13.',
    controls: () => btn('Compare', 'c', { off: checked }),
    act: async () => { checked = true; await view.wait(300); },
    done: () => checked,
    tale: 'All three numbers are close, and only the first one needed the odds.',
    extra: () => sheetTable(['', `Value of ${tile(START)}`], [["From the book's odds", f2(VAL[START])], ['Monte Carlo, whole walks', f2(MC.v3[START])], ['Temporal difference, single steps', f2(TD.v3[START])]]),
    means: 'Monte Carlo waits for the end of a walk. Temporal difference learning corrects a tile after every step, so it learns during the walk.',
    sync() { n = 3; show(START); },
  }];

  return {
    place: 4,
    map: ROOM,
    STEPS,
    reset,
    OPEN: {
      story: 'Learning on the way',
      title: 'Why wait for the chest?',
      body: 'The explorer is still in the hall without the rulebook. In lesson 13 it learned nothing until a walk was over. Now it wants to learn while it is still walking, one step at a time.',
      rules: [['drop', 'The floor is wet, and the explorer does not know the odds of a slide.'], ['arrow', 'The explorer follows the safe arrows.'], ['percent', 'After each step, a value moves a tenth of the way to its target.']],
      sync: () => { n = 0; show(START); chips('', ''); },
    },
  };
}, 'hall', ALT);
