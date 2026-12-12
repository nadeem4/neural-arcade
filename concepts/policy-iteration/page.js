// Lesson 12 on the temple stage: five scenes that score the short path, turn its arrows and compare with value iteration. The rounds live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { f2, tile } from '../../games/maze/lesson-room.js';
import { ROOM, ALT, SIDEWAYS, cap } from '../mdp/sim.js';
import { tilesWord } from '../policy/sim.js';
import { START, ROUNDS, LASTROUND, CAPS, DIFFER, AGAIN, SWEEPS_USED } from './sim.js';
import { SWEEPS } from '../value-iteration/sim.js';

const R = ROUNDS;
const nums = W => W.map((v, s) => (ROOM.cells[s] === '.' ? f2(v) : null));

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn, paint }) => {
  let p, compared;
  const reset = () => { p = 0; compared = false; };
  const hall = patch => view.set({ at: START, nums: false, ...patch });
  const show = q => {
    const k = Math.min(Math.floor(q / 2), LASTROUND), scored = q % 2 === 1 || q >= 2 * R.length;
    hall({ arrows: R[k].pol.slice(), labels: scored ? nums(R[k].W) : [], lit: !scored && k ? R[k - 1].turned : [] });
    chips(`Round ${k + 1}`, scored ? `${cap(tile(START))}: ${f2(R[k].W[START])}` : k ? `${R[k - 1].turned.length} turned` : '');
  };
  reset();

  const roundStep = k => ({
    controls: () => btn(p % 2 ? 'Turn the arrows' : 'Score the arrows', 'go', { off: p >= CAPS[k] }),
    act: async () => { p += 1; show(p); paint(); await view.wait(300); },
    done: () => p >= CAPS[k],
    sync() { show(Math.min(p, CAPS[k])); },
  });

  const STEPS = [{
    ...roundStep(0),
    title: 'Score the short path',
    task: 'These arrows are the short path of lesson 9. Press Score the arrows to write on every tile the value it earns under these arrows.',
    tale: () => `Under the short path the start tile is worth ${f2(R[0].W[START])}. The arrows run beside the pits, and ${SIDEWAYS} move in 10 slides into one.`,
    means: 'Scoring a policy gives every tile the return it can expect under those arrows.',
    next: 'Press <b>Next</b>, then <b>Turn the arrows</b>. Will some arrows turn to a better move?',
  }, {
    ...roundStep(1),
    title: 'Turn each arrow to its best move',
    task: 'Press Turn the arrows. On every tile the arrow turns to the move that is worth the most one step ahead, judged by the numbers just written.',
    tale: () => `${R[0].turned.length} arrows turned, on the tiles now lit. Each one found a move worth more than the move it had.`,
    means: 'Turning the arrows gives a policy at least as good as the one before.',
    next: 'Press <b>Next</b>, then <b>Score the arrows</b> and <b>Turn the arrows</b> again. Is the start tile worth more under the new arrows?',
  }, {
    ...roundStep(2),
    title: 'Score the new arrows and turn again',
    task: 'The numbers on the tiles belonged to the old arrows. Press Score the arrows for the new arrows, then press Turn the arrows.',
    tale: () => `Under the new arrows the start tile is worth ${f2(R[1].W[START])}, up from ${f2(R[0].W[START])}. ${R[1].turned.length ? `Then ${R[1].turned.length} more ${R[1].turned.length > 1 ? 'arrows' : 'arrow'} turned.` : 'Then no arrow turned.'}${AGAIN.length ? ` ${cap(tilesWord(AGAIN))} turned for the second time, because the new numbers changed which move looks best.` : ''}`,
    means: 'Each round has two halves: score the policy, then improve it.',
    next: 'Press <b>Next</b> and keep pressing <b>Score the arrows</b> and <b>Turn the arrows</b>. Does a round ever come where no arrow turns?',
  }, {
    ...roundStep(3),
    title: 'Repeat until no arrow turns',
    task: 'Keep pressing Score the arrows and Turn the arrows until a turn changes nothing.',
    tale: () => `In round ${R.length} the explorer scored the arrows and no arrow turned. Every arrow already points to its best move, so these arrows are the best policy. The start tile is worth ${f2(R[LASTROUND].W[START])}.`,
    means: 'Scoring a policy and turning its arrows until none turns is called policy iteration.',
    next: 'Press <b>Next</b>, then <b>Compare</b>. Do policy iteration and value iteration end with the same arrows?',
  }, {
    title: 'Compare with value iteration',
    task: 'Press Compare to put this plan beside the one from the last lesson.',
    controls: () => btn('Compare', 'cmp', { off: compared }),
    act: async () => { compared = true; await view.wait(300); },
    done: () => compared,
    tale: () => `Both plans end with the same arrows${DIFFER ? ` on all but ${DIFFER} tiles` : ''} and the same value for the start tile. Policy iteration got there in ${R.length} rounds. Value iteration took ${SWEEPS_USED} sweeps. Each Score is itself many sweeps under one fixed set of arrows, so policy iteration takes fewer rounds, not less work.`,
    extra: () => sheetTable(['', 'Policy iteration', 'Value iteration'], [['Rounds or sweeps', R.length, SWEEPS_USED], [`Value of ${tile(START)}`, f2(R[LASTROUND].W[START]), f2(SWEEPS.at(-1)[START])]]),
    means: 'Both plans read the odds and the rewards from the rulebook. The next lesson takes the rulebook away.',
    sync() { hall({ arrows: R[LASTROUND].pol.slice() }); chips(`Round ${R.length}`, 'Best arrows'); },
  }];

  return {
    place: 3,
    map: ROOM,
    STEPS,
    reset,
    OPEN: {
      story: 'The short path, again',
      title: 'Arrows first',
      body: 'The explorer is still in the great hall. In lesson 11 the arrows were right long before the numbers settled. This time the explorer works on the arrows themselves, starting from the short path.',
      rules: [['book', 'The rulebook lists the odds and the reward of every move on every tile.'], ['arrow', 'The arrows start as the short path, which runs beside the pits.'], ['coin', 'The chest pays 10 gold, a pit takes 10 gold, a step costs 0.1 gold, and the discount is 0.9.']],
      sync: () => { show(0); chips('', ''); },
    },
  };
}, 'hall', ALT);
