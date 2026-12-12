// Lesson 16 on the temple stage: four scenes that learn Q-values on the dry hall with no arrows. The learner lives in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable, bell } from '../../assets/stage/stage.js';
import { f2, tile, NAMES, GAMMA } from '../../games/maze/lesson-room.js';
import { ALPHA, WALKS, argmax, par } from '../../games/maze/sampling.js';
import { ROOM } from '../mdp/sim.js';
import { BIG } from '../monte-carlo/sim.js';
import { QL, DRY_BEST, DRY_ALT, arrowsOf, oddStep } from './sim.js';

const S = ROOM.start, TIMES = WALKS.toLocaleString('en'), u1 = QL.w1.steps.at(-1).up, odd = QL.odd, target = odd.r + GAMMA * odd.best;
const startTable = Q => sheetTable(['Move on the start tile', 'Q-value'], [0, 3, 2, 1].map(a => [NAMES[a], f2(Q[S][a])]), [0, 3, 2, 1].indexOf(argmax(Q[S])));

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn }) => {
  let n, shown;
  const reset = () => { n = 0; shown = false; };
  const hall = patch => view.set({ at: S, nums: false, ...patch });
  reset();

  const STEPS = [{
    title: 'Walk once with no arrows',
    task: 'Press Walk. With every Q-value at 0 the explorer has nothing to go on.',
    controls: () => btn('Walk', 'w', { off: n >= 1 }),
    act: async () => {
      hall({});
      let k = 0;
      for (const c of QL.w1.steps) { await view.walk([c], { beat: 170 }); chips(`Move ${++k}`, ''); }
      n = 1; STEPS[0].sync();
    },
    done: () => n >= 1,
    tale: () => `The explorer wandered for ${QL.w1.steps.length} moves and then landed on the chest. The last move was ${NAMES[u1.a]} from ${tile(u1.s)}. Its reward was ${f2(u1.r)}, and nothing comes after the chest.`,
    extra: () => `<p class="st-line">${f2(u1.old)} + ${ALPHA} \u00d7 (${f2(u1.r)} + ${GAMMA} \u00d7 0 \u2212 ${par(u1.old)}) = ${f2(u1.now)}</p>`,
    means: () => `One move, ${NAMES[u1.a]} on ${tile(u1.s)}, now has a value above 0. It is all the explorer knows about the chest.`,
    next: 'Press <b>Next</b>, then <b>Walk 200 times</b>. Will the values spread back to the start tile?',
    sync() {
      const arrows = [];
      if (n >= 1) arrows[u1.s] = u1.a;
      hall({ at: n >= 1 ? BIG : S, lit: n >= 1 ? [u1.s] : [], arrows, outcome: n >= 1 ? 'big' : null, e: n >= 1 ? 0.4 : 0 });
      chips(n >= 1 ? '1 walk' : '', '');
    },
  }, {
    title: 'Walk 200 times',
    task: 'Press Walk 200 times. Each walk carries the values one move further back from the chest.',
    controls: () => btn('Walk 200 times', 'w', { off: n >= 2 }),
    act: async () => { n = 2; STEPS[1].sync(); await view.wait(300); },
    done: () => n >= 2,
    tale: 'The values have reached the start tile. Here are its four moves after 200 walks. Right leads toward the chest. Left bumps the wall and leaves the explorer where it was, so its number follows Right from below. Up and Down have been tried less often, and their numbers have not caught up yet.',
    extra: () => startTable(QL.q200),
    means: 'Every tile the explorer has visited now has a biggest move, drawn as its arrow.',
    next: 'Press <b>Next</b>, then <b>Show the step</b>. When the explorer makes a random move, does that move pull a value down?',
    sync() { hall({ arrows: n >= 2 ? arrowsOf(QL.q200) : [] }); chips(n >= 2 ? '200 walks' : '1 walk', ''); },
  }, {
    title: 'Watch one random move',
    task: 'The explorer still makes 2 random moves in 10. Press Show the step to stop on one step where the next move was random.',
    controls: () => btn('Show the step', 's', { off: shown }),
    act: async () => { shown = true; STEPS[2].sync(); await view.wait(300); },
    done: () => shown,
    tale: () => oddStep(odd),
    extra: () => `<p>The target uses the best next move, not the random one.</p>${bell([['Target', f2(target)], '=', ['Reward', f2(odd.r)], '+', ['Discount', String(GAMMA)], '\u00d7', ['Best next move', f2(odd.best)]])}<p>The move already held ${f2(odd.old)}, so there is nothing to correct.</p>`,
    means: () => `The value stayed at ${f2(odd.now)}. The random move did not drag it down. The explorer learns as if it will always make the best move next.`,
    next: `Press <b>Next</b>, then <b>Walk ${TIMES} times</b>. Can the explorer find the best path while 2 of its moves in 10 are random?`,
    sync() { hall({ at: shown ? odd.s2 : S, lit: shown ? [odd.s, odd.s2] : [], arrows: arrowsOf(QL.q200) }); chips('200 walks', shown ? 'One random move' : ''); },
  }, {
    title: `Walk ${TIMES} times and check`,
    task: `Press Walk ${TIMES} times to finish all ${TIMES} walks. Then the explorer follows the arrows from the start.`,
    controls: () => btn(`Walk ${TIMES} times`, 'w', { off: n >= 4 }),
    act: async () => {
      hall({ arrows: arrowsOf(QL.q) });
      await view.wait(400);
      await view.walk(QL.path, { beat: 240 });
      n = 4; STEPS[3].sync();
    },
    done: () => n >= 4,
    tale: () => `After ${TIMES} walks the arrows lead from the start to the chest in ${QL.path.length} moves. No path from the start has a bigger return than ${f2(DRY_BEST)} on this dry floor.`,
    extra: () => sheetTable(['', 'Value of the best move on the start tile'], [['The biggest return from the start', f2(DRY_BEST)], [`Learned in ${TIMES} walks`, f2(Math.max(...QL.q[S]))]]),
    means: 'The explorer found the best path by itself, while 2 of its moves in 10 were random. This method is called Q-learning.',
    sync() { hall({ at: n >= 4 ? BIG : S, arrows: arrowsOf(n >= 4 ? QL.q : QL.q200), outcome: n >= 4 ? 'big' : null, e: n >= 4 ? 0.4 : 0 }); chips(n >= 4 ? `${TIMES} walks` : '200 walks', ''); },
  }];

  return {
    place: 4,
    map: ROOM,
    STEPS,
    reset,
    OPEN: {
      story: 'No arrows, no book',
      title: 'No arrows this time',
      body: 'The explorer is still in the hall without the rulebook, but the water has drained and the floor is dry, so a move goes where it is sent. The arrows washed away with it. The explorer keeps one idea from lesson 15, that a move has a value, and starts with nothing else: every Q-value is 0, and 2 of its moves in 10 are random.',
      rules: [['move', 'The floor is dry now, so a move goes where it is sent.'], ['percent', "2 of the explorer's moves in 10 are random."], ['coin', 'The chest pays 10 gold, a pit takes 10 gold, a step costs 0.1 gold, and the discount is 0.9.']],
      sync: () => { hall({}); chips('', ''); },
    },
  };
}, 'hall', DRY_ALT);
