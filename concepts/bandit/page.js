// Lesson 3 on the temple stage: four scenes in the chest room. The learner opens the chests; the payouts and every sentence come from ./sim.js.
import { mountTemple } from '../../games/maze/stage/stage.js';
import { ICON } from '../../games/maze/stage/icons.js';
import { makeChestRoom } from '../../games/maze/chest-view.js';
import { cardsHtml } from '../../games/maze/chest-pad.js';
import { SEED, KEYS, MORE, AUTO, MEAN, NAMES, room3, total, firstTale, againTale, againEq, tenTale, realPre, realTale } from './sim.js';

const root = document.querySelector('[data-stage="temple"]');
const ROOM = room3(SEED), KINDS = ROOM.kinds;
const fresh = () => [[], [], []], clone = s => s.map(a => a.slice()), count = s => s.flat().length;
const RULES = [i => !seen[i].length, i => i === 1 && seen[1].length < 2, () => spent() < KEYS];
const DONE = [() => seen.every(a => a.length), () => seen[1].length >= 2, () => spent() >= KEYS];
let seen, d, after, working, hit, cur, ep = 0;
const base = k => (k ? after[k - 1] : fresh());
const spent = () => count(seen) - count(base(2));
const reset = () => { ep++; seen = fresh(); d = [false, false, false, false]; after = []; working = false; hit = -1; cur = -1; };
reset();

mountTemple(root, ({ view, chips, btn, said, resync }) => {
  const can = () => [0, 1, 2].map(i => !working && cur >= 0 && cur < 3 && !d[cur] && RULES[cur](i));
  const padNow = () => cardsHtml(seen, { can: can(), hit, plain: !(cur >= 2 || (cur === 1 && d[1])), means: cur === 3 ? KINDS.map(MEAN) : null });
  const chip = () => chips(cur === 2 ? `${ICON.key}Keys ${KEYS - spent()}` : `${ICON.chest}Opened ${count(seen)}`, `${ICON.coin}Gold ${total(seen)}`);
  const show = () => { view.lit(can()); const el = root.querySelector('[data-pad]'); if (el) el.outerHTML = padNow(); };
  const run = async fn => { working = true; show(); try { await fn(); } finally { working = false; show(); } };
  const again = () => btn(`${ICON.again}Again`, 'again');

  async function openChest(i) {
    const e = ep;
    await view.walkTo(i);
    if (e !== ep) return;
    const p = ROOM.open(i, seen[i].length);
    await view.open(i, p);
    if (e !== ep) return;
    seen[i].push(p); hit = i;
    if (DONE[cur]()) { d[cur] = true; after[cur] = clone(seen); }
    chip(); show();
    said(`The ${NAMES[i]} chest paid ${p} gold.`);
    await view.wait(560);
    if (e === ep) hit = -1;
  }
  const open = i => (can()[i] ? run(() => openChest(i)) : undefined);
  const auto = k => () => run(async () => { const e = ep; for (const i of AUTO[k]) if (e === ep && !d[k] && RULES[k](i)) await openChest(i); });
  const more = () => run(async () => {
    const e = ep;
    for (let k = 0; k < MORE; k++) {
      for (let i = 0; i < 3; i++) seen[i].push(ROOM.open(i, seen[i].length));
      view.flick(k % 3, 2); chip(); show();
      await view.wait(20);
      if (e !== ep) return;
    }
    d[3] = true; after[3] = clone(seen);
  });
  const sync = k => () => { ep++; cur = k; working = false; hit = -1; seen = clone(d[k] ? after[k] : base(k)); view.reset(); chip(); show(); };
  const step = (k, s) => ({
    ...s,
    controls: () => (d[k] ? again() : ''),
    act: v => { if (v !== 'again') return open(+v); for (let j = k; j < 4; j++) { d[j] = false; after[j] = null; } return resync(); },
    tap: open,
    done: () => d[k],
    tale: '',
    sync: sync(k),
  });

  const STEPS = [step(0, {
    title: 'One key each',
    task: 'Open each chest once. Choose any chest marked Open, or press Watch instead.',
    live: () => padNow(),
    extra: () => `${padNow()}<p>${firstTale(seen)}</p>`,
    means: 'Each chest has paid only once. Is that enough to judge it?',
  }), step(1, {
    title: 'The same chest again',
    task: 'The Middle chest paid nothing. Open it one more time, or press Watch instead.',
    live: () => padNow(),
    extra: () => `${padNow()}<p>${againTale(seen)}</p><p class="st-eq">${againEq(seen)}</p>`,
    means: 'One payout is luck. It told you almost nothing about this chest.',
  }), step(2, {
    title: 'Ten keys, your choice',
    task: `You have ${KEYS} keys. Open any chests you like, or press Watch instead. Each card is now a line from 0 to 18 gold. A dot is one payout, and the gold marker is your estimate.`,
    live: () => padNow(),
    extra: () => `${padNow()}<p>${tenTale(total(seen) - total(base(2)))}</p>`,
    means: 'With only a few opens, one more payout can still change an estimate by a lot.',
  }), {
    title: 'What the chests really pay',
    task: `Press Open ${MORE} more each, and watch the gold markers.`,
    controls: () => (d[3] ? '' : btn(`Open ${MORE} more each`, 'more')),
    act: more,
    live: () => `${padNow()}<p>${realPre(seen, KINDS)}</p>`,
    extra: () => `${padNow()}<p>${realTale(seen, KINDS)}</p>`,
    means: 'The value of an action is what it pays on average. Here the action is opening a chest. You never see that number, so you estimate it, and with many opens the estimate settles close to it.',
    done: () => d[3],
    tale: '',
    sync: sync(3),
  }];

  return {
    place: 1,
    STEPS,
    reset,
    auto: { 1: auto(0), 2: auto(1), 3: auto(2) },
    OPEN: {
      story: 'Deeper in the temple',
      title: 'Three chests, no labels',
      body: 'Nothing in the room says which chest is worth a key.',
      rules: [['key', 'One key opens one chest, once.'], ['coin', 'The chest pays between 0 and 18 gold coins.'], ['again', 'Then it fills up again, and next time it may pay a different amount.']],
      sync() { ep++; cur = -1; working = false; chips('', ''); view.lit([false, false, false]); },
    },
  };
}, makeChestRoom);
