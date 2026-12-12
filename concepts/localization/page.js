// Lesson 8 on the outpost stage, seen from above: a cloud of guesses follows a robot round the yard, first on the wheels alone and then with a beacon that tests each guess.
import { mount } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { YARD, START, CENTRE, ROUTE, AUTO_MISS, AUTO_HIT, WORDS, makeRun, stats, good, byWidth } from './sim.js';

mount(document.querySelector('.st-root'), kit => {
  let sc = 0, on = false, beacon = { ...CENTRE }, cur, running = false, last, out = {}, tries = [], view;
  const fresh = () => { cur = makeRun(on, { ...beacon }); kit.top(START.x, START.y, START.h); };
  const drive = async b => {
    on = b; fresh(); running = true;
    while (running) await view.wait(50);
    await view.wait(600);
    return last;
  };
  const record = async b => {
    const r = await drive(b);
    if (sc < 3) out[b ? 'on' : 'off'] = r; else tries.push(r);
  };
  const route = [[START.x, START.y], ...ROUTE];

  return {
    yard: YARD,
    alt: WORDS.alt,
    ready() { kit.speed = 2; fresh(); },
    tick() {
      if (!running) return;
      const r = cur.step();
      kit.top(cur.t.x, cur.t.y, cur.t.h);
      if (r) { last = r; running = false; }
    },
    chips: () => WORDS.chips(stats(cur.P, cur.t)),
    marks: () => ({
      route, trail: cur.trail, dots: cur.P, beacon: sc >= 2 && (on || sc === 3) ? beacon : null,
      ring: running && on ? cur.ring : 0, note: sc === 3 && !running ? WORDS.tap : WORDS.scale,
    }),
    build({ view: v, btn }) {
      view = v;
      return {
        place: 2,
        OPEN: { ...WORDS.open, sync() { sc = 0; running = false; on = false; fresh(); } },
        STEPS: [
          { flat: true, title: WORDS.wheelsTitle, task: WORDS.wheelsTask,
            controls: () => btn(WORDS.btn, 'go'),
            act: () => record(false),
            done: () => !!out.off,
            tale: () => WORDS.wheelsTale(out.off),
            means: WORDS.wheelsMeans,
            next: WORDS.wheelsNext,
            sync() { sc = 1; on = false; fresh(); } },
          { flat: true, title: WORDS.beaconTitle, task: WORDS.beaconTask,
            controls: () => kit.seg(WORDS.beaconLabel, btn(WORDS.beaconOff, 'off', { on: !on }) + btn(WORDS.beaconOn, 'on', { on })) + btn(WORDS.btn, 'go'),
            async act(a) { if (a === 'go') await record(on); else on = a === 'on'; },
            done: () => !!out.on,
            tale: () => WORDS.beaconTale(out.on, out.off),
            means: WORDS.beaconMeans,
            next: WORDS.beaconNext,
            sync() { sc = 2; on = false; fresh(); } },
          { flat: true, title: WORDS.placeTitle, task: WORDS.placeTask,
            controls: () => btn(WORDS.btn, 'go'),
            act: () => record(true),
            done: () => tries.some(good),
            tale: () => WORDS.placeTale(tries),
            extra: () => sheetTable(WORDS.placeHead, byWidth(tries).map(WORDS.placeRow), 0),
            tap(pt) { beacon = kit.metres(pt); fresh(); },
            means: WORDS.placeMeans,
            next: WORDS.placeNext,
            sync() { sc = 3; on = true; fresh(); } },
          { flat: true, title: WORDS.endTitle, task: WORDS.endTask, done: () => true,
            tale: () => WORDS.endTale,
            extra: () => sheetTable(WORDS.endHead, WORDS.endRows(out.off, out.on, tries.at(-1)), 1),
            means: WORDS.endMeans,
            sync() { sc = 4; } },
        ],
        reset() { out = {}; tries = []; on = false; beacon = { ...CENTRE }; fresh(); },
        auto: { 1: () => record(false), 2: () => record(true), 3: () => { beacon = { ...(tries.length ? AUTO_HIT : AUTO_MISS) }; return record(true); } },
      };
    },
  };
}, { physics: false });
