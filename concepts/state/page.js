// Lesson 5 on the temple stage: four scenes in the tiled chamber. The rules and the lines they print live in ./sim.js.
import { mount, arrowSvg } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { ICON } from '../../assets/stage/icons.js';
import { NAMES, tile, f1 } from '../../games/maze/lesson-room.js';
import { CHAMBER, ALT, START, LOST, TOUR, PLAIN, CHEST_WORD, step, where, bestNames, tourLine, rightLine, sameMoveTale, walkTale } from './sim.js';

const UP = 0, DOWN = 1, LEFT = 2, RIGHT = 3;
const MOVE_ORDER = [UP, RIGHT, LEFT, DOWN];
const noteLine = text => (text ? `<p class="st-note">${text}</p>` : '');

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn, addLine, resync }) => {
  const st = view.state, wait = ms => view.wait(ms);
  const moveBtns = (off = () => false) => MOVE_ORDER.map(m => btn(arrowSvg(m) + NAMES[m], 'm' + m, { off: off(m) })).join('');
  let one, mine, dark;
  const reset = () => {
    one = { steps: [] }; mine = { steps: [], arrows: [], reward: 0, ended: false, note: '' }; dark = { res: null };
    for (const s of STEPS) s.seen = false;
  };
  const gold = n => `${ICON.coin}Gold ${f1(n)}`;

  const STEPS = [{
    title: 'The same move, three times',
    task: `Press ${NAMES[RIGHT]} three times, and watch what the same move does on each tile.`,
    controls: () => moveBtns(m => m !== RIGHT || one.steps.length >= 3),
    act: async v => { const res = step(st.at, +v.slice(1)); one.steps.push(res); await view.walk([res]); },
    live: () => `<p class="st-line">${one.steps.map(rightLine).join('<br>')}</p>`,
    done: () => one.steps.length >= 3,
    tale: () => sameMoveTale(one.steps),
    means: 'Where the explorer stands decides what a move does. What the explorer needs to know to choose a move is called its state. In this chamber, the state is the tile it stands on, and the chip at the top shows it.',
    next: 'Press <b>Next</b> and walk the explorer to a chest with the four move buttons. Can you reach one without falling into the pit?',
    sync() {
      const n = one.steps.length;
      view.set({ at: n ? one.steps.at(-1).s2 : START, face: RIGHT, outcome: n >= 3 ? 'pit' : null, e: n >= 3 ? .4 : 0 });
      chips(`State: ${tile(st.at)}`, gold(one.steps.reduce((t, c) => t + c.r, 0)));
    },
  }, {
    title: 'Walk the explorer to a chest',
    task: 'Walk the explorer to a chest with the four move buttons. Each tile it leaves keeps an arrow for the move it made there.',
    controls: () => moveBtns(() => mine.ended),
    live: () => noteLine(mine.note),
    act: async v => {
      const m = +v.slice(1), res = step(st.at, m);
      mine.note = '';
      mine.steps.push(res); mine.reward += res.r; mine.arrows[res.s] = m; st.arrows = mine.arrows.slice();
      await view.walk([res]);
      chips(`State: ${tile(st.at)}`, gold(mine.reward));
      if (res.outcome === 'pit') {
        mine.note = `The explorer fell into the pit on ${tile(res.s2)} and lost ${f1(-res.r)} gold. It starts again on ${tile(START)}.`;
        await wait(900);
        mine.steps = []; mine.arrows = []; mine.reward = 0;
        resync();
      } else if (res.outcome) mine.ended = true;
    },
    done: () => mine.ended,
    tale: () => walkTale(mine.steps, mine.reward),
    means: 'Each arrow shows the move the explorer made on that tile. Together, the arrows say what to do on every tile of your walk.',
    next: 'Press <b>Next</b>, then press any move with the lantern out. Can you choose well when you cannot see the tile?',
    sync() {
      const last = mine.steps.at(-1);
      view.set({ at: last ? last.s2 : START, arrows: mine.arrows.slice(), outcome: mine.ended ? last.outcome : null, e: mine.ended ? .4 : 0, face: last ? last.a : null });
      chips(`State: ${tile(st.at)}`, gold(mine.reward));
    },
  }, {
    title: 'The lantern goes out',
    task: 'The lantern is out, so you cannot see which tile the explorer is on. Press any move and see where it leads.',
    controls: () => moveBtns(() => dark.res),
    act: async v => {
      const res = step(LOST, +v.slice(1));
      dark.res = res;
      await view.walk([res]);
      await wait(500);
      Object.assign(st, { dark: false, nums: true, badges: true });
      chips(`State: ${tile(res.s2)}`, gold(res.r));
    },
    done: () => dark.res,
    tale: () => `You pressed ${NAMES[dark.res.a]}. The explorer had been standing on ${tile(LOST)} all along.`,
    extra: () => {
      const r = dark.res, same = step(START, r.a);
      return sheetTable(['The same press', 'Where it leads', 'Gold'], [[`From ${tile(LOST)}`, where(r), f1(r.r)], [`From ${tile(START)}`, where(same), f1(same.r)]])
        + `<p>The best move on ${tile(LOST)} is ${bestNames(LOST)}. The best move on ${tile(START)} is ${bestNames(START)}.</p>`;
    },
    means: 'Without its state, the tile it stands on, the explorer cannot tell which move is good. The same press that is safe on one tile can lead into the pit on another.',
    next: 'Press <b>Next</b> to see the best move on three tiles. Is it the same move on every tile?',
    sync() {
      if (!dark.res) { view.set({ at: LOST, dark: true, nums: false, badges: false }); chips('State: unknown', `${ICON.coin}Gold 0`); return; }
      view.set({ at: dark.res.s2, face: dark.res.a, outcome: dark.res.outcome, e: dark.res.outcome ? .4 : 0 });
      chips(`State: ${tile(dark.res.s2)}`, gold(dark.res.r));
    },
  }, {
    title: 'One tile, one best move',
    during: 'Three tiles light up in turn, each with the best move there.',
    async play() {
      const arrows = [];
      for (const t of TOUR) {
        arrows[t] = PLAIN.pol[t];
        view.set({ at: START, lit: [t], arrows: arrows.slice() });
        addLine(tourLine(t));
        await wait(1600);
      }
      resync();
    },
    tale: 'Here is the best move on three tiles, and why.',
    extra: () => TOUR.map(tourLine).join(''),
    means: `The best move belongs to the tile, not to the walk. The chamber also holds ${CHEST_WORD} chests, and the next lesson asks which of them is worth walking to.`,
    sync() {
      view.set({ at: START, arrows: TOUR.reduce((a, t) => { a[t] = PLAIN.pol[t]; return a; }, []) });
      chips(`${CHAMBER.nStates} states`, `${NAMES.length} moves`);
    },
  }];
  reset();

  return {
    place: 2,
    map: CHAMBER,
    STEPS,
    reset,
    auto: { 2: async () => { await STEPS[1].act('m' + PLAIN.pol[st.at]); } },
    OPEN: {
      story: 'Behind the chest room',
      title: 'A door behind the chests',
      body: 'The explorer steps through the door behind the chests into the tiled chamber. From lesson 4 it carries one habit: it tries things to learn what pays. Every tile in this chamber has a number, and each move takes the explorer to the next tile in that direction.',
      rules: [['move', 'Each press of Up, Right, Left or Down moves the explorer one tile that way.'], ['coin', 'The big chest pays 10 gold, and the small chest pays 3 gold.'], ['alert', 'The pit takes away 10 gold, and every step uses 0.1 gold of lantern oil.']],
      sync: () => view.set({ at: START }),
    },
  };
}, 'chamber', ALT);
