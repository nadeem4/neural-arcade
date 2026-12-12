import { mount } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import runs from './runs.js';
import { YARD, AW, CW, OW, RUNS, cat, say, gen, fromWeights, pickOf, act, rate, spot, WORDS } from './sim.js';

const model = fromWeights(runs.weights), CENTRE = [2, 2], STOP = .6, FRAMES = 3, TICKS = 36;

mount(document.querySelector('.st-root'), kit => {
  let ins = { a: 0, c: 1, o: 1 }, body = 'robot', shown = null, walk = null, last = null, out = [null, null, []], view, btn, scene = 0;

  const preview = () => { shown = { i: { ...ins }, sc: gen(ins.c, ins.o, 500), pick: -1, ok: undefined }; walk = null; place(); };
  const place = () => {
    if (!walk) return kit.top(...CENTRE, 0, body);
    const f = walk.k / TICKS, x = CENTRE[0] + (walk.to[0] - CENTRE[0]) * f, y = CENTRE[1] + (walk.to[1] - CENTRE[1]) * f;
    kit.top(x, y, walk.h, body);
  };
  const aim = s => {
    const [tx, ty] = spot(s), dx = tx - CENTRE[0], dy = ty - CENTRE[1], d = Math.hypot(dx, dy), k = Math.max(0, d - STOP) / d;
    return { to: [CENTRE[0] + dx * k, CENTRE[1] + dy * k], h: Math.atan2(dy, dx), k: 0, f: 0 };
  };

  const go = async () => {
    const i = { ...ins }, sc = gen(i.c, i.o, 500), pick = pickOf(model, i, sc), wrong = act(model, i) !== i.a;
    shown = { i, sc, pick, ok: undefined };
    const t = { i, words: say(i), kind: cat(i), r: rate(model, i, RUNS) };
    last = t;
    if (scene === 0 && t.kind === 'seen') out[0] = t;
    if (scene === 1 && t.kind === 'held') out[1] = t;
    if (scene === 2 && t.kind === 'new') out[2] = [...out[2], t];
    walk = aim(pick);
    while (walk.k < TICKS) await view.wait(40);
    shown.ok = pick === sc.t && !wrong;
  };
  const press = v => {
    if (v === 'go') return go();
    if (v[0] === 'b') body = v.slice(1); else ins = { ...ins, [v[0]]: +v.slice(1) };
    preview();
  };
  const word = (key, label, list, n) => kit.seg(label, list.slice(0, n).map((w, j) => btn(w[0].toUpperCase() + w.slice(1), key + j, { on: ins[key] === j })).join(''));
  const bodies = () => kit.seg('Body', ['robot', 'cart'].map(b => btn(b === 'robot' ? 'Robot' : 'Cart', 'b' + b, { on: body === b })).join(''));
  const picker = () => `<div class="op-wide">${word('a', 'Action', AW, 2)}${word('c', 'Colour', CW, scene === 2 ? 5 : 4)}${word('o', 'Object', OW, scene === 2 ? 5 : 4)}${bodies()}</div><p class="st-line">${WORDS.bodyNote(body)}</p>${btn(WORDS.give, 'go')}`;
  const open = n => { scene = n; if (n < 2) ins = { ...ins, c: Math.min(ins.c, 3), o: Math.min(ins.o, 3) }; if (n < 3) out[n] = n === 2 ? [] : null; last = null; preview(); };
  const clear = () => { out = [null, null, []]; last = null; };
  const pickWatch = i => { ins = i; return go(); };

  return {
    yard: YARD,
    alt: WORDS.alt,
    ready() { preview(); },
    tick() {
      if (!walk || walk.k >= TICKS) return;
      if (++walk.f % FRAMES === 0) { walk.k++; place(); }
    },
    chips: () => [say(ins), WORDS.chipKind(ins)],
    table() {
      const objs = shown.sc.objs.map(([c, o], s) => ({ x: spot(s)[0], y: spot(s)[1], col: c, kind: o, name: `${CW[c]} ${OW[o]}`, target: s === shown.sc.t }));
      const picked = shown.pick >= 0;
      return { objs, from: picked ? CENTRE : null, to: picked ? spot(shown.pick) : null, say: `Instruction: ${say(shown.i)}`, verdict: shown.ok === undefined ? null : { ok: shown.ok, text: WORDS.verdict(shown.ok) } };
    },
    build({ view: v, btn: b }) {
      view = v; btn = b;
      const step = (n, title, task, done, live, tale, extra, means, next) => ({ flat: true, title, task, controls: picker, act: press, done, live, tale, extra, means, next, sync() { open(n); } });
      return {
        place: 8,
        OPEN: { ...WORDS.open, sync() { clear(); open(0); } },
        STEPS: [
          step(0, WORDS.oneTitle, WORDS.oneTask, () => !!out[0], () => WORDS.live(last, 'seen'), () => WORDS.oneTale(out[0]), null, WORDS.oneMeans, WORDS.oneNext),
          step(1, WORDS.twoTitle, WORDS.twoTask, () => !!out[1], () => WORDS.live(last, 'held'), () => WORDS.twoTale(out[1]), null, WORDS.twoMeans, WORDS.twoNext),
          step(2, WORDS.threeTitle, WORDS.threeTask, () => WORDS.newDone(out[2]), () => WORDS.live(last, 'new') || WORDS.threeLive(out[2]), () => WORDS.threeTale(out[2]), null, WORDS.means3, WORDS.threeNext),
          { flat: true, title: WORDS.fourTitle, done: () => true, tale: () => WORDS.fourTale(runs.models), extra: () => sheetTable(WORDS.head, WORDS.rows(runs.models), 0), means: WORDS.fourMeans, sync() { open(3); } },
        ],
        reset() { clear(); open(0); },
        auto: {
          1: () => pickWatch({ a: 0, c: 1, o: 1 }),
          2: () => pickWatch({ a: 1, c: 2, o: 3 }),
          3: async () => { await pickWatch({ a: 0, c: 4, o: 0 }); await pickWatch({ a: 1, c: 2, o: 4 }); },
        },
      };
    },
  };
}, { physics: false });
