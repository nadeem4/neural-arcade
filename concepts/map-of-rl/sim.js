// Lesson 26: three questions sort every method of the track into a room of the temple. The rooms, the answers each lesson fits, the sentences and the five problems. No DOM.
import { flatLessons } from '../../assets/tracks/model.js';

const lessons = flatLessons().filter(l => l.trackId === 'reinforcement-learning');
const lesson = n => lessons.find(l => l.n === n);

export const FIRST = [1, 2, 3, 4, 5, 6, 7, 8, 9, 25];

// Each lesson: number, then the answers it fits. Rulebook: Y given, N none, W the explorer writes one. Table: Y fits, N does not. Learns: V numbers, P arrows.
export const ROOMS = [
  { name: 'The great hall', part: 'Part 4', ls: [[10, 'Y', 'Y', 'V'], [11, 'Y', 'Y', 'V'], [12, 'Y', 'Y', 'VP']] },
  { name: 'The hall without the rulebook', part: 'Part 5', ls: [[13, 'N', 'Y', 'V'], [14, 'N', 'Y', 'V'], [15, 'N', 'Y', 'V'], [16, 'N', 'Y', 'V'], [17, 'N', 'Y', 'V']] },
  { name: 'The cavern', part: 'Part 6', ls: [[18, 'N', 'N', 'V'], [19, 'N', 'N', 'V']] },
  { name: 'The room of arrows', part: 'Part 7', ls: [[20, 'N', 'YN', 'P'], [21, 'N', 'YN', 'VP'], [22, 'N', 'YN', 'VP']] },
  { name: 'The map room', part: 'Part 8', ls: [[23, 'W', 'Y', 'V'], [24, 'YW', 'YN', 'V']] },
];

export const SW = [
  { q: 'Is there a rulebook?', a: ['Yes', 'No', 'The explorer writes one'], v: 'YNW' },
  { q: 'Does a table fit?', a: ['Yes', 'No, too big'], v: 'YN' },
  { q: 'What does it learn?', a: ['Numbers', 'Arrows'], v: 'VP' },
];

const ARROWS = 'The explorer changes its arrows directly. These rooms work with or without a table.';
const NONE = 'No room in this temple sits here. The rulebook the explorer wrote was only used to learn numbers.';
export const WHY = {
  YYV: 'With the rulebook and a table, the explorer can work out every number before it takes a step.',
  YYP: 'Policy iteration keeps a full set of arrows and improves them with the rulebook.',
  YNV: 'The rulebook is there, but the table is too big to fill. Search looks ahead only from the tile the explorer stands on.',
  YNP: 'No room in this temple sits here. The programs that play Go do: they look ahead with the rulebook, and learned arrows tell them which moves to try first.',
  NYV: 'With no rulebook, the explorer learns each number from its own steps.',
  NYP: ARROWS,
  NNV: 'A table cannot hold the room, so a small network gives the numbers.',
  NNP: ARROWS,
  WYV: 'The explorer writes down where each move landed and what it paid, then practises on those notes between real steps.',
  WYP: NONE,
  WNV: 'The explorer looks ahead on the rulebook it wrote, and only from the tile it stands on, so it never needs the full table.',
  WNP: NONE,
};

// r and t: the rulebook and table answers that match the problem's facts. The learns switch is left to the learner.
export const PROBLEMS = [
  { name: 'A small maze, and you hold its rulebook', facts: 'You hold its rulebook. It has 30 tiles.', r: 'Y', t: 'Y', why: 'With numbers, value iteration works out every tile before the first step. With arrows, policy iteration does the same job.' },
  { name: 'A small maze nobody has mapped', facts: 'Nobody wrote its rulebook. It has 30 tiles.', r: 'NW', t: 'Y', why: 'Any lit method would work. With no rulebook and a table that fits, Q-learning is the usual first choice. An explorer that writes its own rulebook needs fewer real steps.' },
  { name: 'A cart that balances a pole', facts: 'Nobody wrote its rules. Its state is four decimal numbers, so its states never run out.', r: 'N', t: 'N', why: 'Any lit method would work. PPO learns arrows and DQN learns numbers, and both can balance the pole.' },
  { name: 'A board game', facts: 'The rules are printed on the box. The board has more positions than any table could hold.', r: 'Y', t: 'N', why: 'The rules are known, so ghosts can try moves without playing them. Search looks ahead from the position on the board.' },
  { name: 'A taxi that must never crash', facts: 'Nobody has its rulebook. The streets are too many for a table. It must not crash, not even once, while it learns.', r: 'N', t: 'N', edge: true, why: 'These rooms fit the answers, but every one of them learns from real steps, and real steps mean crashes. This problem lies past the edge of the map. The taxi has to practise in a simulator, which is a rulebook that people built, or learn from drives that were already recorded.' },
];

export const EDGES = [
  ['Imitation learning', 'The learner copies the recorded moves of a good driver. Nobody writes a reward.'],
  ['Offline reinforcement learning', 'The learner has a fixed log of old trips with their rewards, and takes no new step while it learns.'],
  ['Multi-agent reinforcement learning', 'Many learners share one world. Each one changes the world the others are learning in.'],
];

export const START_SW = 'YYV';

const isLit = (l, sw) => l[1].includes(sw[0]) && l[2].includes(sw[1]) && l[3].includes(sw[2]);
export const litLessons = sw => ROOMS.flatMap(r => r.ls).filter(l => isLit(l, sw)).map(l => l[0]);
const litNames = sw => litLessons(sw).map(n => lesson(n).title);

export const flipped = (sw, i, j) => sw.slice(0, i) + SW[i].v[j] + sw.slice(i + 1);

export const lights = sw => {
  const names = litNames(sw);
  return names.length ? `These answers light ${names.length} ${names.length === 1 ? 'lesson' : 'lessons'}: ${names.join(', ')}.` : 'No lesson of the track fits these answers.';
};

export const fits = (p, sw) => p.r.includes(sw[0]) && p.t.includes(sw[1]) && litLessons(sw).length > 0;
export const isDark = (p, sw) => !!p.edge && fits(p, sw);

export const lessonLine = n => `<b>Lesson ${n}, ${lesson(n).title}.</b> ${lesson(n).takeaway}`;
export const doorLine = i => `<b>${EDGES[i][0]}.</b> ${EDGES[i][1]}`;

const label = (n, t) => `${n} ${t}`;

// The temple map as plain data for the map view. `all` lights every room, `tap` makes each lesson and door a button, `dark` puts every light out, `pressed` is the act of the open chip.
export function mapCards({ sw = START_SW, all = false, tap = false, dark = false, pressed = '' } = {}) {
  const lit = new Set(litLessons(sw)), on = n => all || (!dark && lit.has(n));
  const chip = (n, lit) => ({ act: `l${n}`, label: label(n, lesson(n).title), on: lit, pressed: pressed === `l${n}` });
  const rooms = [
    { part: 'Parts 1 to 3 and lesson 25', name: 'The first rooms', base: true, text: tap ? '' : 'Reward, the loop, state, return, arrows, numbers and the rulebook. Every room stands on these.', chips: tap ? FIRST.map(n => chip(n, true)) : [] },
    ...ROOMS.map(r => ({ part: r.part, name: r.name, on: r.ls.some(l => on(l[0])), chips: r.ls.map(l => chip(l[0], on(l[0]))) })),
  ];
  if (tap) rooms.push({ part: 'Past the edge', name: 'Three doors out', edge: true, chips: EDGES.map((e, i) => ({ act: `e${i}`, label: e[0], on: false, pressed: pressed === `e${i}` })) });
  const names = all ? [] : dark ? [] : litNames(sw);
  const say = all ? 'Every room is lit.' : names.length ? `Lit: ${names.join(', ')}.` : 'No room is lit.';
  return { label: `The temple map. ${say}`, tap, rooms };
}

export const SETTINGS = SW[0].v.split('').flatMap(a => SW[1].v.split('').flatMap(b => SW[2].v.split('').map(c => a + b + c)));
