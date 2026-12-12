// Lesson 11 on the temple stage: five scenes that sweep the Bellman equation over the wet hall. The sweeps live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { f2, tile, NAMES } from '../../games/maze/lesson-room.js';
import { REWARD } from '../../games/maze/sim.js';
import { SETTLED } from '../../games/maze/planning.js';
import { ROOM, ALT, cap } from '../mdp/sim.js';
import { tilesWord } from '../policy/sim.js';
import { START, SWEEPS, LAST, REACH, ARROWS, FINAL, CAPS, moved, numbers, front } from './sim.js';

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn, paint }) => {
  let idx, shown;
  const reset = () => { idx = 0; shown = false; };
  const hall = patch => view.set({ at: START, nums: false, ...patch });
  const show = k => { hall({ labels: numbers(k), lit: front(k) }); chips(`Sweep ${k}`, `${cap(tile(START))}: ${f2(SWEEPS[k][START])}`); };
  reset();

  const sweepStep = k => ({
    controls: () => btn('Sweep', 'sweep', { off: idx >= CAPS[k] }),
    act: async () => { idx += 1; show(idx); paint(); await view.wait(260); },
    live: () => (idx > 1 ? `<p class="st-line">That was sweep ${idx}. The biggest change was ${f2(moved(idx))}.</p>` : ''),
    done: () => idx >= CAPS[k],
    sync() { show(Math.min(idx, CAPS[k])); },
  });

  const STEPS = [{
    ...sweepStep(0),
    title: 'Sweep the room once',
    task: 'Press Sweep. Every tile uses the Bellman equation once, with the numbers its neighbours hold now.',
    tale: () => `Most tiles now show ${f2(REWARD.step)}: one step of oil and nothing more, because their neighbours still held zero. Only ${tilesWord(front(1))}, beside the chest, ${front(1).length > 1 ? 'are' : 'is'} above zero.`,
    means: 'One sweep moves the gold of the chest one tile back.',
    next: 'Press <b>Next</b>, then <b>Sweep</b> again. Does the gold of the chest travel one more tile?',
  }, {
    ...sweepStep(1),
    title: 'Sweep a second time',
    task: 'Press Sweep again. The same rule runs on every tile, with the new numbers.',
    tale: () => `${cap(tilesWord(front(2)))} rose above zero this time. A tile can only learn what the tile beside it already knew.`,
    means: 'Each sweep carries the gold one tile further from the chest.',
    next: 'Press <b>Next</b>, then press <b>Sweep</b> until the start tile shows a number above zero. How many sweeps does that take?',
  }, {
    ...sweepStep(2),
    title: 'Sweep until the gold reaches the start',
    task: () => `Press Sweep until the start tile, ${tile(START)}, shows a number above zero.`,
    tale: () => `It took ${REACH} sweeps for the gold of the chest to reach ${tile(START)}, which now shows ${f2(SWEEPS[REACH][START])}. The numbers are still moving.`,
    means: 'The first value came from the chest. Every other value was passed back from it, one sweep at a time.',
    next: 'Press <b>Next</b>, then <b>Keep sweeping</b>. Do the numbers ever stop moving?',
  }, {
    title: 'Sweep until the numbers stop moving',
    task: 'Press Keep sweeping, and watch the biggest change from one sweep to the next shrink.',
    controls: () => btn('Keep sweeping', 'rest', { off: idx >= LAST }),
    act: async () => {
      while (idx < LAST) { idx += 1; hall({ labels: numbers(idx) }); chips(`Sweep ${idx}`, `Change ${f2(moved(idx))}`); await view.wait(150); }
    },
    done: () => idx >= LAST,
    tale: () => `At sweep ${LAST} no number moved by as much as ${SETTLED}. The start tile settled at ${f2(SWEEPS[LAST][START])}.`,
    means: 'Repeating one small rule on every tile until the numbers settle is called value iteration.',
    next: 'Press <b>Next</b>, then <b>Show the arrows</b>. Can the best move on every tile be read straight from the numbers?',
    sync() { show(Math.max(REACH, Math.min(idx, LAST))); },
  }, {
    title: 'Read the best move from the numbers',
    task: 'Press Show the arrows. On every tile an arrow turns to the move that is worth the most one step ahead.',
    controls: () => btn('Show the arrows', 'arrows', { off: shown }),
    act: async () => { shown = true; STEPS[4].sync(); await view.wait(300); },
    done: () => shown,
    tale: () => `From ${tile(START)} the first arrow says ${NAMES[ARROWS[START]]}, away from the pits, and the arrows then lead to the chest. Nobody carved them: they were read from the numbers.`,
    means: () => `These arrows were already in place at sweep ${FINAL}, long before the numbers settled at sweep ${LAST}. The next lesson makes use of that.`,
    sync() { hall(shown ? { arrows: ARROWS.slice() } : { labels: numbers(LAST) }); chips(`Sweep ${LAST}`, shown ? 'Best arrows' : ''); },
  }];

  return {
    place: 3,
    map: ROOM,
    STEPS,
    reset,
    OPEN: {
      story: 'The book and a blank floor',
      title: 'Every tile at once',
      body: 'The explorer is still in the great hall, with the one-step rule of lesson 10. The value of a tile leans on the value of the next tile, and that one leans on the tile after it. The explorer writes zero on every tile and lets the equation correct them. One sweep is the Spread of lesson 8, now on the wet hall.',
      rules: [['book', 'The rulebook lists the odds and the reward of every move on every tile.'], ['drop', 'On the wet floor, 8 moves in 10 go where they were sent, and 1 in 10 slides to each side.'], ['coin', 'The chest pays 10 gold, a pit takes 10 gold, a step costs 0.1 gold, and the discount is 0.9.']],
      sync: () => { hall({ labels: numbers(0) }); chips('', ''); },
    },
  };
}, 'hall', ALT);
