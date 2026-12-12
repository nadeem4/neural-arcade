// Lesson 10 on the temple stage: four scenes that score tile 27 the long way, the short way, on the wet floor and by 1,000 walks. The rows and sums live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable, bell } from '../../assets/stage/stage.js';
import { f1, f2, tile, NAMES, GAMMA } from '../../games/maze/lesson-room.js';
import { REWARD } from '../../games/maze/sim.js';
import { ROOM, ALT, STRAIGHT, SIDEWAYS, cap } from '../mdp/sim.js';
import { X, NEXT, MOVE, STAR, ARROWS, DRY, DRY_NEXT, LANDS, WALKS, returnOf, liveSum, longRows, bellCells, wetRows, bestWalk, manyAvg } from './sim.js';

const TIMES = WALKS.toLocaleString('en');
const HEAD = ['Move', 'Reward', 'Discount', 'Counts for'];

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn, resync, paint }) => {
  let landed, walked, shortcut, wet, many;
  const reset = () => { landed = []; walked = shortcut = wet = false; many = null; };
  const hall = patch => view.set({ at: ROOM.start, nums: false, ...patch });
  reset();

  const STEPS = [{
    title: 'Score a tile the long way',
    task: `The floor is dry for now. Press Walk, and add up what the walk from ${tile(X)} earns.`,
    controls: () => btn(`Walk from ${tile(X)}`, 'walk', { off: walked }),
    act: async () => {
      hall({ at: X, lit: [X] });
      landed = [];
      for (const c of DRY.steps) {
        await view.walk([c]);
        landed.push(c);
        chips(`Move ${landed.length}`, `Return ${f2(returnOf(landed))}`);
        paint();
      }
      walked = true;
    },
    live: () => (landed.length ? `<p class="st-line">${liveSum(landed)}</p>` : ''),
    done: () => walked,
    tale: () => `The walk from ${tile(X)} took ${DRY.steps.length} moves. Each reward counts for less the later it arrives, and together they come to ${f2(DRY.ret)}.`,
    extra: () => sheetTable(HEAD, longRows(), DRY.steps.length),
    means: () => `The value of ${tile(X)} is ${f2(DRY.ret)}. Scoring it this way took the whole walk.`,
    next: 'Press <b>Next</b>, then <b>Use the next tile</b>. Can one step and one stored number give the same value as the whole walk?',
    sync() { hall({ at: walked ? DRY.steps.at(-1).s2 : X, lit: [X], outcome: walked ? 'big' : null, e: walked ? 0.4 : 0 }); chips(cap(tile(X)), walked ? `Return ${f2(DRY.ret)}` : ''); },
  }, {
    title: 'Score it the short way',
    task: () => `${cap(tile(NEXT))} already has its value. Press Use the next tile to score ${tile(X)} from one step and that one number.`,
    controls: () => btn('Use the next tile', 'short', { off: shortcut }),
    act: async () => { shortcut = true; resync(); await view.wait(300); },
    done: () => shortcut,
    tale: () => `One step costs ${f1(-REWARD.step)} gold of oil. The rest of the walk is already stored on ${tile(NEXT)}, so it only needs the discount.`,
    extra: () => bell(bellCells()),
    means: () => `This is the Bellman equation. It gives ${f2(REWARD.step + GAMMA * DRY_NEXT)}, the same value as the long walk.`,
    next: 'Press <b>Next</b>, then <b>Wet the floor</b>. Does the equation still work when a move can slide to the side?',
    sync() {
      const labels = [];
      labels[NEXT] = f2(DRY_NEXT);
      if (shortcut) labels[X] = f2(DRY.ret);
      hall({ lit: shortcut ? [X, NEXT] : [NEXT], labels });
      chips(cap(tile(X)), shortcut ? `Value ${f2(DRY.ret)}` : '');
    },
  }, {
    title: 'Make the floor wet',
    task: () => `On a wet floor a move has three possible landings, and the best move on ${tile(X)} is now ${NAMES[MOVE]}, away from the pits. Press Wet the floor to see the landings of that move.`,
    controls: () => btn('Wet the floor', 'wet', { off: wet }),
    act: async () => { wet = true; resync(); await view.wait(300); },
    done: () => wet,
    tale: () => `${STRAIGHT} times in 10 the move ${NAMES[MOVE]} lands where it was sent. ${SIDEWAYS} time in 10 it slides to each side. Each landing has its own worth: the reward of the step plus ${GAMMA} times the value of the tile it lands on. Every tile is worth less on a wet floor, because any move can slide. The next lesson shows where these wet values come from.`,
    extra: () => sheetTable(['Lands on', 'Odds', 'Worth'], wetRows(), LANDS.length),
    means: () => `On a wet floor the Bellman equation takes the average over the landings, each weighted by its odds. ${cap(tile(X))} is worth ${f2(STAR[X])}.`,
    next: `Press <b>Next</b>, then <b>Walk ${TIMES} times</b>. Will the average of the walks match the value the equation gave?`,
    sync() {
      if (!wet) { hall({ lit: [X] }); chips(cap(tile(X)), ''); return; }
      const labels = [], arrows = [];
      arrows[X] = MOVE;
      for (const o of LANDS) if (!o.done) labels[o.s2] = f2(STAR[o.s2]);
      hall({ lit: LANDS.map(o => o.s2), labels, arrows });
      chips(cap(tile(X)), `Value ${f2(STAR[X])}`);
    },
  }, {
    title: `Check with ${TIMES} walks`,
    task: () => `The equation says ${tile(X)} is worth ${f2(STAR[X])}. Press Walk ${TIMES} times. The explorer walks from it ${TIMES} times on the wet floor, and you compare the average with that number.`,
    controls: () => btn(`Walk ${TIMES} times`, 'many', { off: many !== null }),
    act: async () => {
      hall({ at: X, arrows: ARROWS.slice() });
      await view.walk(bestWalk().steps, { beat: 180 });
      many = manyAvg();
    },
    done: () => many !== null,
    tale: () => `The explorer walked from ${tile(X)} ${TIMES} times, each time following the best arrows, and the walks averaged ${f2(many)}.`,
    extra: () => sheetTable(['', `Value of ${tile(X)}`], [['From the equation', f2(STAR[X])], [`Average of ${TIMES} walks`, f2(many)]]),
    means: 'The equation and the walks agree, and the equation needed no walking. It did need the value of the next tile, and the next lesson asks where that comes from.',
    sync() { hall({ at: X, arrows: many === null ? [] : ARROWS.slice() }); chips(cap(tile(X)), many === null ? '' : `Value ${f2(STAR[X])}`); },
  }];

  return {
    place: 3,
    map: ROOM,
    STEPS,
    reset,
    OPEN: {
      story: 'A book on the wall',
      title: 'The rulebook in hand',
      body: 'The explorer is still in the great hall. From lesson 9 it holds the rulebook of the hall. It asks whether a tile can be scored without walking all the way to the chest.',
      rules: [['book', 'The rulebook lists the odds and the reward of every move on every tile.'], ['drop', 'On the wet floor, 8 moves in 10 go where they were sent, and 1 in 10 slides to each side.'], ['coin', 'The chest pays 10 gold, a pit takes 10 gold, a step costs 0.1 gold, and the discount is 0.9.']],
      sync: () => { hall({ lit: [X] }); chips('', ''); },
    },
  };
}, 'hall', ALT);
