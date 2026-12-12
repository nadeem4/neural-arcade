// Lesson 8 on the temple stage: five scenes of numbers spreading back from the chests across the tiled chamber. The sweeps, sums and tales live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { f2, tile } from '../../games/maze/lesson-room.js';
import { CHAMBER, ALT, START, BIG } from '../state/sim.js';
import { SP, LAST, CAPS, V, GREEDY, labelsAt, changed, sumsAt, walkSum, checkWalk, checkRows, FLOORS, tales } from './sim.js';

const CHECK_HEAD = ['Tile', 'Number on the tile', 'Gold the walk collected'];
const startNum = k => (SP[k][START] === null ? 'no number yet' : f2(SP[k][START]));

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn, paint }) => {
  let idx, checks;
  const reset = () => { idx = 0; checks = []; for (const s of STEPS) s.seen = false; };
  const showNums = (k, lit = true) => view.set({ at: START, labels: labelsAt(k), lit: k && lit ? changed(k) : [] });
  const checkTable = () => sheetTable(CHECK_HEAD, checkRows(checks));

  const spreadStep = k => ({
    controls: () => btn('Spread', 'spread', { off: idx >= CAPS[k] }),
    act: async () => { idx += 1; STEPS[k].sync(); await view.wait(300); },
    live: () => (idx ? `<p class="st-line">You have pressed Spread ${idx} ${idx === 1 ? 'time' : 'times'} so far.</p>` : ''),
    done: () => idx >= CAPS[k],
    sync() { const n = Math.min(idx, CAPS[k]); showNums(n); chips(`Spread ${n}`, `${tile(START)}: ${startNum(n)}`); },
  });

  const STEPS = [{
    ...spreadStep(0),
    title: 'The tiles beside the chests',
    task: 'Press Spread. Every tile one move from a chest gets a number.',
    tale: tales.first,
    extra: () => sumsAt(1),
    means: 'The number on a tile is the best return the explorer can expect from there, so far.',
    next: 'Press <b>Next</b>, then <b>Spread</b> again. Can a tile two moves from a chest get a number too?',
  }, {
    ...spreadStep(1),
    title: 'One tile further',
    task: 'Press Spread again. Each new tile needs only the number on the tile beside it.',
    tale: tales.second,
    extra: () => sumsAt(2),
    means: 'A tile never looks past its neighbour. The neighbour has already done that work.',
    next: 'Press <b>Next</b>, then press <b>Spread</b> until no number changes. How many presses does it take?',
  }, {
    ...spreadStep(2),
    title: 'Keep spreading the numbers',
    task: 'Press Spread until no number changes.',
    tale: tales.third,
    means: 'These settled numbers are called the values of the tiles.',
    next: 'Press <b>Next</b> to watch the explorer walk toward the biggest numbers. Does it step on the small chest on the way?',
  }, {
    title: 'Walk past the small chest',
    during: 'The explorer walks from the start tile, each time taking the move toward the biggest number.',
    async play() {
      view.set({ at: START, labels: labelsAt(LAST) });
      chips('', '');
      for (const [i, c] of GREEDY.steps.entries()) { await view.walk([c]); chips(`Step ${i + 1}`, ''); }
      this.sync();
    },
    tale: tales.walk,
    extra: () => `<p>The gold it collected, with each step discounted: ${walkSum(GREEDY)} = ${f2(GREEDY.ret)}. The number on ${tile(START)} was ${f2(V[START])}.</p>`,
    means: 'The number on a tile is what the walk from that tile really earns.',
    next: 'Press <b>Next</b> and tap three floor tiles. Does the number on each tile match the gold the walk from it collects?',
    sync() { view.set({ at: BIG, outcome: 'big', e: .4, labels: labelsAt(LAST) }); chips(`Return ${f2(GREEDY.ret)}`, `${tile(START)}: ${f2(V[START])}`); },
  }, {
    title: 'Check three tiles',
    task: 'Tap three different floor tiles. The explorer walks from each one, and you can compare the gold it collects with the number on the tile.',
    controls: () => '',
    tap: async t => {
      if (CHAMBER.cells[t] !== '.' || checks.some(c => c.from === t)) return;
      const r = checkWalk(t);
      view.set({ at: t, labels: labelsAt(LAST) });
      await view.walk(r.steps);
      checks.push({ from: t, r });
      chips(`${checks.length} of 3 checked`, '');
    },
    live: () => (checks.length ? checkTable() : ''),
    done: () => checks.length >= 3,
    tale: () => tales.checks(checks),
    extra: checkTable,
    means: "A tile's number tells the explorer where to go without walking. At the far side of the chamber a door leads down to a hall where the floor is wet.",
    sync() { view.set({ at: checks.length ? BIG : START, outcome: checks.length ? 'big' : null, e: checks.length ? .4 : 0, labels: labelsAt(LAST), lit: checks.map(c => c.from) }); chips(`${checks.length} of 3 checked`, ''); },
  }];
  reset();

  return {
    place: 2,
    map: CHAMBER,
    STEPS,
    reset,
    auto: { 5: async () => { for (const t of FLOORS.slice(0, 3)) { await STEPS[4].tap(t); paint(); await view.wait(300); } } },
    OPEN: {
      story: 'A blank floor',
      title: 'Numbers on the tiles',
      body: 'The explorer is still in the tiled chamber. In lesson 7 it carved an arrow on every tile, but an arrow does not say how good a tile is. It wants to know how good each tile is without walking to every chest to find out. It starts from the chests and works backward, writing a number on each tile.',
      rules: [['coin', 'The big chest pays 10 gold and the small chest pays 3 gold. The pit takes 10 gold, and each step costs 0.1 gold.'], ['percent', 'Gold counts for 0.9 of its worth for each step it arrives later.'], ['arrow', 'From every tile the explorer takes the best move it can.']],
      sync: () => { view.set({ at: START }); chips('', ''); },
    },
  };
}, 'chamber', ALT);
