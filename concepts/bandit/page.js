// Lesson 3 stage: four scenes in the chest room. The learner opens the chests; the payouts and every sentence come from ./sim.js.
import { mountStage } from '../../games/maze/stage-view.js';
import { makeChestRoom, chipHtml } from '../../games/maze/chest-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { SEED, KEYS, room3, tenTale, firstTale, againTale, againSum, realTale, realTable, info } from './sim.js';

const ctx = mountStage(document.querySelector('.maze-stage'), null, makeChestRoom);
const { st: room, busy, $, $$ } = ctx;
const ROOM = room3(SEED), PAUSE = 850;
const buttons = $$('[data-open]'), infos = $$('[data-info]'), chipEls = [$('[data-c1]'), $('[data-c2]')];

let phase = 0, seen, spent, earned, working = false;
const reset = () => { seen = [[], [], []]; spent = 0; earned = 0; };
reset();

const body = (tale, extra, means) => `<p>${tale}</p>${extra}<p class="ms-sum">${means}</p>`;

const OPEN = {
  kicker: 'The story continues', title: 'Three chests and no labels',
  body: body('The room is quiet. Three chests stand against the back wall, and nothing says which one is worth opening.', '', 'The explorer has keys to spend, and nothing to go on but what the chests pay.'),
};

const STEPS = [{
  title: 'One key each',
  task: 'Open each chest once. Tap a chest in the room, or press its button under the room.',
  allowed: i => seen[i].length === 0,
  done: () => seen.every(a => a.length),
  body: () => body(firstTale(seen), '', 'Each chest has paid only once. Is that enough to judge it?'),
}, {
  title: 'The same chest again',
  task: 'The Middle chest paid very little. Open it one more time.',
  allowed: i => i === 1 && seen[1].length < 2,
  done: () => seen[1].length >= 2,
  body: () => body(againTale(seen), againSum(seen), 'One payout told you almost nothing about this chest.'),
}, {
  title: 'Ten keys, your choice',
  task: `You have ${KEYS} keys. Open any chests you like, in any order. Under each chest, a strip shows every payout as a dot, and a marker shows the average.`,
  allowed: () => spent < KEYS,
  done: () => spent >= KEYS,
  body: () => body(tenTale(earned), '', 'A chest you opened only a few times has an estimate you cannot trust yet.'),
}, {
  title: 'What the chests really pay',
  body: () => body(realTale(seen, ROOM.kinds), realTable(seen, ROOM.kinds), 'With more opens, an estimate tends to move closer to what the chest really pays.'),
}];

const chips = () => {
  const gold = seen.flat().reduce((t, x) => t + x, 0);
  chipEls[0].innerHTML = chipHtml(phase === 3 ? `Keys left ${KEYS - spent}` : `Opened ${seen.flat().length}`);
  chipEls[1].innerHTML = chipHtml(`Gold ${gold}`);
};

const paintPad = () => {
  const s = STEPS[phase - 1];
  buttons.forEach((b, i) => { b.disabled = !s?.allowed?.(i); });
  infos.forEach((el, i) => { el.innerHTML = info(seen, i, { strips: phase >= 3, marked: phase === 4, kinds: ROOM.kinds }); });
};

const { refresh } = stepper(ctx, STEPS, p => {
  phase = p;
  if (!p) reset();
  chips(); paintPad();
}, { word: 'Scene', open: OPEN });

async function open(i) {
  const s = STEPS[phase - 1];
  if (working || !s?.allowed?.(i)) return;
  const was = document.activeElement;
  working = true; busy(true);
  const pay = ROOM.open(i, seen[i].length);
  seen[i].push(pay);
  if (phase === 3) { spent++; earned += pay; }
  room.showOpen(i, pay, PAUSE + 50);
  chips();
  await room.wait(PAUSE);
  working = false; busy(false);
  refresh(); paintPad();
  if (was?.disabled) $('[data-open]:not(:disabled)')?.focus();
}

buttons.forEach((b, i) => { b.onclick = () => open(i); });
room.onTap = open;
