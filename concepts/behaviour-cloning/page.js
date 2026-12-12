// Lesson 12 on the outpost stage, seen from above: the learner drags the robot's hand to the shelf, and a small network copies what it did.
import { mount } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { SIDE, YARD, SHELF, REACH, WALK, MIN_ROUNDS, MAX_ROUNDS, ROUND_STEP, DEFAULT_ROUNDS, NEED, STARTS, follow, keyTarget, script, teach, tick, train, plotOf, tryRow, WORDS } from './sim.js';

const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const metres = ([x, y]) => [x * SIDE, y * SIDE];

mount(document.querySelector('.st-root'), kit => {
  let demos = [], traces = [], cur = [], pts = [], hand = STARTS[0], th = 0, need = 0, ptr = null, dir = null;
  let runs = [], from = 0, rounds = DEFAULT_ROUNDS, replay = null, training = false, one = null, five = null, view, paint, btn;
  const mine = () => runs.slice(from), last = f => mine().findLast(f);
  const want = () => need > demos.length && !training;
  const place = (p = hand) => kit.top(...metres(p), th);

  const clear = n => { demos = []; traces = []; cur = []; hand = STARTS[0]; pts = [hand]; need = n; replay = null; from = runs.length; place(); };
  const record = a => {
    const n = tick({ hand, rec: cur }, a);
    cur = n.rec; hand = n.hand; pts.push(hand);
    if (a[0] || a[1]) th = Math.atan2(a[1], a[0]);
    place();
    if (!n.done) return;
    demos.push(cur); traces.push(pts);
    cur = []; hand = STARTS[demos.length % STARTS.length]; pts = [hand]; ptr = null;
    paint();
  };
  const demonstrate = async n => {
    for (let k = demos.length; demos.length < n; k++) {
      const s = script(k), len = demos.length;
      hand = STARTS[k]; pts = [hand]; cur = [];
      while (demos.length === len) { record(teach(hand, s)); await view.wait(12); }
    }
  };
  const run = async () => {
    training = true;
    await view.wait(30);
    const r = train(demos, need ? MAX_ROUNDS : rounds);
    runs.push(r);
    replay = { r, t: 0 };
    while (replay.t < WALK) await view.wait(50);
    training = false;
    return r;
  };
  const go = () => btn(WORDS.trainBtn, 'go', { off: demos.length < need });

  const dial = {
    live: () => kit.dial('rounds', WORDS.practiceLabel(rounds), MIN_ROUNDS, MAX_ROUNDS, ROUND_STEP, rounds),
    input(el) { rounds = +el.value; el.previousElementSibling.textContent = WORDS.practiceLabel(rounds); },
  };

  const wire = cv => {
    const at = e => { const b = cv.getBoundingClientRect(), p = kit.point({ x: e.clientX - b.left, y: e.clientY - b.top }); return [p.x / SIDE, p.y / SIDE]; };
    cv.addEventListener('pointerdown', e => { if (!want()) return; cv.setPointerCapture(e.pointerId); ptr = at(e); });
    cv.addEventListener('pointermove', e => { if (ptr) ptr = at(e); });
    for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { ptr = null; });
    const doc = cv.ownerDocument, root = cv.closest('.st-root');
    doc.addEventListener('keydown', e => {
      if (!KEYS[e.key] || !want() || e.target.closest?.('input, textarea, select') || (!root.contains(e.target) && e.target !== doc.body)) return;
      e.preventDefault(); dir = KEYS[e.key];
    });
    doc.addEventListener('keyup', e => { if (KEYS[e.key]) dir = null; });
  };

  return {
    yard: YARD,
    alt: WORDS.alt,
    ready() { place(); kit.blocks([metres(SHELF)]); wire(kit.cv); },
    tick() {
      kit.cv.style.touchAction = want() ? 'none' : '';
      if (replay) { kit.speed = 3; replay.t = Math.min(WALK, replay.t + 1); place(replay.r.paths[0][replay.t]); return; }
      kit.speed = 1;
      const target = ptr ?? (dir && keyTarget(hand, dir));
      if (want() && target) record(follow(hand, target));
    },
    chips: () => [WORDS.chipDemos(demos.length), training ? WORDS.chipTraining : want() ? WORDS.chipHint : ''],
    trails() {
      const done = replay && replay.t >= WALK;
      return {
        lines: [
          ...traces.map(p => ({ pts: p.map(metres), kind: 'demo' })),
          ...(cur.length ? [{ pts: pts.map(metres), kind: 'now' }] : []),
          ...(replay ? replay.r.paths.map((p, i) => ({ pts: p.slice(0, replay.t + 1).map(metres), kind: done && !replay.r.hit[i] ? 'bad' : 'ok' })) : []),
        ],
        dots: replay ? replay.r.paths.map((p, i) => ({ x: p[replay.t][0] * SIDE, y: p[replay.t][1] * SIDE, kind: done && !replay.r.hit[i] ? 'bad' : 'ok' })) : [],
        shelf: metres(SHELF), reach: REACH * SIDE, label: WORDS.shelf,
      };
    },
    build({ view: v, btn: b, paint: p }) {
      view = v; paint = p; btn = b;
      return {
        place: 4,
        OPEN: { ...WORDS.open, sync() { runs = []; one = five = null; clear(0); } },
        STEPS: [
          { flat: true, title: WORDS.oneTitle, task: () => WORDS.oneTask(demos.length), controls: go, act: async () => { one = await run(); },
            done: () => !!last(r => r.demos === 1),
            tale: () => WORDS.oneTale(one),
            means: WORDS.oneMeans,
            next: WORDS.oneNext,
            sync: () => clear(1) },
          { flat: true, title: WORDS.fiveTitle, task: () => WORDS.fiveTask(demos.length), controls: go, act: async () => { five = await run(); },
            done: () => !!last(r => r.demos === 5),
            tale: () => WORDS.fiveTale(five, one),
            means: WORDS.fiveMeans,
            next: WORDS.fiveNext,
            sync: () => clear(5) },
          { flat: true, title: WORDS.practiceTitle, ...dial, task: () => WORDS.practiceTask(mine().at(-1)), controls: go, act: run,
            done: () => !!last(r => r.ok >= NEED),
            tale: () => WORDS.practiceTale(last(r => r.ok >= NEED)),
            extra: () => { const by = mine().toSorted((a, b) => a.rounds - b.rounds); return kit.plot(plotOf(mine().at(-1))) + sheetTable(WORDS.practiceHead, by.map(tryRow), by.findIndex(r => r.ok >= NEED)); },
            means: WORDS.practiceMeans,
            next: WORDS.practiceNext,
            sync() { const keep = demos, kt = traces; clear(0); demos = keep; traces = kt; rounds = DEFAULT_ROUNDS; } },
          { flat: true, title: WORDS.learnedTitle, done: () => true,
            tale: WORDS.learnedTale,
            extra: () => sheetTable(WORDS.learnedHead, WORDS.learnedRows(one, five), 1),
            means: WORDS.learnedMeans,
            sync() { replay = null; place(); } },
        ],
        reset() { runs = []; one = five = null; clear(1); },
        auto: {
          1: async () => { await demonstrate(1); one = await run(); },
          2: async () => { await demonstrate(5); five = await run(); },
          3: async () => { rounds = 4; await run(); rounds = MAX_ROUNDS; await run(); },
        },
      };
    },
  };
}, { physics: false });
