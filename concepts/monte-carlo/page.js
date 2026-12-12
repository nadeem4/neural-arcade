// Lesson 13 on the temple stage: four scenes that score the start tile by walking the safe arrows and averaging the returns. The walks live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { f2, tile } from '../../games/maze/lesson-room.js';
import { REWARD } from '../../games/maze/sim.js';
import { labelsOf } from '../../games/maze/sampling.js';
import { ROOM, ALT, cap } from '../mdp/sim.js';
import { SAFE, VAL } from '../bellman-equation/sim.js';
import { START, BIG, MANY, MC, flash, returnLines } from './sim.js';

const TIMES = MANY.toLocaleString('en'), VS = [null, MC.v1, MC.v2, MC.v3], R1 = MC.w1.ret, R2 = MC.w2.ret;
const lines = a => a.map(l => `<p class="st-line">${l}</p>`).join('');

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn }) => {
  let n, checked;
  const reset = () => { n = 0; checked = false; };
  const hall = patch => view.set({ at: START, arrows: SAFE.slice(), labels: n ? labelsOf(VS[n]) : [], nums: false, ...patch });
  const show = at => {
    hall(at === START ? {} : { at, outcome: 'big', e: 0.4 });
    chips(n ? `${n < 3 ? n : TIMES} ${n === 1 ? 'walk' : 'walks'}` : '', n ? `${cap(tile(START))}: ${f2(VS[n][START])}` : '');
  };
  const play = async (w, beat) => {
    hall({});
    let k = 0;
    for (const c of w.steps) { await view.walk([c], { beat }); chips(`Move ${++k}`, ''); }
  };
  reset();

  const STEPS = [{
    title: 'Walk once',
    task: 'Press Walk. The explorer follows the safe arrows on the wet floor, all the way to the chest.',
    controls: () => btn('Walk', 'w', { off: n >= 1 }),
    act: async () => { await play(MC.w1, 200); n = 1; show(BIG); },
    done: () => n >= 1,
    tale: () => `The walk took ${MC.w1.steps.length} moves and ended at the chest. Only then could the explorer add up the return from each tile it had passed, the way lesson 6 did. From the start tile the chest is ${MC.w1.steps.length} moves away, so its gold is discounted ${MC.w1.steps.length - 1} times, and every move burned oil.`,
    extra: () => sheetTable(['From', 'Return to the end'], [['The last tile before the chest', f2(REWARD.big + REWARD.step)], [cap(tile(START)), f2(R1)]]) + lines(returnLines(MC.w1.steps.length, R1)),
    means: () => `After one walk the start tile is worth ${f2(R1)}. Nothing was learned until the walk ended.`,
    next: 'Press <b>Next</b>, then <b>Walk again</b>. Will the second walk give the same return?',
    sync() { show(n >= 1 ? BIG : START); },
  }, {
    title: 'Walk a second time',
    task: 'Press Walk again. The floor is the same, and the slides will not be.',
    controls: () => btn('Walk again', 'w', { off: n >= 2 }),
    act: async () => { await play(MC.w2, 200); n = 2; show(BIG); },
    done: () => n >= 2,
    tale: () => `This walk slid more. It took ${MC.w2.steps.length} moves, so its return from the start tile is smaller: ${f2(R2)}. The value of the start tile is the average of the two returns.`,
    extra: () => lines([...returnLines(MC.w2.steps.length, R2), `Average: (${f2(R1)} + ${f2(R2)}) \u00f7 2 = ${f2(MC.v2[START])}`]),
    means: 'Two walks gave two different returns. The value is their average.',
    next: `Press <b>Next</b>, then <b>Walk ${TIMES} times</b>. Does the average settle on one number after many walks?`,
    sync() { show(n >= 2 ? BIG : START); },
  }, {
    title: `Walk ${TIMES} times`,
    task: `Two walks are not much to go on. Press Walk ${TIMES} times.`,
    controls: () => btn(`Walk ${TIMES} times`, 'w', { off: n >= 3 }),
    act: async () => { for (const w of flash()) await play(w, 90); n = 3; show(START); },
    done: () => n >= 3,
    tale: 'Every walk added one more return to the average of each tile it passed. Lucky walks and unlucky walks cancel out, and the average stops moving.',
    extra: () => sheetTable(['', `Value of ${tile(START)}`], [['After 2 walks', f2(MC.v2[START])], [`After ${TIMES} walks`, f2(MC.v3[START])]]),
    means: 'Scoring a tile by averaging the returns of whole walks is called the Monte Carlo method.',
    next: `Press <b>Next</b>, then <b>Compare</b>. Does the average of ${TIMES} walks match a value worked out from the lost book's odds?`,
    sync() { show(START); },
  }, {
    title: 'Check against the lost book',
    task: () => `One page of the explorer's old sums survived. It was worked out from the book's odds, and it says the start tile is worth ${f2(VAL[START])} under these arrows. Press Compare.`,
    controls: () => btn('Compare', 'c', { off: checked }),
    act: async () => { checked = true; await view.wait(300); },
    done: () => checked,
    tale: 'The page was worked out from the odds. The explorer never saw the odds, and it only walked.',
    extra: () => sheetTable(['', `Value of ${tile(START)}`], [["From the book's odds", f2(VAL[START])], [`From ${TIMES} walks`, f2(MC.v3[START])]]),
    means: `The two numbers are close. They are not equal, because ${TIMES} walks are only a sample, and another batch would land a little differently.`,
    sync() { n = 3; show(START); },
  }];

  return {
    place: 4,
    map: ROOM,
    STEPS,
    reset,
    OPEN: {
      story: 'The rulebook is lost',
      title: 'The book is gone',
      body: 'This is the hall without the rulebook. Water has reached the wall of the great hall, and the rulebook is pulp. The floor is still wet and the odds are lost. The explorer still has the safe arrows of lesson 9, and it can still walk.',
      rules: [['drop', 'The floor is still wet, and the odds of a slide went with the book.'], ['arrow', 'The explorer follows the safe arrows, one row further from the pits.'], ['coin', 'The chest pays 10 gold, a pit takes 10 gold, a step costs 0.1 gold, and the discount is 0.9.']],
      sync: () => { n = 0; show(START); chips('', ''); },
    },
  };
}, 'hall', ALT);
