// Lesson 25 on the temple stage: three scenes in the mosaic room, where you place the gold and the explorer does exactly what was paid for. The learner and the lines the scenes print live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { f1 } from '../../games/maze/lesson-room.js';
import * as R from './sim.js';

const GAINS = { big: R.CHEST };

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn, paint }) => {
  let trained, fine, perTile;
  const reset = () => { trained = false; fine = 0; perTile = 0; };
  reset();
  const room = (r, f = 0) => view.set({ at: r ? r.route.at(-1) : R.START_AT, nums: false, gains: GAINS, labels: R.labelsAt(f), lit: r ? r.route : [] });

  const dial = (v, max, step, p) => `<label class="st-line" for="rw-amt" data-rw="label">${p.label}</label><input id="rw-amt" type="range" min="0" max="${max}" step="${step}" value="${v}"><p data-rw="line">${p.line}</p><div data-rw="table">${p.table}</div>`;
  const fineParts = () => {
    const r = R.run(fine, 0);
    return { label: `Fine for each painted tile: ${f1(fine)}`, line: r.painted ? R.fineLive(fine, r) : R.fineTale(fine, r), table: R.slipHtml({ chest: R.CHEST, fine, perTile: 0 }, r) };
  };
  const payParts = () => {
    const r = R.run(R.FINE3, perTile);
    return { label: `Gold for each tile walked: ${f1(perTile)}`, line: r.arrived ? R.payLive(perTile, r) : R.loopTale(perTile, r), table: R.slipHtml({ chest: R.CHEST, fine: R.FINE3, perTile }, r) };
  };
  const fineDial = () => dial(fine, R.FINE_MAX, R.FINE_STEP, fineParts());
  const payDial = () => dial(perTile, R.PAY_MAX, R.PAY_STEP, payParts());
  const turn = (i, parts, set) => el => {
    const was = STEPS[i].done();
    set(+el.value);
    STEPS[i].sync();
    if (STEPS[i].done() !== was) { paint(); document.getElementById('rw-amt')?.focus({ preventScroll: true }); return; }
    const res = el.closest('.st-res'), p = parts();
    res.querySelector('[data-rw="label"]').textContent = p.label;
    res.querySelector('[data-rw="line"]').textContent = p.line;
    res.querySelector('[data-rw="table"]').innerHTML = p.table;
  };

  const STEPS = [{
    title: 'Pay for speed',
    task: `You want a quick walk. The chest holds ${R.CHEST} gold and every step costs ${R.COST} gold. Press Let the explorer learn.`,
    controls: () => btn('Let the explorer learn', 'go', { off: trained }),
    act: async () => { trained = true; room(null); await view.walk(R.run(0, 0).moves, { beat: 140 }); STEPS[0].sync(); },
    live: () => `<p class="st-line">${R.waitLive()}</p>`,
    done: () => trained,
    tale: () => R.oneTale(R.run(0, 0)),
    extra: () => R.slipHtml({ chest: R.CHEST, fine: 0, perTile: 0 }, R.run(0, 0)),
    means: 'You meant "be quick and keep off the painted floor". The gold only said "be quick".',
    next: 'Press <b>Next</b> and drag the <b>Fine for each painted tile</b> slider. How big does the fine have to be to send the explorer around the painted floor?',
    sync() { const r = R.run(0, 0); room(trained ? r : null); chips(`A step costs ${R.COST}`, trained ? `${r.steps} steps` : ''); },
  }, {
    title: 'Fine the painted floor',
    task: 'Drag the Fine for each painted tile slider to take gold away for every painted tile the explorer steps on. Raise the fine until the explorer takes the stone path.',
    controls: () => '',
    input: turn(1, fineParts, v => { fine = v; }),
    live: fineDial,
    done: () => R.run(fine, 0).painted === 0,
    extra: fineDial,
    means: 'To the explorer a fine is a price. It pays the fine whenever the shortcut saves more than the fine costs.',
    next: 'Press <b>Next</b> and drag the <b>Gold for each tile walked</b> slider. Will paying the explorer for walking get it to the chest?',
    sync() { const r = R.run(fine, 0); room(r, fine); chips(`Fine ${f1(fine)}`, `${r.painted} painted tiles`); },
  }, {
    title: 'Pay for walking',
    task: `The fine stays at ${R.FINE3}. Now you want an explorer that keeps moving, so you give it gold for every tile it walks. Drag the Gold for each tile walked slider up and watch.`,
    controls: () => '',
    input: turn(2, payParts, v => { perTile = v; }),
    live: payDial,
    done: () => !R.run(R.FINE3, perTile).arrived,
    extra: payDial,
    means: 'You get what you pay for, not what you meant.',
    sync() { const r = R.run(R.FINE3, perTile); room(r, R.FINE3); chips(`${f1(perTile)} gold a tile`, `${r.steps} steps`); },
  }];

  return {
    place: 8,
    STEPS,
    reset,
    auto: { 2: () => { fine = R.lowestFine(); STEPS[1].sync(); }, 3: () => { perTile = R.loopPay(); STEPS[2].sync(); } },
    OPEN: {
      story: 'The mosaic room',
      title: 'You place the gold',
      body: 'This is the mosaic room. In lesson 24 the explorer chose a move by the gold its ghosts found ahead. Here the explorer also cares only about gold: it counts the gold it is paid and nothing else. In every room so far, somebody else placed the gold. In this room you do. The explorer has to reach the chest, and the temple keepers want their painted floor kept clean. You decide what the explorer is paid for.',
      rules: [['arrow', 'The explorer keeps whatever earns more gold and drops whatever earns less.'], ['ask', 'It never knows what you meant. It only knows the gold.'], ['loop', `A fresh explorer learns each set of rewards from nothing, in ${R.EPISODES} walks.`]],
      sync: () => { room(null); chips('', ''); },
    },
  };
}, 'mosaic', R.ALT);
