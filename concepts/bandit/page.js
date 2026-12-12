// Lesson 3 on the temple stage: four scenes in the chest room. The learner opens the chests; the payouts and every sentence come from ./sim.js.
import { mount, cardsHtml } from '../../worlds/temple/index.js';
import { ICON } from '../../assets/stage/icons.js';
import { avg, f1, opens, SEED, KEYS, MORE, AUTO, MEAN, NAMES, room3, total, firstTale, againTale, againEq, tenTale, realPre, realTale } from './sim.js';

const root = document.querySelector('[data-stage="temple"]');
const ROOM = room3(SEED), KINDS = ROOM.kinds;
const fresh = () => [[], [], []], clone = s => s.map(a => a.slice()), count = s => s.flat().length;
const RULES = [i => !seen[i].length, i => i === 1 && seen[1].length < 2, () => spent() < KEYS];
const DONE = [() => seen.every(a => a.length), () => seen[1].length >= 2, () => spent() >= KEYS];
let seen, d, after, working, hit, cur;
const base = k => (k ? after[k - 1] : fresh());
const spent = () => count(seen) - count(base(2));
const reset = () => { seen = fresh(); d = [false, false, false, false]; after = []; hit = -1; cur = -1; };
reset();

mount(root, ({ view, chips, btn, said, resync }) => {
  const can = () => [0, 1, 2].map(i => !working && cur >= 0 && cur < 3 && !d[cur] && RULES[cur](i));
  const plain = () => !(cur >= 2 || (cur === 1 && d[1]));
  const padNow = () => cardsHtml(seen, { avg, f1, opens, can: can(), hit, plain: plain(), means: cur === 3 ? KINDS.map(MEAN) : null });
  const chip = () => chips(cur === 2 ? `${ICON.key}Keys ${KEYS - spent()}` : `${ICON.chest}Opened ${count(seen)}`, `${ICON.coin}Gold ${total(seen)}`);
  const show = () => { view.lit(can()); view.stats(seen.map(a => (a.length && !plain() ? `avg ${f1(avg(a))}` : ''))); const el = root.querySelector('[data-pad]'); if (el) el.outerHTML = padNow(); };
  const run = async fn => { working = true; show(); try { await fn(); } finally { working = false; show(); } };
  const again = () => btn(`${ICON.again}Again`, 'again');

  async function openChest(i) {
    await view.walkTo(i);
    const p = ROOM.open(i, seen[i].length);
    await view.open(i, p);
    seen[i].push(p); hit = i;
    if (DONE[cur]()) { d[cur] = true; after[cur] = clone(seen); }
    chip(); show();
    said(`The ${NAMES[i]} chest paid ${p} gold.`);
    await view.wait(560);
    hit = -1;
  }
  const open = i => (can()[i] ? run(() => openChest(i)) : undefined);
  const auto = k => () => run(async () => { for (const i of AUTO[k]) if (!d[k] && RULES[k](i)) await openChest(i); });
  const more = () => run(async () => {
    for (let k = 0; k < MORE; k++) {
      for (let i = 0; i < 3; i++) seen[i].push(ROOM.open(i, seen[i].length));
      view.flick(k % 3, 2); chip(); show();
      await view.wait(20);
    }
    d[3] = true; after[3] = clone(seen);
  });
  const sync = k => () => { cur = k; hit = -1; seen = clone(d[k] ? after[k] : base(k)); view.reset(); chip(); show(); };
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
    title: 'One key for each chest',
    task: 'Open each chest once. Tap a chest card that shows a key, or press Watch instead.',
    live: () => padNow(),
    extra: () => `${padNow()}<p>${firstTale(seen)}</p>`,
    means: 'Each chest has paid only once so far. Is one payout enough to tell how good a chest is?',
    next: 'Press <b>Next</b>, then open the Middle chest again. Will it pay nothing a second time?',
  }), step(1, {
    title: 'Open the Middle chest again',
    task: 'The Middle chest paid nothing. Open it one more time, or press Watch instead.',
    live: () => padNow(),
    extra: () => `${padNow()}<p>${againTale(seen)}</p><p class="st-eq">${againEq(seen)}</p>`,
    means: 'A single payout can be lucky or unlucky. On its own, it told you almost nothing about what this chest usually pays.',
    next: `Press <b>Next</b> and spend your ${KEYS} keys on any chests you like. How much do your estimates move as you open more?`,
  }), step(2, {
    title: 'Ten keys to spend as you like',
    task: `You have ${KEYS} new keys. The cards still show the four chests you opened in scenes 1 and 2, and those did not use any of these keys. Open any chests you like, or press Watch instead. Each card now has a line from 0 to 18 gold: each dot is one payout, and the gold marker is your estimate, the average of the dots.`,
    live: () => padNow(),
    extra: () => `${padNow()}<p>${tenTale(total(seen) - total(base(2)))}</p>`,
    means: 'With only a few opens, one more payout can still change an estimate by a lot.',
    next: `Press <b>Next</b>, then <b>Open ${MORE} more each</b>. How close were your estimates to what the chests really pay?`,
  }), {
    title: 'What the chests really pay',
    task: `Press Open ${MORE} more each to open every chest ${MORE} more times, and watch how the gold markers move.`,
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
      body: "The corridor ends in the chest room. The explorer still uses the loop from lesson 2: it acts, reads the temple's answer, and acts again. Nothing in the room says which chest is worth a key.",
      rules: [['key', 'Each key opens one chest one time, and then the key is used up.'], ['coin', 'An opened chest pays between 0 and 18 gold coins.'], ['again', 'Then the chest fills up again, and the next time you open it, it may pay a different amount.']],
      sync() { cur = -1; chips('', ''); view.lit([false, false, false]); },
    },
  };
}, 'chest-room');
