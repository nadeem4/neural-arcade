// Lesson 17 on the temple stage: four scenes that set SARSA against Q-learning on the dry hall. The learners live in ./sim.js and ../q-learning/sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { f2, tile, NAMES, GAMMA } from '../../games/maze/lesson-room.js';
import { WALKS, par } from '../../games/maze/sampling.js';
import { ROOM } from '../mdp/sim.js';
import { BIG } from '../monte-carlo/sim.js';
import { nudgeLine } from '../td-learning/sim.js';
import { QL, DRY_ALT, arrowsOf, oddStep } from '../q-learning/sim.js';
import { SA, FALL, SARSA_TARGET, SARSA_NOW } from './sim.js';

const S = ROOM.start, TIMES = WALKS.toLocaleString('en'), odd = QL.odd;

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn }) => {
  let n;
  const reset = () => { n = 0; };
  const hall = patch => view.set({ at: S, nums: false, ...patch });
  reset();

  const STEPS = [{
    title: 'Count the falls',
    task: 'Press Walk and count to watch one walk with a random move in it, then count the falls in the last 1,000 walks.',
    controls: () => btn('Walk and count', 'w', { off: n >= 1 }),
    act: async () => { hall({ arrows: arrowsOf(QL.q) }); await view.walk(FALL, { beat: 260 }); n = 1; STEPS[0].sync(); },
    done: () => n >= 1,
    tale: () => `The explorer made one random move, ${NAMES[1]} on ${tile(S + 1)}, and the walk ended in a pit. In its last 1,000 walks the explorer of lesson 16 fell ${QL.falls} times.`,
    extra: () => `${sheetTable(['Q-learning, last 1,000 walks', ''], [['Falls into a pit', QL.falls], ['Gold brought home per walk, with no discount', f2(QL.reward)]])}<p>The last row counts the gold itself, so it can be bigger than the discounted values on the tiles.</p>`,
    means: 'That path is the best one only for an explorer that never makes a random move. This explorer still does.',
    next: 'Press <b>Next</b>, then <b>Change the target</b>. Will a random move into a pit lower the value of the move before it?',
    sync() { hall({ at: n >= 1 ? FALL[1].s2 : S, arrows: arrowsOf(QL.q), outcome: n >= 1 ? 'pit' : null, e: n >= 1 ? 0.4 : 0 }); chips('Q-learning', n >= 1 ? `${QL.falls} falls` : ''); },
  }, {
    title: 'Change one thing in the update',
    task: 'Take the random step from lesson 16 again. Press Change the target to aim the update at the move the explorer really made next.',
    controls: () => btn('Change the target', 'c', { off: n >= 2 }),
    act: async () => { n = 2; STEPS[1].sync(); await view.wait(300); },
    done: () => n >= 2,
    tale: () => oddStep(odd),
    extra: () => sheetTable(['Update', 'Aims at', 'Target'], [['Q-learning', 'The best next move', `${f2(odd.r)} + ${GAMMA} \u00d7 ${f2(odd.best)} = ${f2(odd.r + GAMMA * odd.best)}`], ['SARSA', 'The move really made next', `${f2(odd.r)} + ${GAMMA} \u00d7 ${par(odd.taken)} = ${f2(SARSA_TARGET)}`]], 1)
      + `<p>The value moves a tenth of the way to the target.</p><p class="st-line">${nudgeLine({ old: odd.old, target: SARSA_TARGET, now: SARSA_NOW })}</p>`,
    means: () => `This update is called SARSA. It lets the random move count. The move toward the tile beside the pits drops from ${f2(odd.old)} to ${f2(SARSA_NOW)}, and walk after walk it keeps dropping.`,
    next: `Press <b>Next</b>, then <b>Walk ${TIMES} times</b>. Will the explorer choose a different path now?`,
    sync() { hall({ at: n >= 2 ? odd.s2 : S, lit: n >= 2 ? [odd.s, odd.s2] : [], arrows: arrowsOf(QL.q) }); chips(n >= 2 ? 'SARSA' : 'Q-learning', ''); },
  }, {
    title: `Walk ${TIMES} times with the new update`,
    task: `Press Walk ${TIMES} times. The explorer starts again from 0 and uses the new update on every step of ${TIMES} walks.`,
    controls: () => btn(`Walk ${TIMES} times`, 'w', { off: n >= 3 }),
    act: async () => {
      hall({ arrows: arrowsOf(SA.q) });
      await view.wait(400);
      await view.walk(SA.path, { beat: 240 });
      n = 3; STEPS[2].sync();
    },
    done: () => n >= 3,
    tale: () => `The new arrows reach the chest in ${SA.path.length} moves, against ${QL.path.length} for lesson 16. The new path runs one row away from the pits, where one random move is not a fall. These are the safe arrows of lesson 9, found again with no book.`,
    extra: () => sheetTable(['', 'Moves from the start to the chest'], [['Q-learning', QL.path.length], ['SARSA', SA.path.length]]),
    means: 'SARSA learned the path that is best for an explorer that still makes random moves.',
    next: 'Press <b>Next</b>, then <b>Compare</b>. Does the longer path fall into pits less often?',
    sync() { hall({ at: n >= 3 ? BIG : S, arrows: arrowsOf(n >= 3 ? SA.q : QL.q), outcome: n >= 3 ? 'big' : null, e: n >= 3 ? 0.4 : 0 }); chips('SARSA', n >= 3 ? `${SA.path.length} moves` : ''); },
  }, {
    title: 'Count the falls again',
    task: 'Both explorers made 2 random moves in 10. Press Compare to put their last 1,000 walks side by side.',
    controls: () => btn('Compare', 'c', { off: n >= 4 }),
    act: async () => { n = 4; STEPS[3].sync(); await view.wait(300); },
    done: () => n >= 4,
    tale: () => `The explorer on the longer path fell ${SA.falls} times, against ${QL.falls}, and it brought home more gold from an average walk.`,
    extra: () => sheetTable(['Last 1,000 walks', 'Q-learning', 'SARSA'], [['Falls into a pit', QL.falls, SA.falls], ['Gold brought home per walk, with no discount', f2(QL.reward), f2(SA.reward)]]),
    means: 'The shortest path is not the safest path. While the explorer still explores, the longer path earns more.',
    sync() { hall({ arrows: arrowsOf(SA.q) }); chips('SARSA', `${SA.falls} falls`); },
  }];

  return {
    place: 4,
    map: ROOM,
    STEPS,
    reset,
    OPEN: {
      story: 'The edge of the pits',
      title: 'The shortest path has a price',
      body: 'The explorer is still in the hall without the rulebook. The arrows of lesson 16 run along the edge of the pits. They never point into one. The explorer still makes 2 random moves in 10, and a random move does not read arrows.',
      rules: [['move', 'The floor is dry, so a move goes where it is sent.'], ['percent', "2 of the explorer's moves in 10 are still random."], ['alert', 'A random move beside a pit can end the walk.']],
      sync: () => { hall({ arrows: arrowsOf(QL.q) }); chips('', ''); },
    },
  };
}, 'hall', DRY_ALT);
