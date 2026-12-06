// Lesson 22 on the temple stage: four scenes in the tiled chamber, where ten walks are used again, first with no band, then inside a band, and the recorded explorers count the cost. The rules and the lines they print live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { zeros } from '../../games/maze/sampling.js';
import { ALT, CHAMBER, START } from '../state/sim.js';
import { GOLD, makeOdds, oddsOf } from '../policy-gradient/sim.js';
import { labels } from '../actor-critic/sim.js';
import * as P from './sim.js';
import runs from './runs.js';

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn }) => {
  let free, held, shown, seen;
  const reset = () => { free = P.makeLearner(); held = P.makeLearner(); shown = false; seen = false; };
  reset();
  const blank = { theta: makeOdds(), V: zeros(CHAMBER.nStates) };
  const room = L => view.set({ at: START, nums: false, gains: GOLD, odds: oddsOf(L.theta), labels: labels(L.V) });
  const count = L => chips(`Use ${L.uses} of ${P.USES}`, `Up ${P.up(L)}`);
  const logTable = (L, n = L.uses) => sheetTable(P.LOG_HEAD, P.logRows(L, n), n);

  const STEPS = [{
    title: 'Ten walks, used once',
    task: 'Press the button. The explorer walks 10 times with equal arrows and learns from the walks once. Watch the arrows on the start tile, at the lower left.',
    controls: () => btn('Walk 10 times and learn once', 'go', { off: shown }),
    act: () => { P.use(free, 0); P.use(held, P.BAND); shown = true; STEPS[0].sync(); },
    live: () => `<p class="st-line">${P.oneLive}</p>`,
    done: () => shown,
    tale: () => P.oneTale(free),
    extra: () => logTable(free, 1),
    means: 'Ten walks bought one change to the arrows. The walks still hold what they held a moment ago.',
    sync() { room(shown ? free : blank); shown ? count(free) : chips('', ''); },
  }, {
    title: 'Use the same walks again',
    task: 'Press the button three times. Each press learns once more from the same ten walks. Nothing new is walked.',
    controls: () => btn(`Learn again (${free.uses} of ${P.USES} uses)`, 'again', { off: free.uses >= P.USES }),
    act: () => { P.use(free, 0); STEPS[1].sync(); },
    live: () => `<p class="st-line">${P.countLine(free)}</p>`,
    done: () => free.uses >= P.USES,
    tale: () => P.againTale(free),
    extra: () => logTable(free),
    means: 'The same ten walks kept pushing the same way, long after the arrows stopped looking like the arrows that made them. This can pay off, and it can also go wrong.',
    sync() { room(free); count(free); },
  }, {
    title: 'The same walks, with a band',
    task: 'Start again from the first use, with the same ten walks. This time the band is on. Press the button three times.',
    controls: () => btn(`Learn again (${held.uses} of ${P.USES} uses)`, 'again', { off: held.uses >= P.USES }),
    act: () => { P.use(held, P.BAND); STEPS[2].sync(); },
    live: () => `<p class="st-line">${P.heldLive(held)}</p>`,
    done: () => held.uses >= P.USES,
    tale: () => P.heldTale(held, free),
    extra: () => logTable(held),
    means: 'The band lets the explorer use its walks again without believing them more than ten walks deserve.',
    sync() { room(held); count(held); },
  }, {
    title: '200 explorers, four step sizes',
    task: `Does the band pay? Nobody knows the right step size in advance, so here are four. For each one, ${P.EXPLORERS} explorers walked ${P.ROUNDS * P.WALKS} times, using every ten walks ${P.USES} times, once without the band and once with it. Press the button to see the recorded result.`,
    controls: () => btn('Show the result', 'show', { off: seen }),
    act: () => { seen = true; STEPS[3].sync(); },
    live: () => '<p class="st-line">An explorer is stuck when its walks end with almost no gold.</p>',
    done: () => seen,
    tale: () => P.runsTale(runs),
    extra: () => `${P.barsHtml(runs)}${sheetTable(['Step size', 'No band', 'With the band'], P.runsRows(runs))}`,
    means: 'The band is not the fastest way to learn. What it buys is that a wrong step hurts far less: at the two biggest steps it left fewer explorers stuck.',
    sync() { room(held); chips('', seen ? `${P.EXPLORERS} explorers` : ''); },
  }];

  return {
    place: 2,
    STEPS,
    reset,
    OPEN: {
      story: 'Ten walks, used again',
      title: 'A walk is thrown away too soon',
      body: 'Until now the explorer learned from a walk once and then forgot it. Real walks can be costly, so here the explorer walks 10 times and learns from those same 10 walks several times. For every step it asks: did the rest of the walk bring more gold than the number on this tile expected? Lesson 21 looked only one step ahead. This uses the whole rest of the walk.',
      rules: [['coin', 'The explorer walks 10 times, then learns from those same 10 walks more than once.'], ['arrow', 'The walks were made with the old arrows. Each time they are used again, the arrows have moved further from the arrows that made them.'], ['alert', 'A band limits the walks: they may not keep pushing an arrow that is already a fifth bigger or a fifth smaller than it was when they were made.']],
      sync: () => { room(blank); chips('', ''); },
    },
  };
}, 'chamber', ALT);
