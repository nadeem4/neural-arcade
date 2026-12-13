// Lesson 6 on the temple stage: five scenes in the tiled chamber. The walks and every printed line live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable, seg } from '../../assets/stage/stage.js';
import { ICON } from '../../assets/stage/icons.js';
import { f1 } from '../../games/maze/lesson-room.js';
import { CHAMBER, ALT, START } from '../state/sim.js';
import { WALKS, CHEST_TILE, RATES, LOW, total, other, sumHtml, firstTale, secondTale, returnsRows, discRows, darkRows, darkTale, darkMeans, lowTale, rateRows, flipTale, flipMeans } from './sim.js';

const gold = n => `${ICON.coin}Gold ${f1(n)}`;

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn, paint }) => {
  let first, second, sent, lowSet, tried, rate;
  const reset = () => { first = second = null; sent = false; lowSet = false; tried = []; rate = 1; };
  const openSync = () => { view.set({ at: START }); chips('', ''); };
  const endView = id => { view.set({ at: CHEST_TILE[id], outcome: id, e: .4 }); chips(`Step ${WALKS[id].length}`, gold(total(id))); };
  const pick = done => ['small', 'big'].map(id => btn(`Walk to the ${id} chest`, id, { off: done.includes(id) })).join('');
  const sumLine = () => '<p class="st-line" data-sum></p>';
  async function goTo(id) {
    view.set({ at: START });
    const landed = [];
    for (const c of WALKS[id]) {
      await view.walk([c]);
      landed.push(c.r);
      chips(`Step ${landed.length}`, gold(landed.reduce((t, r) => t + r, 0)));
      const el = document.querySelector('[data-sum]');
      if (el) el.innerHTML = sumHtml(landed);
    }
  }
  const chestOf = t => (t === CHEST_TILE.small ? 'small' : t === CHEST_TILE.big ? 'big' : null);
  const cells = ({ rows, win }, head) => sheetTable(head, rows, win);
  const RATE_HEAD = ['', 'Small chest', 'Big chest', 'Winner'];

  const STEPS = [{
    title: 'Choose a chest',
    task: 'Tap one of the two chests in the room, or press a button. The explorer walks there.',
    controls: () => pick(first ? ['small', 'big'] : []),
    act: async v => { await goTo(v); first = v; },
    tap: async t => { const id = chestOf(t); if (id && !first) { await goTo(id); first = id; } },
    live: sumLine,
    done: () => first,
    tale: () => firstTale(first),
    means: () => `That total, ${f1(total(first))} gold, is the return of the walk: every reward of the walk, added up.`,
    next: 'Press <b>Next</b> and walk the explorer to the other chest. Is the chest you did not choose worth more gold?',
    sync: () => (first ? endView(first) : openSync()),
  }, {
    title: 'Walk to the other chest',
    task: () => `Now tap the ${other(first)} chest, the one you did not choose.`,
    controls: () => pick(second ? ['small', 'big'] : [first]),
    act: async v => { if (v !== first) { await goTo(v); second = v; } },
    tap: async t => { const id = chestOf(t); if (id && id !== first && !second) { await goTo(id); second = id; } },
    live: sumLine,
    done: () => second,
    tale: () => secondTale(first),
    extra: () => cells(returnsRows(1), ['', 'Steps', 'Return']),
    means: 'So far every reward counts the same, however late it arrives.',
    next: 'Press <b>Next</b>, then send 1,000 explorers to each chest. What is the far chest worth when the lantern can go out on the way?',
    sync: () => { const id = second || first; if (id) endView(id); else openSync(); },
  }, {
    title: 'The lantern can go out',
    task: 'A draught blows through the chamber. After every step there is 1 chance in 10 that the lantern goes out. In the dark the walk ends, and the explorer keeps only the gold it has so far. Send 1,000 explorers to each chest.',
    controls: () => btn('Send 1,000 explorers to each chest', 'send', { off: sent }),
    act: async () => { sent = true; chips('1,000 explorers', ''); },
    done: () => sent,
    tale: darkTale,
    extra: () => cells(darkRows(), ['', 'Small chest', 'Big chest']),
    means: darkMeans,
    next: `Press <b>Next</b>, then press <b>${LOW}</b> under Discount. Does the big chest still win when the lantern goes out half the time?`,
    sync: () => { view.set({ at: START }); chips(sent ? '1,000 explorers' : '', ''); },
  }, {
    title: 'Gold later counts less',
    task: `Set the discount to ${LOW}. A discount of ${LOW} means each step later counts ${LOW} times as much as the step before. That is a lantern that goes out half the time.`,
    controls: () => seg('Discount', btn('1', 'rate1', { on: !lowSet, off: true }) + btn(String(LOW), 'low', { on: lowSet, off: lowSet })),
    act: async () => { lowSet = true; chips(`Discount ${LOW}`, ''); },
    done: () => lowSet,
    tale: lowTale,
    extra: () => cells(discRows(LOW), ['', 'Discount', 'Small chest', 'Big chest']),
    means: 'Each number in the table is the gold of that step multiplied by the discount for that step, and the Return row adds them up.',
    next: `Press <b>Next</b>, then try each Discount button: ${RATES.slice(0, -1).join(', ')} and ${LOW}. Is the big chest the better one at every discount?`,
    sync: () => { endView(second || 'big'); chips(lowSet ? `Discount ${LOW}` : 'Discount 1', ''); },
  }, {
    title: 'Find where the better chest changes',
    task: `Press every Discount button: ${RATES.slice(0, -1).join(', ')} and ${LOW}.`,
    controls: () => seg('Discount', RATES.map(g => btn(String(g), 'g' + g, { on: rate === g })).join('')),
    act: async v => { rate = +v.slice(1); if (!tried.includes(rate)) tried.push(rate); chips(`Discount ${rate}`, ''); },
    live: () => sheetTable(RATE_HEAD, rateRows(tried)),
    done: () => tried.length === RATES.length,
    tale: flipTale,
    extra: () => sheetTable(RATE_HEAD, rateRows(tried)),
    means: flipMeans,
    sync: () => { endView(second || 'big'); chips(`Discount ${rate}`, ''); },
  }];
  reset();

  return {
    place: 2,
    map: CHAMBER,
    STEPS,
    reset,
    auto: { 5: async () => { for (const g of RATES) { await STEPS[4].act('g' + g); paint(); await view.wait(520); } } },
    OPEN: {
      story: 'The lantern burns oil',
      title: 'Two chests in one room',
      body: `The explorer is still in the tiled chamber. From lesson 5 it carries one idea: the best move belongs to the tile it stands on. Now it sees both chests. The small one is ${WALKS.small.length} steps away and the big one is ${WALKS.big.length}.`,
      rules: [['coin', 'The small chest is near and pays 3 gold. The big chest is far and pays 10 gold.'], ['flame', 'Every step burns 0.1 gold of lantern oil.'], ['alert', 'A walk ends at a chest, or in the pit, which takes 10 gold.']],
      sync: openSync,
    },
  };
}, 'chamber', ALT);
