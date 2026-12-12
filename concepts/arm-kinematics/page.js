// Lesson 11 on the outpost stage, seen from the side: the arm's two joints are turned by hand, then by a solver that finds two answers, and then asked for a bolt it cannot reach.
import { mount, fk, ik, frame, unframe, L1 } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { TOL, GOOD, FAR, DIAL_A, DIAL_B, dist, dg, rad, rounded, miss, WORDS } from './sim.js';

const HOME = Math.PI / 2, ORIGIN = { x: 0, y: 0 };

mount(document.querySelector('.st-root'), kit => {
  let A = HOME, B = 0, tA = 0, tB = 0, tw = false, bolt = { ...GOOD }, sol = null, sc = 0, ev = [], from = 0, view;
  const mine = () => ev.slice(from), got = k => mine().findLast(e => e.k === k);
  const open = (s, at = GOOD) => { sc = s; A = HOME; B = 0; tw = false; bolt = { ...at }; sol = null; from = ev.length; };
  const pose = async (a, b) => { tA = a; tB = b; tw = true; while (tw) await view.wait(50); };
  const grab = () => {
    const d = dist(fk(A, B), bolt);
    if (d <= TOL) ev.push({ k: 'grab', a: A, b: B, d });
    else { ev.push({ k: 'try', d }); kit.float(WORDS.away(d)); }
  };
  const solve = async () => {
    const r = ik(bolt);
    if (!r) { ev.push({ k: 'miss', ...miss(bolt) }); kit.float(WORDS.noAnswer); return pose(Math.atan2(bolt.y, bolt.x), 0); }
    sol = r;
    if (sc === 3) { ev.push({ k: 'back', d: dist(bolt, ORIGIN) }); await pose(r.up.a, r.up.b); }
  };

  return {
    alt: WORDS.alt,
    ready() {},
    tick() {
      if (!tw) return;
      A += (tA - A) * .12; B += (tB - B) * .12;
      if (Math.abs(tA - A) + Math.abs(tB - B) < .004) { A = tA; B = tB; tw = false; }
    },
    chips: () => [WORDS.chipHand(fk(A, B)), WORDS.chipFrom(dist(fk(A, B), bolt))],
    arm: () => ({
      a: A, b: B, bolt: { ...bolt, tol: TOL }, ghost: sol ? [sol.up, sol.down] : null,
      labels: sol ? [sol.up, sol.down].map((q, i) => ({ text: WORDS.elbow[i], x: L1 * Math.cos(q.a), y: L1 * Math.sin(q.a), dy: i ? 20 : -12 })) : [],
    }),
    build({ view: v, btn }) {
      view = v;
      const solver = () => btn(WORDS.solveBtn, 'solve');
      return {
        place: 3,
        OPEN: { ...WORDS.open, sync() { ev = []; open(0); } },
        STEPS: [
          { flat: true, title: WORDS.turnTitle, task: () => WORDS.turnTask(got('try')),
            live: () => kit.dial('a', WORDS.label('a', A, B), DIAL_A.min, DIAL_A.max, 1, dg(A)) + kit.dial('b', WORDS.label('b', A, B), DIAL_B.min, DIAL_B.max, 1, dg(B)),
            input(el) { tw = false; if (el.id === 'a') A = rad(+el.value); else B = rad(+el.value); el.previousElementSibling.textContent = WORDS.label(el.id, A, B); },
            controls: () => btn(WORDS.grabBtn, 'grab'), act: grab,
            done: () => !!got('grab'),
            tale: () => WORDS.fkTale(got('grab')),
            means: WORDS.fkMeans,
            next: WORDS.fkNext,
            sync() { open(1); } },
          { flat: true, title: WORDS.solveTitle, task: () => WORDS.solveTask(sol),
            controls: () => (sol ? WORDS.showBtn.map((t, i) => btn(t, ['up', 'down'][i])).join('') : solver()),
            async act(a) { if (a === 'solve') return solve(); await pose(sol[a].a, sol[a].b); ev.push({ k: a }); },
            done: () => !!(got('up') && got('down')),
            tale: () => WORDS.solveTale(sol, bolt),
            means: WORDS.solveMeans,
            next: WORDS.solveNext,
            sync() { open(2); } },
          { flat: true, title: WORDS.outTitle, task: () => WORDS.outTask(!!got('miss'), bolt),
            controls: solver, act: solve,
            tap(p) {
              if (!got('miss')) return;
              const q = unframe(frame(kit.area()), p);
              if (ik(q)) { bolt = q; sol = null; } else kit.float(WORDS.outOf);
            },
            done: () => !!got('back'),
            tale: () => WORDS.outTale(got('miss'), got('back')),
            means: WORDS.outMeans,
            next: WORDS.outNext,
            sync() { open(3, FAR); } },
          { flat: true, title: WORDS.bothTitle, done: () => true,
            tale: WORDS.bothTale,
            extra: () => sheetTable(WORDS.bothHead, WORDS.bothRows(ev.findLast(e => e.k === 'grab'), ev.findLast(e => e.k === 'miss')), 1),
            means: WORDS.bothMeans,
            sync() { open(4); } },
        ],
        reset() { ev = []; open(0); },
        auto: {
          1: async () => { const q = rounded(ik(GOOD).up); A = q.a; B = q.b; grab(); },
          2: async () => { if (!sol) return solve(); for (const k of ['up', 'down']) { await pose(sol[k].a, sol[k].b); ev.push({ k }); } },
          3: async () => { if (got('miss')) bolt = { ...GOOD }; return solve(); },
        },
      };
    },
  };
}, { physics: false });
