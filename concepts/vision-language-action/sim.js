import { mulberry32 } from '../../engine/rng.js';
import { count } from '../../worlds/outpost/index.js';

export const SEED = 11, SEEDS = [11, 12, 13, 14, 15], YARD = [4, 4], H = 16, RUNS = 100;
export const AW = ['push', 'lift'], CW = ['red', 'blue', 'green', 'yellow', 'pink'], OW = ['crate', 'barrel', 'box', 'can', 'bucket'];
const STEPS = 14000, LR = .05, TRAIN_FROM = 100000, TABLE_FROM = 500, MEAN_FROM = 2000;

// The four pairs it never sees whole; every colour and object still appears in other pairs.
export const HELD = [[0, 1], [1, 2], [2, 3], [3, 0]];
const same = (p, q) => p[0] === q[0] && p[1] === q[1];
export const TRAINED = [0, 1, 2, 3].flatMap(c => [0, 1, 2, 3].map(o => [c, o])).filter(p => !HELD.some(h => same(h, p)));

export const cat = i => i.c === 4 || i.o === 4 ? 'new' : HELD.some(h => same(h, [i.c, i.o])) ? 'held' : 'seen';
export const say = i => `${AW[i.a]} the ${CW[i.c]} ${OW[i.o]}`;
export const pairs = k => [0, 1, 2, 3, 4].flatMap(c => [0, 1, 2, 3, 4].map(o => ({ a: 0, c, o }))).filter(i => cat(i) === k);

// The four quarters of the 4 by 4 floor in map metres, top row first.
export const spot = s => [1 + 2 * (s % 2), 3 - 2 * (s >> 1)];

// A table: the target, one object sharing its colour, one sharing its object, one more, shuffled.
export const gen = (c, o, seed) => {
  const r = mulberry32(seed), pick = a => a[Math.floor(r() * a.length)], objs = [[c, o]];
  const add = f => {
    const left = TRAINED.filter(p => !objs.some(q => same(p, q)));
    const pool = left.filter(f);
    objs.push(pick(pool.length ? pool : left));
  };
  add(p => p[0] === c); add(p => p[1] === o); add(() => true);
  for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [objs[i], objs[j]] = [objs[j], objs[i]]; }
  return { objs, t: objs.findIndex(p => same(p, [c, o])) };
};

// Four embeddings of 5 words (object colour, object kind, instruction colour, instruction object), a hidden layer of H, and an action choice.
export const mk = r => ({
  E: [0, 1, 2, 3].map(() => Float32Array.from({ length: 5 * H }, () => (r() - .5) * .6)),
  b: new Float32Array(H), v: Float32Array.from({ length: H }, () => r() - .5), A: Float32Array.from({ length: 4 }, () => r() - .5), ab: new Float32Array(2),
});
const hid = (m, i, p) => Float32Array.from({ length: H }, (_, j) => Math.tanh(m.b[j] + m.E[0][p[0] * H + j] + m.E[1][p[1] * H + j] + m.E[2][i.c * H + j] + m.E[3][i.o * H + j]));
const probs = (m, i, sc) => {
  const h = sc.objs.map(p => hid(m, i, p)), s = h.map(x => x.reduce((a, v, j) => a + v * m.v[j], 0)), mx = Math.max(...s), e = s.map(x => Math.exp(x - mx)), z = e.reduce((a, b) => a + b);
  return { h, p: e.map(x => x / z) };
};
export const act = (m, i) => m.A[i.a * 2] + m.ab[0] > m.A[i.a * 2 + 1] + m.ab[1] ? 0 : 1;
export const pickOf = (m, i, sc) => { const { p } = probs(m, i, sc); return p.indexOf(Math.max(...p)); };

const step = (m, i, sc) => {
  const { h, p } = probs(m, i, sc);
  sc.objs.forEach((o, s) => {
    const d = p[s] - (s === sc.t);
    for (let j = 0; j < H; j++) {
      const g = d * m.v[j] * (1 - h[s][j] ** 2);
      m.v[j] -= LR * d * h[s][j]; m.b[j] -= LR * g;
      m.E[0][o[0] * H + j] -= LR * g; m.E[1][o[1] * H + j] -= LR * g; m.E[2][i.c * H + j] -= LR * g; m.E[3][i.o * H + j] -= LR * g;
    }
  });
  const q = Math.exp(m.A[i.a * 2] + m.ab[0]), z = q + Math.exp(m.A[i.a * 2 + 1] + m.ab[1]);
  [q / z - (i.a === 0), 1 - q / z - (i.a === 1)].forEach((d, k) => { m.A[i.a * 2 + k] -= LR * d; m.ab[k] -= LR * d; });
};

export const train = seed => {
  const r = mulberry32(seed), m = mk(r);
  for (let n = 0; n < STEPS; n++) {
    const [c, o] = TRAINED[Math.floor(r() * TRAINED.length)];
    step(m, { a: Math.floor(r() * 2), c, o }, gen(c, o, TRAIN_FROM + n));
  }
  return m;
};

export const fromWeights = w => ({ E: w.E.map(e => Float32Array.from(e)), b: Float32Array.from(w.b), v: Float32Array.from(w.v), A: Float32Array.from(w.A), ab: Float32Array.from(w.ab) });

export const rate = (m, i, n, from = TABLE_FROM) => {
  let ok = 0;
  for (let s = 0; s < n; s++) { const sc = gen(i.c, i.o, from + s); ok += pickOf(m, i, sc) === sc.t && act(m, i) === i.a; }
  return Math.round(ok / n * 100);
};
export const mean = (m, k) => { const l = pairs(k); return Math.round(l.reduce((a, i) => a + rate(m, i, 40, MEAN_FROM), 0) / l.length); };

const KIND = { seen: 'a pair it trained on', held: 'a pair it never saw whole', new: 'a word it never saw' };
const tables = `${count(RUNS, 'table')}`;
const lo = ms => Math.min(...ms.map(r => r.new)), hi = ms => Math.max(...ms.map(r => r.new));

export const WORDS = {
  alt: 'Four coloured objects on a table seen from above, with a line from the robot to the one it chose after an instruction',
  chipKind: i => `This is ${KIND[cat(i)]}`,
  open: {
    story: 'Station 9: the lookout',
    title: 'Vision, language, action',
    start: 'Start',
    body: 'Now the robot is told what to do in words. One small model gets the objects on the table and an instruction made of an action, a colour and an object, and picks which object to go to. This model is tiny and only shows the idea. Real models of this kind learn from very large amounts of robot and web data.',
    rules: [
      ['play', 'You build instructions by tapping words.'],
      ['percent', 'Each instruction is tried on 100 different tables.'],
      ['alert', 'Some pairs and words were kept out of its training on purpose.'],
    ],
  },
  bodyNote: body => body === 'cart' ? 'The cart is the same model on a different body. It picks the same object.' : 'The robot is one body. The cart, a different body, is run by the same model.',
  verdict: good => good ? 'It went to the right object.' : 'It went to the wrong object.',
  give: 'Give the instruction',
  oneTitle: 'An instruction it trained on',
  oneTask: 'Build an instruction from the words and press Give the instruction. Any colour and object works, except the four pairs it never saw: red barrel, blue box, green can and yellow crate.',
  oneTale: t => `The instruction "${t.words}" was tried on ${tables} and it went to the right object ${t.r}% of the time.`,
  oneMeans: 'The model was trained on 12 colour and object pairs, with the action word only deciding what to do. It does well on what it was trained on.',
  oneNext: 'Press <b>Next</b>, build one of the four pairs it never saw, then press <b>Give the instruction</b>. Can the model put a colour and an object together that it never met as a pair?',
  twoTitle: 'A pair it never saw',
  twoTask: 'Now build one of the four pairs that were never in its training: red barrel, blue box, green can or yellow crate. Each colour and each object did appear in other pairs.',
  twoTale: t => `The instruction "${t.words}" is a pair the model never saw whole. It went to the right object ${t.r}% of the time, over ${tables}.`,
  twoMeans: 'The model learned what each colour looks like and what each object looks like, each from other pairs. It could put them together without having seen this pair. That is the idea behind recombining what it knows.',
  twoNext: 'Press <b>Next</b>, build an instruction with <b>Pink</b> or <b>Bucket</b>, then press <b>Give the instruction</b>. What does the model do with a word it never saw?',
  threeTitle: 'A word it never saw',
  threeTask: 'Two more words are now in the lists: the colour pink and the object bucket. Neither was ever in its training. Build one instruction with pink and one with bucket.',
  threeNext: 'Press <b>Next</b> to see five models side by side. Does a word it never saw work the same way on every model?',
  newDone: tries => tries.some(t => t.i.c === 4) && tries.some(t => t.i.o === 4),
  threeLive: tries => {
    if (!tries.length) return '';
    const t = tries.at(-1);
    return `The instruction "${t.words}" was right ${t.r}% of the time over ${tables}. ${tries.some(x => x.i.c === 4) ? 'Now try an instruction with bucket.' : 'Now try an instruction with pink.'}`;
  },
  threeTale: tries => `Over ${tables} each, ${tries.map(t => `"${t.words}" was right ${t.r}% of the time`).join(' and ')}. Picking at random among four objects would be right 25% of the time.`,
  means3: 'Neither word was ever in its training, so the numbers the model holds for them are the random ones it started with. Whether such numbers happen to work is luck, and it is not the same for every model. The next scene shows five models.',
  live: (t, key) => {
    if (!t || t.kind === key) return '';
    if (key === 'new') return `"${t.words}" uses only words the model knows. Build an instruction with the pink or the bucket.`;
    return `"${t.words}" is ${KIND[t.kind]}. This scene needs ${KIND[key]}.`;
  },
  fourTitle: 'Five models side by side',
  fourTale: ms => `The same training, with five different random starts. Each model was right at least ${Math.min(...ms.map(r => r.seen))}% of the time on pairs it trained on and at least ${Math.min(...ms.map(r => r.held))}% on pairs it never saw whole. With a word it never saw, they were right between ${lo(ms)}% and ${hi(ms)}% of the time.`,
  head: ['Model', 'A pair it trained on', 'A pair it never saw whole', 'A word it never saw'],
  rows: ms => ms.map((r, k) => [`Model ${k + 1}`, `${r.seen}%`, `${r.held}%`, `${r.new}%`]),
  fourMeans: 'Putting words it knows together is reliable on every model. A word it never saw is luck: it works on one model and fails on another, decided only by the random numbers each started with. That is why this model cannot be trusted with one. Real models of this kind get their range from very large amounts of robot and web data, not from a trick this small one lacks.',
};
