import { mount } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { LAYERS, CARDS, ORDER, need, span, differ, tagOf, WORDS } from './sim.js';

const BOARD = [4, 4];

mount(document.querySelector('.st-root'), kit => {
  let say, scene = 0, sel = -1, seen = new Set(), guess = [], q = 0, won = [], mis = null;
  const target = () => ORDER[q];
  const lit = i => scene === 1 ? sel >= 0 && need(sel).includes(i) : scene === 2 ? !!guess[i] : scene === 3;
  const headline = () => scene === 1 ? (sel >= 0 ? CARDS[sel].name : 'Press a task card') : scene === 2 ? CARDS[target()].name : 'The whole stack';

  const check = () => {
    mis = differ(target(), guess);
    kit.float(WORDS.twoFloat(!mis.length));
    if (mis.length) return say(WORDS.twoSaid(mis));
    won.push(target()); q = (q + 1) % ORDER.length; guess = []; mis = null;
  };
  const open = n => { scene = n; seen = new Set(); sel = -1; guess = []; mis = null; q = 0; won = []; };

  return {
    yard: BOARD,
    alt: WORDS.alt,
    ready() { kit.top(); },
    tick() {},
    chips: () => [scene === 1 || scene === 3 ? headline() : '', scene === 2 ? (mis ? WORDS.twoChip(mis) : `Matched: ${won.length} of 2`) : ''],
    bars: () => ({
      title: headline(),
      bars: LAYERS.map((l, i) => ({ name: l.short, lessons: span(l.ls), on: lit(i), tag: scene === 2 && mis ? tagOf(target(), guess, i) : '' })),
    }),
    build({ btn, said }) {
      say = said;
      return {
        place: 8,
        OPEN: { ...WORDS.open, sync() { open(0); } },
        STEPS: [
          {
            flat: true, title: WORDS.oneTitle,
            task: () => WORDS.oneTask(seen.size),
            controls: () => `<div class="op-wide">${CARDS.map((c, i) => btn(c.name, i, { on: sel === i })).join('')}</div>`,
            act(i) { sel = +i; seen.add(sel); },
            done: () => seen.size >= 3,
            tale: () => WORDS.oneTale(sel),
            extra: () => sheetTable(WORDS.oneHead, WORDS.oneRows(sel)),
            means: WORDS.oneMeans,
            next: WORDS.oneNext,
            sync() { open(1); },
          },
          {
            flat: true, title: WORDS.twoTitle,
            task: () => WORDS.twoTask(target()),
            controls: () => `<div class="op-wide">${kit.seg('Layers', LAYERS.map((l, i) => btn(l.short, `L${i}`, { on: !!guess[i] })).join(''))}${btn('Check', 'chk')}</div>`,
            act(v) {
              if (v === 'chk') return check();
              guess[+v.slice(1)] = !guess[+v.slice(1)]; mis = null;
            },
            done: () => won.length >= 2,
            tale: () => WORDS.twoTale(won),
            means: WORDS.twoMeans,
            next: WORDS.twoNext,
            sync() { open(2); },
          },
          {
            flat: true, title: WORDS.threeTitle, task: '', done: () => true,
            tale: WORDS.threeTale,
            extra: () => sheetTable(WORDS.threeHead, WORDS.threeRows()),
            means: WORDS.threeMeans,
            sync() { open(3); },
          },
        ],
        reset() { open(0); },
        auto: {
          1: () => { sel = CARDS.findIndex((_, i) => !seen.has(i)); seen.add(sel); },
          2: () => { guess = LAYERS.map((_, i) => need(target()).includes(i)); check(); },
        },
      };
    },
  };
}, { physics: false });
