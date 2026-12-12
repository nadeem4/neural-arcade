// Lesson 22 on the temple stage: four scenes in the arrow chamber, where ten walks are used again, first with no band, then inside a band, and the recorded explorers count the cost. The rules and the lines they print live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { zeros } from '../../games/maze/sampling.js';
import { CHAMBER, START } from '../state/sim.js';
import { ARROW_ALT, GOLD, makeOdds, oddsOf } from '../policy-gradient/sim.js';
import { labels } from '../actor-critic/sim.js';
import * as P from './sim.js';
import runs from './runs.js';

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn }) => {
  let free, held, seen;
  const reset = () => { free = P.makeLearner(); held = structuredClone(free); seen = false; };
  reset();
  const blank = { theta: makeOdds(), V: zeros(CHAMBER.nStates) };
  const room = L => view.set({ at: START, nums: false, gains: GOLD, odds: oddsOf(L.theta), labels: labels(L.V) });
  const count = L => chips(`Use ${L.uses} of ${P.USES}`, `Up ${P.up(L)}`);
  const logTable = (L, n = L.uses) => sheetTable(P.LOG_HEAD, P.logRows(L, n), n);

  // who() is a getter because reset replaces the learners.
  const reuse = (i, who, band, text) => ({
    ...text,
    live: () => `<p class="st-line">${text.live()}</p>`,
    controls: () => btn(`Learn again (${who().uses} of ${P.USES} uses)`, 'again', { off: who().uses >= P.USES }),
    act: () => { P.use(who(), band); STEPS[i].sync(); },
    done: () => who().uses >= P.USES,
    extra: () => logTable(who()),
    sync() { room(who()); count(who()); },
  });

  const STEPS = [{
    title: 'Ten walks, used once',
    task: 'Press Walk 10 times and learn once. The explorer walks 10 times with equal arrows and learns from the walks once. Watch the arrows on the start tile, at the lower left.',
    controls: () => btn('Walk 10 times and learn once', 'go', { off: free.uses > 0 }),
    act: () => { P.use(free, 0); P.use(held, P.BAND); STEPS[0].sync(); },
    live: () => `<p class="st-line">${P.oneLive}</p>`,
    done: () => free.uses > 0,
    tale: () => P.oneTale(free),
    extra: () => logTable(free, 1),
    means: 'Ten walks bought one change to the arrows. The walks still hold what they held a moment ago.',
    next: 'Press <b>Next</b> and press <b>Learn again</b> three times. What happens to the arrows when the same ten walks are used again?',
    sync() { room(free.uses ? free : blank); free.uses ? count(free) : chips('', ''); },
  }, reuse(1, () => free, 0, {
    title: 'Use the same walks again',
    task: 'Press Learn again three times. Each press learns once more from the same ten walks. Nothing new is walked.',
    live: () => P.countLine(free),
    tale: () => P.againTale(free),
    means: 'The same ten walks kept pushing the same way, long after the arrows stopped looking like the arrows that made them. This can pay off, and it can also go wrong.',
    next: 'Press <b>Next</b> and press <b>Learn again</b> three times with the band on. Does the band keep the arrows from going too far?',
  }), reuse(2, () => held, P.BAND, {
    title: 'The same walks, with a band',
    task: 'Start again from the first use, with the same ten walks. This time the band is on. Press Learn again three times.',
    live: () => P.heldLive(held),
    tale: () => P.heldTale(held, free),
    means: 'The band lets the explorer use its walks again without believing them more than ten walks deserve.',
    next: 'Press <b>Next</b>, then <b>Show the result</b>. Does the band help at every step size?',
  }), {
    title: '200 explorers, four step sizes',
    task: `Does the band pay? A step size is how far one learning step may move an arrow, and nobody knows the right one in advance, so here are four. For each one, ${P.EXPLORERS} explorers walked ${P.ROUNDS * P.WALKS} times, using every ten walks ${P.USES} times, once without the band and once with it. Press Show the result to see the recorded result.`,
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
    place: 6,
    STEPS,
    reset,
    OPEN: {
      story: 'Ten walks, used again',
      title: 'A walk is thrown away too soon',
      body: 'The explorer is still in the arrow chamber, with the tile numbers of lesson 21. Until now it learned from a walk once and then forgot it. Real walks can be costly, so here the explorer walks 10 times and learns from those same 10 walks several times. For every step it asks: did the rest of the walk bring more gold than the number on this tile expected? Lesson 21 looked only one step ahead. This uses the whole rest of the walk.',
      rules: [['coin', 'The explorer walks 10 times, then learns from those same 10 walks more than once.'], ['arrow', 'The walks were made with the old arrows. Each time they are used again, the arrows have moved further from the arrows that made them.'], ['alert', 'A band limits the walks: they may not keep pushing an arrow that is already a fifth bigger or a fifth smaller than it was when they were made.']],
      sync: () => { room(blank); chips('', ''); },
    },
  };
}, 'chamber', ARROW_ALT);
