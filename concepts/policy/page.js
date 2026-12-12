// Lesson 7 on the temple stage: four scenes of arrows on the tiled chamber. The policies, refusals and returns table live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { f2, GAMMA } from '../../games/maze/lesson-room.js';
import { CHAMBER, ALT, START, BIG, PIT, words } from '../state/sim.js';
import { polById, nameOf, runPolicy, arrowsOf, turnArrow, OFF, refuseProbe, refuseTurn, retRows, endText, tilesWord } from './sim.js';

const noteLine = text => (text ? `<p class="st-note">${text}</p>` : '');

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn, paint }) => {
  let ran, hits, mine, note;
  const reset = () => { ran = {}; hits = []; mine = { pol: polById('right').pol.slice(), won: false }; note = ''; };
  const table = () => { const { rows, win } = retRows(ran); return sheetTable(['Arrows', 'Walk', 'Return'], rows, win); };
  const ret = id => (ran[id] ? `Return ${f2(ran[id].ret)}` : '');
  async function play(id, pol, from = START) {
    view.set({ at: from, arrows: arrowsOf(pol) });
    chips(`Policy: ${nameOf(id)}`, '');
    const r = runPolicy(pol, from);
    await view.walk(r.steps);
    return r;
  }
  const big = polById('big').pol;
  const off = OFF;

  const STEPS = [{
    title: 'Follow arrows that all say Right',
    task: 'Press Run. The explorer follows the arrows, and every arrow says Right.',
    controls: () => btn('Run', 'run', { off: ran.right }),
    act: async () => { ran.right = await play('right', polById('right').pol); },
    done: () => ran.right,
    tale: () => `The explorer walked Right ${ran.right.steps.length} times and ${endText(ran.right)}. Its return was ${f2(ran.right.ret)}.`,
    means: 'A policy is one arrow for every tile, telling the explorer which move to make there. This one is a poor policy, because it walks the explorer into the pit.',
    next: 'Press <b>Next</b>, then <b>Run: To the small chest</b> and <b>Run: To the big chest</b>. Does the longer walk to the big chest earn more return?',
    sync() { view.set({ at: ran.right ? PIT : START, arrows: arrowsOf(polById('right').pol), outcome: ran.right ? 'pit' : null, e: ran.right ? .4 : 0 }); chips('Policy: Always Right', ret('right')); },
  }, {
    title: 'Two more sets of arrows',
    task: 'Run both ready-made sets of arrows. One walks to the small chest. The other walks past it to the big chest.',
    controls: () => ['small', 'big'].map(id => btn(`Run: ${nameOf(id)}`, id, { off: ran[id] })).join(''),
    act: async id => { ran[id] = await play(id, polById(id).pol); },
    live: () => (ran.small || ran.big ? table() : ''),
    done: () => ran.small && ran.big,
    tale: () => `Three sets of arrows, three returns at a discount of ${GAMMA}. ${nameOf('big')} wins with ${f2(ran.big.ret)}, even though its walk is longer.`,
    extra: table,
    means: 'A better policy earns more return.',
    next: 'Press <b>Next</b> and tap three floor tiles that the walk to the big chest never touched. Does the policy still know what to do there?',
    sync() { const id = ran.big ? 'big' : ran.small ? 'small' : 'right'; view.set({ at: START, arrows: arrowsOf(polById(id).pol) }); chips(`Policy: ${nameOf(id)}`, ret(id)); },
  }, {
    title: 'A policy answers every tile',
    task: () => `Tap three floor tiles that the walk to the big chest never touched, such as ${tilesWord(off.slice(0, 3))}. Each tap puts the explorer there, and it follows the arrows from that tile.`,
    tap: async t => {
      note = refuseProbe(t, hits) || '';
      if (note) return;
      hits.push({ from: t, r: await play('big', big, t) });
    },
    live: () => `${noteLine(note)}<p class="st-line">${hits.map(h => `From tile ${h.from + 1} the explorer ${endText(h.r)}, with a return of ${f2(h.r.ret)}.`).join('<br>')}</p>`,
    done: () => hits.length >= 3,
    tale: () => `From ${tilesWord(hits.map(h => h.from))} the explorer still reached the big chest, with returns of ${words(hits.map(h => f2(h.r.ret)))}.`,
    means: 'A path is one walk. A policy has an answer wherever the explorer stands, even after a wrong step.',
    next: 'Press <b>Next</b>, tap tiles to turn their arrows, then press <b>Run your arrows</b>. Can you carve arrows that reach the big chest?',
    sync() { note = ''; view.set({ at: hits.length ? hits.at(-1).r.steps.at(-1).s2 : START, arrows: arrowsOf(big), outcome: hits.length ? 'big' : null, e: hits.length ? .4 : 0, lit: hits.map(h => h.from) }); chips(`Policy: ${nameOf('big')}`, ''); },
  }, {
    title: 'Carve your own arrows',
    task: 'Tap a tile to turn its arrow. Press Run when you are ready, and keep going until your arrows reach the big chest.',
    controls: () => btn('Run your arrows', 'run', { off: mine.won }),
    tap: async t => {
      note = refuseTurn(t) || '';
      if (note || mine.won) return;
      mine.pol[t] = turnArrow(mine.pol[t]);
      view.set({ at: START, arrows: arrowsOf(mine.pol) });
    },
    act: async () => {
      const r = await play('mine', mine.pol);
      ran.mine = r; mine.won = r.outcome === 'big';
      note = mine.won ? '' : `Your arrows ${endText(r)}. Turn some arrows and run again.`;
      if (!mine.won) { await view.wait(700); view.set({ at: START, arrows: arrowsOf(mine.pol) }); }
    },
    live: () => `${noteLine(note)}${ran.mine ? table() : ''}`,
    done: () => mine.won,
    tale: () => `Your arrows reached the big chest with a return of ${f2(ran.mine.ret)}. ${ran.mine.ret >= ran.big.ret - 1e-9 ? 'That matches' : 'That is below'} the ready-made set that scored ${f2(ran.big.ret)}.`,
    extra: table,
    means: 'Comparing sets of arrows took a whole walk each time. The next lesson stores the answer on the tiles themselves.',
    sync() { note = ''; view.set({ at: mine.won ? BIG : START, arrows: arrowsOf(mine.pol), outcome: mine.won ? 'big' : null, e: mine.won ? .4 : 0 }); chips('Policy: Your arrows', mine.won ? ret('mine') : ''); },
  }];
  reset();

  return {
    place: 2,
    map: CHAMBER,
    STEPS,
    reset,
    auto: {
      3: async () => { for (const t of off.slice(0, 3)) { await STEPS[2].tap(t); paint(); await view.wait(300); } },
      4: async () => { mine.pol = big.slice(); view.set({ at: START, arrows: arrowsOf(mine.pol) }); await view.wait(700); await STEPS[3].act(); paint(); },
    },
    OPEN: {
      story: 'The explorer carves arrows',
      title: 'Arrows on every tile',
      body: 'The explorer is still in the tiled chamber. In lesson 6 it learned to add up the gold of a walk. Now it carves one arrow into every floor tile, and from then on it only has to read the arrow under its feet.',
      rules: [['arrow', 'Each tile carries one arrow, and the explorer follows the arrow it stands on.'], ['coin', 'The big chest pays 10 gold and the small chest pays 3 gold. The pit takes 10 gold, and each step costs 0.1 gold.'], ['percent', `Gold counts for ${GAMMA} of its worth for each step it arrives later.`]],
      sync: () => { view.set({ at: START, arrows: arrowsOf(polById('right').pol) }); chips('', ''); },
    },
  };
}, 'chamber', ALT);
