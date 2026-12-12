// Lesson 29: the six layers of a robot's stack, six tasks and which layers each needs. Plain data and the printed lines; no DOM.
import { flatLessons } from '../../assets/tracks/model.js';

const lessons = flatLessons().filter(l => l.trackId === 'physical-ai');
const title = n => lessons.find(l => l.n === n).title;

export const LAYERS = [
  { name: 'Control', short: 'Control', ls: [1, 2, 3, 4, 5], job: 'Controls engineer' },
  { name: 'Sensing', short: 'Sensing', ls: [6, 7, 8], job: 'Perception engineer' },
  { name: 'Planning', short: 'Planning', ls: [9, 10, 11], job: 'Motion planning engineer' },
  { name: 'Learned skills', short: 'Learned skills', ls: [12, 13, 14, 18, 19, 20, 21], job: 'Robot learning engineer' },
  { name: 'Simulator and transfer', short: 'Simulator', ls: [15, 16, 17, 22, 23, 24, 25, 26], job: 'Simulation engineer' },
  { name: 'Vision and language', short: 'Vision and language', ls: [27, 28], job: 'Robot learning engineer' },
];

// `why` holds a line for each layer the task needs, keyed by the layer's index; `start` is the lesson to revisit first.
export const CARDS = [
  { name: 'A warehouse cart that follows a line', start: 4, why: { 0: 'The wheels must hold a steady speed even when the load changes.', 1: 'A sensor must tell where the line is, even when its readings are noisy.' } },
  { name: 'A robot arm that packs boxes', start: 11, why: { 0: 'Each joint needs feedback to reach its angle and hold it.', 1: 'The arm must sense where the box and the hand are.', 2: 'The hand must travel from the box to the case without hitting the sides.', 3: 'Grasping many different boxes is easier to learn from examples than to write by hand.' } },
  { name: 'A legged robot on stairs', start: 22, why: { 0: 'The legs need fast feedback to stay balanced.', 1: 'It must sense its own tilt and where the next step is.', 3: 'Walking over stairs is a skill learned by trial and reward.', 4: 'Falling breaks parts, so it learns in a simulator and then must close the reality gap.' } },
  { name: 'A drone that inspects a roof', start: 8, why: { 0: 'The drone must hold itself steady in wind, all the time.', 1: 'It must know where it is above the roof from several noisy sensors.', 2: 'It must plan a route that covers the whole roof and avoids the chimney.' } },
  { name: 'A home robot that tidies up', start: 28, why: { 0: 'Every joint and wheel needs feedback control.', 1: 'It must work out where it is in the home.', 2: 'It must plan a path round the furniture and a reach to each object.', 3: 'Picking up odd objects is a skill learned from many examples.', 4: 'Most of that learning happens in a simulator first.', 5: 'It must understand "put the red cup in the sink" from words and a camera picture.' } },
  { name: 'A delivery robot on a sidewalk', start: 9, why: { 0: 'The wheels need feedback control to follow the planned speed.', 1: 'It must work out where it is from wheel counts, and fix that with landmarks.', 2: 'It must plan a route to the door and follow it.' } },
];

// The order the tasks come up in scene 2: the legged robot, the arm, then the others.
export const ORDER = [2, 1, 0, 4, 3, 5];

export const need = c => Object.keys(CARDS[c].why).map(Number);
export const neededBy = i => CARDS.filter((_, c) => need(c).includes(i)).length;

export const span = ls => ls.reduce((r, n) => { const l = r.at(-1); if (l && l[1] === n - 1) l[1] = n; else r.push([n, n]); return r; }, [])
  .map(([a, b]) => a === b ? `${a}` : b === a + 1 ? `${a} and ${b}` : `${a} to ${b}`).join(', ');
export const list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;

// The layers a guess gets different from what the task needs, in layer order. No layer is called right or wrong: an empty list is a match.
export const differ = (c, guess) => LAYERS.map((_, i) => i).filter(i => need(c).includes(i) !== !!guess[i]);
export const tagOf = (c, guess, i) => !need(c).includes(i) && guess[i] ? 'not needed' : need(c).includes(i) && !guess[i] ? 'needed' : '';

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

export const WORDS = {
  alt: 'Six bars stacked on top of each other, one for each layer of physical AI, lit up for the task the learner chose',
  open: {
    story: 'Station 9: the lookout',
    title: 'The map of physical AI',
    start: 'Start',
    body: 'The robot has a body, senses, a plan, learned skills and a simulator behind it. From up here you can see that they are layers of one stack. Pick a task, see which layers it needs, then switch on the layers for a task yourself.',
    rules: [
      ['flag', 'Six layers, each taught by some of the lessons you have done.'],
      ['loop', 'Each layer is the daily job of a different kind of engineer.'],
      ['play', 'Every robot needs some of the layers, and a few need all of them.'],
    ],
  },
  oneTitle: 'Read a task\'s map',
  oneTask: seen => `Press a task card to see which layers it needs. Look at ${plural(Math.max(0, 3 - seen), 'more card')} to finish.`,
  oneTale: c => `${CARDS[c].name} needs ${plural(need(c).length, 'layer')} of the ${LAYERS.length}. At work that means ${list([...new Set(need(c).map(i => LAYERS[i].job.toLowerCase()))].map(j => `a ${j}`))}. A good lesson to revisit first is lesson ${CARDS[c].start}, ${title(CARDS[c].start)}.`,
  oneRows: c => need(c).map(i => [LAYERS[i].name, CARDS[c].why[i]]),
  oneHead: ['Layer', 'Why this task needs it'],
  oneMeans: 'No task needs only the part you built most recently. The layers below it, from control up, are always there.',
  oneNext: 'Press <b>Next</b>, switch on the layers you think a task needs, then press <b>Check</b>. Can you work out which layers a task needs?',
  twoTitle: 'Switch on the layers',
  twoTask: c => `Switch on the layers you think "${CARDS[c].name.toLowerCase()}" needs, then press Check. The stage shows which layers do not match yet. Match two tasks to finish.`,
  twoChip: differ => differ.length ? `Not matching yet: ${differ.map(i => LAYERS[i].short).join(', ')}` : '',
  twoFloat: ok => ok ? 'Your layers match this task.' : 'Your layers do not match this task yet.',
  twoTale: won => `Your layers match for ${won.slice(0, 2).map(c => CARDS[c].name.toLowerCase()).join(' and for ')}. The last one needs ${list(need(won.at(-1)).map(i => LAYERS[i].name.toLowerCase()))}.`,
  twoMeans: 'Deciding which layers a task needs is the first design step. Each missing layer is a part that someone on the team has to build.',
  twoNext: 'Press <b>Next</b> to see the whole stack. Which layers do most tasks need?',
  threeTitle: 'The whole stack',
  threeTale: () => `Control is needed by ${neededBy(0)} of the ${CARDS.length} tasks and vision and language by ${neededBy(5)}.`,
  threeHead: ['Layer', 'Lessons', 'Job at work', 'Tasks that need it'],
  threeRows: () => LAYERS.map((l, i) => [l.name, span(l.ls), l.job, `${neededBy(i)} of ${CARDS.length}`]),
  threeMeans: 'Every robot is the same stack: control, sensing, planning, learned skills and a simulator to train them, and now vision and language on top. The map also shows who does each part at work.',
};
