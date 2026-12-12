// Lesson 15 on the temple stage: four scenes that try every move on tile 26 and then on every tile. The tries live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { f2, tile, NAMES } from '../../games/maze/lesson-room.js';
import { ROOM, ALT, cap } from '../mdp/sim.js';
import { SAFE } from '../bellman-equation/sim.js';
import { X, UPT, RT, LT, TRIES, MOVES, V, Q, DEMO, ARROWS, BEST, CHANGED, FLOORS } from './sim.js';

const TIMES = TRIES.toLocaleString('en');

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn }) => {
  let seen, tried, pointed, all;
  const reset = () => { seen = pointed = all = false; tried = [false, false, false, false]; };
  const hall = patch => view.set({ at: X, lit: [X], nums: false, ...patch });
  const qTable = () => {
    const rows = MOVES.filter(a => tried[a]);
    return sheetTable(['Move', 'Average return'], rows.map(a => [NAMES[a], f2(Q[a])]), tried.every(Boolean) ? rows.indexOf(BEST) : -1);
  };
  reset();

  const STEPS = [{
    title: 'Read the tile values',
    task: `Press Show the values to see the values of the tiles around ${tile(X)}.`,
    controls: () => btn('Show the values', 's', { off: seen }),
    act: async () => { seen = true; STEPS[0].sync(); await view.wait(300); },
    done: () => seen,
    tale: () => `${cap(tile(X))} is worth ${f2(V[X])}. ${cap(tile(UPT))}, above it, is worth ${f2(V[UPT])}. ${cap(tile(RT))}, to the right, is worth ${f2(V[RT])}, and ${tile(LT)}, to the left, is worth ${f2(V[LT])}. Below it is a pit.`,
    means: 'The numbers say which tile is good to stand on. They do not say how risky the move toward it is, because the odds of a slide went with the book.',
    next: 'Press <b>Next</b>, then press <b>Up</b>, <b>Right</b>, <b>Left</b> and <b>Down</b>. Which of the four moves is worth the most?',
    sync() {
      const labels = [];
      if (seen) for (const t of [X, UPT, RT, LT]) labels[t] = f2(V[t]);
      hall({ labels });
      chips(cap(tile(X)), seen ? `Value ${f2(V[X])}` : '');
    },
  }, {
    title: `Try each move ${TIMES} times`,
    task: `Press each move. The explorer makes that move on ${tile(X)}, follows the safe arrows to the end, and does it ${TIMES} times.`,
    controls: () => MOVES.map(a => btn(NAMES[a], 'a' + a, { off: tried[a] })).join(''),
    act: async v => {
      const a = +v.slice(1);
      hall({ arrows: SAFE.map((m, s) => (s === X ? a : m)) });
      await view.walk(DEMO[a].steps, { beat: 150 });
      tried[a] = true;
      STEPS[1].sync();
    },
    live: () => (tried.some(Boolean) ? qTable() : ''),
    done: () => tried.every(Boolean),
    tale: `Each number is the average return of ${TIMES} tries that began with that move, counted the way lesson 13 counts.`,
    extra: qTable,
    means: () => `${cap(tile(X))} now holds four numbers, one for each move. Each one is called a Q-value. The safe arrow on this tile points ${NAMES[BEST]}, so the Q-value of ${NAMES[BEST]}, ${f2(Q[BEST])}, is close to the tile value of ${f2(V[X])}.`,
    next: 'Press <b>Next</b>, then <b>Point the arrow</b>. Which of the four moves has the biggest Q-value?',
    sync() { hall({}); chips(cap(tile(X)), `${tried.filter(Boolean).length} of 4 moves`); },
  }, {
    title: 'Point at the biggest Q-value',
    task: 'Press Point the arrow to point the arrow at the move with the biggest Q-value.',
    controls: () => btn('Point the arrow', 'p', { off: pointed }),
    act: async () => { pointed = true; STEPS[2].sync(); await view.wait(300); },
    done: () => pointed,
    tale: () => `As tiles, ${tile(RT)} at ${f2(V[RT])} and ${tile(UPT)} at ${f2(V[UPT])} look nearly as good as each other. As moves they are far apart: Right is worth ${f2(Q[3])} and Up is worth ${f2(Q[0])}. The biggest of the four numbers is ${f2(Q[BEST])}, and it belongs to ${NAMES[BEST]}.`,
    extra: qTable,
    means: () => `The explorer goes ${NAMES[BEST]}. Right is worth less because that one move can slide down into the pit, and the tries that slid are inside its average.`,
    next: 'Press <b>Next</b>, then <b>Try every tile</b>. Can the explorer choose a move on every tile this way, without knowing the odds?',
    sync() {
      const arrows = [];
      if (pointed) arrows[X] = BEST;
      hall({ arrows });
      chips(cap(tile(X)), pointed ? NAMES[BEST] : '');
    },
  }, {
    title: 'Do it for every tile',
    task: 'Press Try every tile to try every move on every tile the same way.',
    controls: () => btn('Try every tile', 'e', { off: all }),
    act: async () => { all = true; STEPS[3].sync(); await view.wait(300); },
    done: () => all,
    tale: () => `The explorer now holds ${FLOORS * 4} Q-values, four on each of ${FLOORS} tiles, and has drawn the biggest move of each tile as an arrow. Where a different move had a bigger average than the old arrow, the arrow turned. This is the turning step of lesson 12, done without the book. It took ${(FLOORS * 4 * TRIES).toLocaleString('en')} tries.`,
    extra: () => sheetTable(['', 'Count'], [['Q-values the explorer holds', FLOORS * 4], ['Tiles where the new arrow is not the old one', CHANGED]]),
    means: 'A tile value says where it is good to be. A Q-value says what to do there, and the explorer never needed to know where a move lands.',
    sync() { hall({ at: ROOM.start, lit: [], arrows: all ? ARROWS.slice() : [] }); chips('', all ? 'Arrows from Q-values' : ''); },
  }];

  return {
    place: 4,
    map: ROOM,
    STEPS,
    reset,
    OPEN: {
      story: 'Which way from here?',
      title: 'A number is not a direction',
      body: `The explorer is still in the hall without the rulebook. Lesson 14 left a value on every tile of the safe path. The explorer stands on ${tile(X)}, right above a pit, and has to pick a move.`,
      rules: [['drop', 'The floor is wet, and the explorer does not know the odds of a slide.'], ['move', 'The explorer may try any of the four moves on a tile.'], ['arrow', 'After the first move, it follows the safe arrows to the end.']],
      sync: () => { hall({}); chips('', ''); },
    },
  };
}, 'hall', ALT);
