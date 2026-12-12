// Lesson 20 on the temple stage: five scenes, the last four in the arrow chamber, where the explorer keeps odds for each move and gold bends them. The rules and the lines they print live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { REWARD } from '../../games/maze/sim.js';
import { f1, f2 } from '../../games/maze/lesson-room.js';
import { START } from '../state/sim.js';
import * as G from './sim.js';

const trio = document.querySelector('[data-pg="trio"]');
if (trio) trio.innerHTML = G.trioHtml();

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, tape, btn, paint }) => {
  let leans, lean, hill, one, pair;
  const reset = () => {
    leans = 3; lean = 0; hill = G.makeHill();
    one = Object.assign(G.makeExplorer(G.SEEDS.one), { last: null, turned: true, first: null });
    pair = G.SEEDS.pair.map(G.makeExplorer);
  };
  reset();
  const room = (patch = {}) => { view.set({ at: START, nums: false, gains: G.GOLD, ...patch }); tape(patch.odds ? G.tapeHtml(one.walks) : ''); };

  const STEPS = [{
    title: 'Try to fill the table',
    task: `Q-learning needs one row for every move. Drag the lean, then press Allow finer leans until the table has ${G.LEANS} rows.`,
    controls: () => btn('Allow finer leans', 'finer', { off: leans >= 65 }),
    act: () => { leans = leans * 2 - 1; lean = G.leanValue(leans, G.leanAt(leans, lean)); STEPS[0].sync(); },
    input: el => {
      lean = +el.value;
      const r = el.closest('.st-res');
      r.querySelector('[data-pg="label"]').textContent = `Lean: ${f2(lean)}`;
      r.querySelector('[data-pg="bridge"] g').setAttribute('transform', `rotate(${lean * 28} 200 86)`);
      r.querySelector('[data-pg="rows"]').innerHTML = G.leanRows(leans, lean);
    },
    live: () => `<p class="st-line">The table has ${leans} rows, one for each lean the explorer may make.</p>${G.leanHtml(leans, lean)}`,
    done: () => leans >= G.LEANS,
    tale: () => `The table has ${leans} rows now, and every row needs many tries before its number can be trusted. The bridge allows any lean between them, so the rows never end.`,
    means: 'A table cannot hold every lean. The explorer needs a way to choose that does not score every move.',
    next: 'Press <b>Next</b> and press <b>Walk</b> five times. Can an explorer improve by keeping only a habit, with no table?',
    sync() { room({}); chips('', `Table: ${leans} rows`); },
  }, {
    title: 'Let one habit follow the gold',
    task: `Start small: one tile and two moves. Left leads to a chest with ${REWARD.small} gold, and right leads to a chest with ${REWARD.big}. The explorer keeps only a habit, how often it goes right. The line shows the average gold for every habit, and the dot is the habit now. Press Walk five times.`,
    controls: () => btn('Walk', 'one') + btn('Walk 20 times', 'many', { off: hill.trail.length >= 60 }),
    act: async v => {
      if (v === 'one') { G.hillStep(hill); return STEPS[1].sync(); }
      for (let i = 0; i < 20; i++) { G.hillStep(hill); STEPS[1].sync(); paint(); await view.wait(150); }
    },
    live: () => `<p class="st-line">${G.hillLine(hill)}</p>${G.hillSvg(hill)}`,
    done: () => hill.trail.length >= 5,
    tale: () => G.hillTale(hill),
    extra: () => `${G.hillSvg(hill)}<p>Nobody told the explorer which move was right, so there was no error to shrink. There was only gold, and the habit climbed toward it.</p>`,
    means: 'The explorer cannot see the line. Each walk is one rough hint about which way is up, and the hints added together are the policy gradient.',
    next: 'Press <b>Next</b>, then press <b>Walk</b> and <b>Turn the odds</b>, three times. Does the same idea work in a whole room?',
    sync() { room({}); chips(`Goes right: ${G.pct(G.chance(hill))}`, `${f1(G.avgGold(G.chance(hill)))} gold a walk`); },
  }, {
    title: 'Walk the arrow chamber',
    task: 'Now a whole room, with a big chest far away, a small chest nearby and a pit. Every tile has four arrows, and a thicker arrow is a move the explorer makes more often. Press Walk, then Turn the odds. Do it three times.',
    controls: () => btn('Walk', 'walk', { off: !one.turned || one.walks.length >= 3 }) + btn('Turn the odds', 'turn', { off: one.turned }),
    act: async v => {
      if (v === 'turn') {
        G.turn(one.theta, one.last); one.turned = true;
        if (one.walks.length === 3) one.first = G.oddsAt(one.theta, START);
        return STEPS[2].sync();
      }
      const w = G.walk(one.theta, one.rand);
      const odds = G.oddsOf(one.theta);
      for (const [i, c] of w.steps.entries()) { room({ at: c.s, odds, hot: w.steps.slice(0, i + 1) }); await view.walk([c]); }
      one.last = w; one.turned = false; one.walks.push(w);
      STEPS[2].sync();
    },
    live: () => `<p class="st-line">${G.walkLine(one.last, one.turned)}</p>`,
    done: () => one.walks.length >= 3 && one.turned,
    tale: () => G.threeTale(one.walks.slice(0, 3)),
    extra() { const [rows, win] = G.startTable(one.first); return sheetTable(['Move on the start tile', 'At first', 'Now'], rows, win); },
    means: 'The explorer holds no numbers for its moves. It holds only odds, and gold bends them.',
    next: 'Press <b>Next</b>, then <b>Walk 20 times</b>. Which chest will the explorer end up walking to?',
    sync() {
      const w = !one.turned && one.last;
      room({ odds: G.oddsOf(one.theta), ...(w ? { at: w.end, hot: w.steps, outcome: w.outcome, e: .4, face: w.steps.at(-1).a } : {}) });
      chips(one.walks.length ? `Walk ${one.walks.length}` : '', w ? `Worth ${f1(G.worth(w))}` : '');
    },
  }, {
    title: 'Walk 20 times',
    task: 'Press Walk 20 times. The explorer repeats the same two steps twenty times: walk, then turn the odds by what the walk was worth.',
    controls: () => btn('Walk 20 times', 'many', { off: one.walks.length >= 23 }),
    act: async () => {
      for (let i = 0; i < 20; i++) { one.last = G.learn(one); STEPS[3].sync(); await view.wait(110); }
    },
    live: () => '<p class="st-line">The thick arrows are the moves the explorer makes most.</p>',
    done: () => one.walks.length >= 23,
    tale: () => G.manyTale(one.walks.slice(3)),
    extra() { const [rows, win] = G.manyTable(one.walks.slice(3)); return sheetTable(['Walk to', 'Worth of the walk', 'Walks of the 20'], rows, win); },
    means: 'Plain policy gradient rewards whatever paid at all. The first chest the explorer finds can become its habit.',
    next: 'Press <b>Next</b>, then <b>Give each 20 walks</b>. Will two explorers that follow the same rule end up in the same place?',
    sync() { room({ odds: G.oddsOf(one.theta) }); chips(`Walk ${one.walks.length}`, ''); },
  }, {
    title: 'Two explorers, one rule',
    task: 'Two explorers start in the same room with equal arrows and follow the same rule. Press Give each 20 walks and compare them.',
    controls: () => btn('Give each 20 walks', 'both', { off: pair[0].walks.length >= 20 }),
    act: async () => {
      for (let i = 0; i < 20; i++) { pair.forEach(G.learn); paint(); await view.wait(140); }
    },
    live: () => `<p class="st-line">Both explorers start with equal arrows.</p>${G.pairHtml(pair)}`,
    done: () => pair[0].walks.length >= 20,
    tale: () => G.pairTale(pair),
    extra: () => G.pairHtml(pair),
    means: 'Policy gradient works without a table, but luck decides too much. The next lesson scores every step against what the explorer expected, so one lucky walk counts for less.',
    sync() { room({}); chips('', ''); },
  }];

  return {
    place: 6,
    STEPS,
    reset,
    OPEN: {
      story: 'A bridge with no rows',
      title: 'The table runs out',
      body: 'The explorer comes out of the cavern into the arrow chamber, where no numbers are written on the tiles. In lesson 19 its network still gave every move a number, and it took the biggest. Ahead is a narrow bridge, where a move is a lean and a lean can be any amount. The explorer needs a new way to choose.',
      rules: [['alert', 'On the bridge a move is a lean, and a lean can be any amount.'], ['arrow', 'In this lesson the explorer keeps no numbers for its moves. It keeps odds: how often it makes each move.'], ['coin', `A big chest pays ${REWARD.big} gold and a small chest pays ${REWARD.small} gold. Gold is worth a tenth less for every step it takes to reach.`]],
      sync: () => { room({}); chips('', ''); },
    },
  };
}, 'chamber', G.ARROW_ALT);
