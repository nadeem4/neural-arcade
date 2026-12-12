// Lesson 21 on the temple stage: four scenes in the arrow chamber, where every tile shows a number beside its arrows and one surprise per step corrects both. The rules and the lines they print live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { f1 } from '../../games/maze/lesson-room.js';
import { START } from '../state/sim.js';
import { ARROW_ALT, GOLD, makeOdds, oddsOf } from '../policy-gradient/sim.js';
import * as A from './sim.js';

const judge = { theta: makeOdds(), V: A.numbersOnly() };
const SPREAD = A.spread(judge.V);

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn, paint }) => {
  let one, steps, shown, sent;
  const last = () => steps.at(-1);
  const reset = () => { one = A.makeExplorer(A.SEEDS.one); steps = []; shown = false; sent = false; };
  reset();
  const room = (x, patch = {}) => view.set({ at: START, nums: false, gains: GOLD, odds: oddsOf(x.theta), labels: A.labels(x.V), ...patch });
  const bad = () => ({ at: one.bad.s2, lit: [one.bad.s], hot: [{ s: one.bad.s, a: one.bad.a }] });
  const table = u => sheetTable(['The surprise changed', 'Before', 'After'], A.changed(u));

  const STEPS = [{
    title: 'One step, one surprise',
    task: 'Press Step until the explorer reaches a chest. Watch the number on each tile, and the sum under the room.',
    controls: () => btn('Step', 'step', { off: one.walks >= 1 }),
    act: async () => {
      const x = last()?.s2 ?? START, odds = oddsOf(one.theta), labels = A.labels(one.V);
      const u = A.stepAC(one, x);
      steps.push(u);
      if (u.outcome) one.walks = 1;
      room(one, { at: u.s, odds, labels });
      await view.walk([u]);
      STEPS[0].sync();
    },
    live: () => `${last() ? A.sumLine(last()) : ''}<p class="st-line">${A.stepLine(last())}</p>`,
    done: () => one.walks >= 1,
    tale: () => A.oneTale(steps),
    extra: () => `${A.sumLine(last())}${table(last())}`,
    means: 'One surprise did two jobs. The tile now expects some gold, and the arrow that earned it is thicker.',
    next: 'Press <b>Next</b>, then <b>Walk 10 times</b>. Will the numbers spread back from the chest toward the start?',
    sync() { const l = last(); room(one, l ? { at: l.s2, lit: [l.s], hot: [{ s: l.s, a: l.a }] } : {}); chips(steps.length ? `Step ${steps.length}` : '', l ? `Surprise ${A.signed(l.surprise)}` : ''); },
  }, {
    title: 'Walk 10 more times',
    task: 'Press Walk 10 times. Watch the numbers spread back from the chest toward the start.',
    controls: () => btn('Walk 10 times', 'many', { off: one.walks >= 11 }),
    act: async () => {
      for (let i = 0; i < 10; i++) { A.walkAC(one); STEPS[1].sync(); paint(); await view.wait(160); }
    },
    live: () => '<p class="st-line">The numbers start next to the small chest, where the first gold was found.</p>',
    done: () => one.walks >= 11,
    tale: () => A.manyTale(one.V),
    extra: () => sheetTable(['Tile', 'Expects'], A.manyRows(one.V)),
    means: 'The numbers carry news of the chest back along the path, one tile at a time, as they did in lesson 14.',
    next: 'Press <b>Next</b>, then <b>Show the step</b>. Can an arrow now shrink when a step goes worse than the explorer expected?',
    sync() { room(one); chips(`Walk ${one.walks}`, `Start expects ${f1(one.V[START])}`); },
  }, {
    title: 'A bad surprise',
    task: 'In lesson 20 a walk could only thicken the arrows it used. Press Show the step to see one step from the walks so far that went worse than the explorer expected.',
    controls: () => btn('Show the step', 'show', { off: shown }),
    act: () => { shown = true; STEPS[2].sync(); },
    live: () => '<p class="st-line">The explorer has made every kind of step by now, good and bad.</p>',
    done: () => shown,
    tale: () => A.badTale(one.bad),
    extra: () => `${A.sumLine(one.bad)}${table(one.bad)}`,
    means: 'An arrow now shrinks when its step disappoints. The explorer can learn that a move is bad, which lesson 20 could not do.',
    next: 'Press <b>Next</b>, then <b>Walk 300 times</b>. Does judging each step leave less to luck than judging the whole walk?',
    sync() { room(one, shown ? bad() : {}); chips('', shown ? `Surprise ${A.signed(one.bad.surprise)}` : ''); },
  }, {
    title: 'The same question, 300 times',
    task: 'Is there less luck now? This explorer walked 50 times with equal arrows and kept only its tile numbers. Press Walk 300 times to send it on 300 more walks. After each walk, both rules answer one question: how much should the Up arrow on the start tile change?',
    controls: () => btn('Walk 300 times', 'send', { off: sent }),
    act: () => { sent = true; STEPS[3].sync(); },
    live: () => '<p class="st-line">Each dot will be one answer. Dots far apart mean that luck decided the answer.</p>',
    done: () => sent,
    tale: () => A.spreadTale(SPREAD),
    extra: () => `${A.stripsHtml(SPREAD)}${sheetTable(['300 answers', 'Smallest', 'Largest', 'Average'], A.spreadRows(SPREAD), 1)}`,
    means: 'On average both rules push the arrow the same way. The surprise does it with far less luck, because it does not wait to see how the walk ends.',
    sync() { room(judge); chips('', sent ? '300 walks' : ''); },
  }];

  return {
    place: 6,
    STEPS,
    reset,
    OPEN: {
      story: 'A number on every tile',
      title: 'Luck decided too much',
      body: 'The explorer is still in the arrow chamber. In lesson 20 two explorers followed one rule and ended with different habits, because a whole walk was judged by the gold at its end. Here the explorer judges every step. It writes on each tile the gold it expects from there, and after each step it asks whether the step went better or worse than it expected.',
      rules: [['eye', 'Every tile holds a number: the gold the explorer expects from there. All of them start at 0.'], ['alert', 'After each step the explorer works out its surprise: what it got, less what it expected.'], ['arrow', 'One surprise changes two things: the number on the tile and the arrow the explorer just used.']],
      sync: () => room(one),
    },
  };
}, 'chamber', ARROW_ALT);
