// Lesson 4 stage: four scenes in the chest room. The learner spends 20 keys; the rest replays seeded explorers and 100 rooms from ./sim.js.
import { mountStage } from '../../games/maze/stage-view.js';
import { makeChestRoom, KEY, COIN } from '../../games/maze/chest-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { room4 } from '../bandit/sim.js';
import { SEED, KEYS, ROOMS, SPEND, GREEDY, TENTH, hundred, stats, spendTale, spendMeans, keyLine, greedyTale, kindsTable, tenthTale, tenthMeans, roomsTale, roomsBody } from './sim.js';

const ctx = mountStage(document.querySelector('.maze-stage'), null, makeChestRoom);
const { st: room, busy, $, $$ } = ctx;
const ROOM = room4(SEED), TRIALS = hundred(), PAUSE = 850;
const buttons = $$('[data-open]'), infos = $$('[data-info]'), pad = $('[data-pad]'), chipEls = [$('[data-c1]'), $('[data-c2]')];

let phase = 0, seen, left, mode, view, working = false;
const reset = () => { seen = [[], [], []]; left = SPEND; mode = 1; view = null; };
reset();

const body = (tale, extra, means) => `<p>${tale}</p>${extra}<p class="ms-sum">${means}</p>`;
const gold = () => seen.flat().reduce((t, x) => t + x, 0);

const OPEN = {
  kicker: 'The story continues', title: 'A new room, the same chests',
  body: body('The explorer knows the three kinds of chest now. It does not know which chest in this room is which.', '', 'This time the keys run out, so every key matters.'),
};

const runView = run => () => { view = { run, k: KEYS }; setChips(`Key ${KEYS} of ${KEYS}`, `Gold ${run.gold}`); };

async function replay(run, during, done, live) {
  view = { run, k: 0 };
  let total = 0;
  for (let k = 0; k < KEYS; k++) {
    const pick = run.picks[k];
    view.k = k + 1; total += pick.p;
    room.showOpen(pick.i, pick.p, 190);
    setChips(`Key ${k + 1} of ${KEYS}`, `Gold ${total}`);
    live(`<p>${during}</p>${keyLine(k + 1, pick)}`);
    paintInfos();
    await room.wait(58);
  }
  done();
}

const STEPS = [{
  title: 'Your turn',
  task: `You have ${SPEND} keys. Spend them all and collect as much gold as you can. Each chest shows how often you opened it and what you think it pays.`,
  allowed: () => left > 0,
  done: () => left === 0,
  body: () => body(spendTale(seen), '', spendMeans(seen)),
}, {
  title: 'The greedy explorer',
  play: (done, live) => replay(GREEDY, 'The greedy explorer opens each chest once. After that it always opens the chest with the highest estimate.', done, live),
  body: () => body(greedyTale(), kindsTable(), 'Early luck decided everything. One low payout was enough to keep the best chest shut for good.'),
}, {
  title: 'One key in ten at random',
  play: (done, live) => replay(TENTH, 'Same room, same payouts. Nine keys in ten go to the best chest so far, and one in ten goes to a random chest.', done, live),
  body: () => body(tenthTale(), '', tenthMeans()),
}, {
  title: 'One room proves nothing',
  body: () => body(roomsTale, roomsBody(TRIALS, mode), 'Too few random keys and early luck traps the explorer. Too many and it wastes keys on chests it already knows are poor.'),
}];

function setChips(a, b) {
  chipEls[0].innerHTML = (/key/i.test(a) ? KEY : '') + a;
  chipEls[1].innerHTML = (/^Gold/.test(b) ? COIN : /key/i.test(b) ? KEY : '') + b;
}

const picksOf = i => view.run.picks.slice(0, view.k).filter(p => p.i === i).map(p => p.p);
const paintInfos = () => infos.forEach((el, i) => { el.textContent = stats(view ? picksOf(i) : seen[i]); });
const paintPad = () => {
  pad.hidden = phase === 4;
  buttons.forEach((b, i) => { b.disabled = !STEPS[phase - 1]?.allowed?.(i); });
  paintInfos();
};

const { refresh } = stepper(ctx, STEPS, p => {
  phase = p;
  if (!p) reset();
  else if (p === 2) runView(GREEDY)();
  else if (p === 3) runView(TENTH)();
  else view = null;
  if (p === 4) setChips(`${ROOMS} rooms`, `${KEYS} keys each`);
  else if (p < 2) setChips(`Keys left ${left}`, `Gold ${gold()}`);
  paintPad();
}, { word: 'Scene', open: OPEN });

async function open(i) {
  const s = STEPS[phase - 1];
  if (working || !s?.allowed?.(i)) return;
  const was = document.activeElement;
  working = true; busy(true);
  const pay = ROOM.open(i, seen[i].length);
  seen[i].push(pay); left--;
  room.showOpen(i, pay, PAUSE + 50);
  setChips(`Keys left ${left}`, `Gold ${gold()}`);
  await room.wait(PAUSE);
  working = false; busy(false);
  refresh(); paintPad();
  if (was?.disabled) $('[data-open]:not(:disabled)')?.focus();
}

buttons.forEach((b, i) => { b.onclick = () => open(i); });
room.onTap = open;
$('[data-work]').addEventListener('click', e => {
  const b = e.target.closest('[data-m]');
  if (!b) return;
  mode = +b.dataset.m; refresh();
  $(`[data-m="${mode}"]`).focus();
});
