// Lesson 9 on the outpost stage, seen from above: a search spreads over a room of crates, and the learner places crates of their own.
import { mount } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { W, H, START, GOAL, FIX, GATE, MIN_MINE, EMPTY, centre, tileAt, search, toggle, longer, WORDS } from './sim.js';

const OPENED_PER_TICK = .5, HOLD_TICKS = 40;

mount(document.querySelector('.st-root'), kit => {
  let sc = 0, astar = false, mine = [], cur = null, out = {}, view;
  const run = async guess => {
    const r = search(new Set([...FIX, ...mine]), guess), c = cur = { ...r, shown: 0, hold: 0, running: true };
    while (c.running) await view.wait(50);
    await view.wait(300);
    return r;
  };
  const finished = r => ({ ...r, shown: r.n, hold: 0, running: false });

  return {
    yard: [W, H],
    alt: WORDS.alt,
    ready() { kit.top(...centre(START), 0); },
    tick() {
      kit.blocks([...FIX, ...mine].map(centre));
      if (cur?.running) { cur.shown = Math.min(cur.n, cur.shown + OPENED_PER_TICK); if (cur.shown >= cur.n && ++cur.hold > HOLD_TICKS) cur.running = false; }
    },
    chips: () => [cur ? WORDS.opened(Math.floor(cur.shown)) : WORDS.noSearch, ['', '', WORDS.style[+astar], WORDS.crates(mine.length), ''][sc]],
    grid: () => ({
      opened: cur ? cur.order.slice(0, Math.floor(cur.shown)) : [], mine, goal: GOAL,
      path: cur?.path && cur.shown >= cur.n ? cur.path : null,
      note: cur && !cur.running && !cur.path ? WORDS.none : '',
    }),
    build({ view: v, btn }) {
      view = v;
      return {
        place: 3,
        OPEN: { ...WORDS.open, sync() { sc = 0; astar = false; mine = []; cur = null; } },
        STEPS: [
          { flat: true, title: WORDS.outTitle, task: WORDS.outTask,
            controls: () => btn(WORDS.outBtn, 'run'),
            async act() { out.bfs = await run(false); },
            done: () => !!out.bfs,
            tale: () => WORDS.outTale(out.bfs),
            means: WORDS.outMeans,
            next: WORDS.outNext,
            sync() { sc = 1; mine = []; cur = null; } },
          { flat: true, title: WORDS.goalTitle, task: WORDS.goalTask,
            controls: () => kit.seg(WORDS.styleLabel, WORDS.style.map((t, i) => btn(t, i ? 'on' : 'off', { on: !!i === astar })).join('')) + btn(WORDS.searchBtn, 'run'),
            async act(a) { if (a !== 'run') { astar = a === 'on'; cur = null; return; } out[astar ? 'astar' : 'bfs'] = await run(astar); },
            done: () => !!out.astar,
            tale: () => WORDS.goalTale(out.astar, out.bfs),
            means: WORDS.goalMeans,
            next: WORDS.goalNext,
            sync() { sc = 2; astar = false; mine = []; cur = null; } },
          { flat: true, title: WORDS.blockTitle,
            task: () => WORDS.blockTask(out.mine),
            controls: () => btn(WORDS.searchBtn, 'run', { off: mine.length < MIN_MINE }) + btn(WORDS.clearBtn, 'clear'),
            async act(a) { if (a === 'clear') { mine = []; cur = null; out.mine = null; return; } out.mine = { ...await run(true), added: mine.length }; },
            tap(p) {
              const m = kit.metres(p);
              if (longer(out.mine) || m.x <= 0 || m.x >= W || m.y <= 0 || m.y >= H) return;
              const next = toggle(mine, tileAt(m));
              if (next.full) kit.float(WORDS.full);
              if (next.mine !== mine) { mine = next.mine; cur = null; out.mine = null; }
            },
            done: () => mine.length >= MIN_MINE && longer(out.mine),
            tale: () => WORDS.blockTale(out.mine),
            means: WORDS.blockMeans,
            next: WORDS.blockNext,
            sync() { sc = 3; mine = []; out.mine = null; cur = finished(EMPTY); } },
          { flat: true, title: WORDS.endTitle, done: () => true,
            tale: WORDS.endTale,
            extra: () => sheetTable(WORDS.endHead, WORDS.endRows(out.bfs, out.astar, out.mine), 1),
            means: WORDS.endMeans,
            sync() { sc = 4; cur = null; } },
        ],
        reset() { out = {}; mine = []; astar = false; cur = null; },
        auto: { 1: async () => { out.bfs = await run(false); }, 2: async () => { astar = true; out.astar = await run(true); }, 3: async () => { mine = [...GATE]; out.mine = { ...await run(true), added: mine.length }; } },
      };
    },
  };
}, { physics: false });
