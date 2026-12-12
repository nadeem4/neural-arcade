// Lesson 18 on the temple stage: four scenes in the cavern that learn three weights from two clues. The recorded run lives in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable, bell } from '../../assets/stage/stage.js';
import { f2, tile, NAMES, GAMMA } from '../../games/maze/lesson-room.js';
import { par } from '../../games/maze/sampling.js';
import { greedyWalk, CAVERN_ALT } from '../../games/maze/cavern.js';
import { CAVERN, CFLOOR, CHEST, CLUE_WALKS, D, START, HALL_Q, CAV_Q, X, TOP, glowOf, lands, glowLabels, arrows, startSteps } from './sim.js';

const GLOW = CAVERN.cells.map((c, s) => glowOf(s));

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn }) => {
  let n;
  const reset = () => { n = 0; };
  const cave = patch => view.set({ at: START, nums: false, ...patch });
  reset();

  const STEPS = [{
    title: 'Count what a table knows',
    task: `Press Walk ${CLUE_WALKS} times. The explorer makes ${CLUE_WALKS} walks, each from a tile picked at random, and counts the moves it has tried.`,
    controls: () => btn(`Walk ${CLUE_WALKS} times`, 'w', { off: n >= 1 }),
    act: async () => { n = 1; STEPS[0].sync(); },
    done: () => n >= 1,
    tale: () => `A table needs one Q-value for every move on every tile, ${CAV_Q} in all. After ${CLUE_WALKS} walks the explorer has tried ${D.tried} of them, most of them once, and it has never stood on ${CFLOOR.length - D.seen} of the tiles.`,
    extra: () => sheetTable(['', 'Q-values in the table'], [['The great hall', HALL_Q], ['The cavern', CAV_Q], [`Moves tried in ${CLUE_WALKS} walks`, D.tried]]),
    means: 'A table learns nothing about a move the explorer has never tried. In a big place that is most of them.',
    next: 'Press <b>Next</b>, then <b>Show the glow</b>. Is there a clue the explorer can read on a tile it has never visited?',
    sync() { cave({}); chips(n >= 1 ? `${CLUE_WALKS} walks` : '', n >= 1 ? `${D.tried} of ${CAV_Q} moves` : ''); },
  }, {
    title: 'Look at two clues',
    flat: true,
    task: 'The chest glows, and the explorer can see how bright the glow is on any tile. Press Show the glow to read the glow of every tile.',
    controls: () => btn('Show the glow', 'g', { off: n >= 2 }),
    act: async () => { n = 2; STEPS[1].sync(); },
    done: () => n >= 2,
    tale: () => `Beside the chest the glow is ${f2(GAMMA)}. Every step further away it is ${GAMMA} times as bright, so the start tile, ${startSteps} steps away, gets ${f2(glowOf(START))}. The glow fades by the same ${GAMMA} as the discount, so it is a clue chosen to be close to the answer. The second clue is whether a tile is a pit: 1 for a pit, 0 for floor.`,
    means: 'Every tile has these two clues, whether the explorer has stood on it or not. A clue like this is called a feature.',
    next: 'Press <b>Next</b>, then <b>Learn the three numbers</b>. Can three numbers stand in for a whole table of Q-values?',
    sync() { cave({ labels: n >= 2 ? glowLabels() : [], tint: n >= 2 ? GLOW : [] }); chips(n >= 2 ? 'Glow of each tile' : '', ''); },
  }, {
    title: 'Learn three numbers, not a table',
    task: () => `The explorer scores a move with a sum: a base number, plus a weight times the glow of the tile ahead, plus a weight times its pit clue. Press Learn the three numbers to learn them from the same ${CLUE_WALKS} walks.`,
    controls: () => btn('Learn the three numbers', 'w', { off: n >= 3 }),
    act: async () => { n = 3; STEPS[2].sync(); },
    done: () => n >= 3,
    tale: () => `After each step the explorer corrected the three numbers a little, the way lesson 16 corrected one Q-value. Here is the sum for ${NAMES[TOP.a]} on ${tile(X)}, where the glow ahead is ${f2(TOP.f[1])} and there is no pit.`,
    extra: () => {
      const r = x => Math.round(x * 100) / 100, w = D.w.map(r), g = r(TOP.f[1]), val = f2(w[0] + w[1] * g + w[2] * TOP.f[2]);
      return bell([['Value of the move', val], '=', ['Base', f2(w[0])], '+', [`${f2(w[1])} \u00d7 glow`, f2(w[1] * g)], '+', [`${f2(w[2])} \u00d7 pit`, f2(w[2] * TOP.f[2])]]) + `<p class="st-line">${f2(w[0])} + ${f2(w[1])} \u00d7 ${f2(g)} + ${par(w[2])} \u00d7 ${TOP.f[2]} = ${val}</p>`;
    },
    means: () => `Three numbers, called weights, stand in for ${CAV_Q} Q-values. Scoring moves with a sum like this is called function approximation.`,
    next: 'Press <b>Next</b>, then <b>Walk from there</b>. Does the sum still choose a good move on a tile the explorer never stood on?',
    sync() { cave({ at: n >= 3 ? X : START, tint: n >= 2 ? GLOW : [], lit: n >= 3 ? [X, lands(X, TOP.a)] : [] }); chips(`${CLUE_WALKS} walks`, n >= 3 ? '3 weights' : ''); },
  }, {
    title: 'Start on a tile the explorer never stood on',
    flat: true,
    task: () => `In its ${CLUE_WALKS} walks the explorer never stood on ${tile(X)}. Press Walk from there to put it there and follow the biggest sum on every tile.`,
    controls: () => btn('Walk from there', 'w', { off: n >= 4 }),
    act: async () => {
      cave({ at: X, arrows: arrows(), tint: GLOW });
      await view.wait(300);
      await view.walk(greedyWalk(s => D.act[s], X), { beat: 150 });
      n = 4; STEPS[3].sync();
    },
    done: () => n >= 4,
    tale: () => 'The explorer reached the chest from a tile it had never stood on, because that tile has a glow like any other. The same weights give an arrow to every tile in the cavern.',
    extra: () => sheetTable(['', 'Tiles'], [[`Stood on in ${CLUE_WALKS} walks`, `${D.seen} of ${CFLOOR.length}`], ['Arrows that lead to the chest', `${D.ok.length} of ${CFLOOR.length}`], ['Arrows that do not', D.lost.length]]),
    means: () => `What the explorer learned on some tiles applies to every tile, because every tile has a glow. On ${D.lost.length} tiles the two clues are not enough, and lesson 19 goes there.`,
    sync() { cave({ at: n >= 4 ? CHEST : START, arrows: n >= 4 ? arrows() : [], tint: n >= 2 ? GLOW : [], lit: n >= 4 ? D.lost : [], outcome: n >= 4 ? 'big' : null, e: n >= 4 ? 0.4 : 0 }); chips(n >= 4 ? '3 weights' : `${CLUE_WALKS} walks`, n >= 4 ? `${D.ok.length} of ${CFLOOR.length} tiles` : ''); },
  }];

  return {
    place: 5,
    map: CAVERN,
    STEPS,
    reset,
    OPEN: {
      story: 'The cavern',
      title: 'Too many tiles for a table',
      body: () => `Beyond the hall without the rulebook the temple opens into the cavern, a room of ${CFLOOR.length} tiles. The explorer brings the table of lessons 15 to 17, and a table learns a move only when the explorer tries it. It had to try each move in the hall many times. The lantern oil will run out long before it has tried every move on every tile here.`,
      rules: [['grid', 'The cavern has 134 tiles, too many to try every move on.'], ['flame', 'The chest glows, and the glow fades with every step away from it.'], ['move', 'The floor is dry, so a move goes where it is sent.']],
      sync: () => { cave({}); chips('', ''); },
    },
  };
}, 'cavern', CAVERN_ALT);
