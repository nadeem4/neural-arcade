// The named shots of the record page. Each draws one beat of a lesson from the lesson's own sim, as a pure function of t (0 to 1 across the shot).
import { TRIES, GOOD, TRAIN, START, MOVES, WHAT, foundIn, f1 } from '../concepts/learning-by-reward/sim.js';
import { LEN, cutWalk, ansOf } from '../concepts/loop/sim.js';
import { STOPS } from '../worlds/temple/stops.js';
import { drawBoard, drawChips, drawRing, walkAt } from './draw.js';

const sum = steps => steps.reduce((t, x) => t + x.r, 0);
const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const need = (ok, msg) => { if (!ok) throw new Error(msg); };

const INTRO_WALK = [{ from: 9, s2: 10, a: 3 }, { from: 10, s2: 11, a: 3 }];

// One board and its chips for a list of steps walked from the start tile.
function walked(ctx, L, steps, t, { chip, lit = false, found = new Set(), night = false, arrows = false, outcome = '' }) {
  const w = walkAt(steps, t), done = steps.slice(0, w.done);
  drawBoard(ctx, L, { lit, found, night, path: done, hero: w, arrows: new Map(arrows ? done.map(s => [s.from, s.a]) : []) });
  drawChips(ctx, L, chip, f1(sum(done)), t >= 1 ? outcome : '');
  return w;
}
const withPit = (found, steps, t) => (t >= 1 && steps.at(-1).out === 'pit' ? new Set([...found, steps.at(-1).s2]) : found);

export const SHOTS = {
  'room-intro': {
    check() {},
    draw(ctx, L, t) {
      const w = walkAt(INTRO_WALK, t);
      drawBoard(ctx, L, { lit: false, found: new Set(), night: t < 0.5, path: [], hero: w, arrows: new Map() });
      drawChips(ctx, L, STOPS[0], null, '');
    },
  },
  'blind-try': {
    check: ({ try: n }) => need(whole(n, 1, TRAIN), `blind-try needs args.try, a whole number from 1 to ${TRAIN}`),
    draw(ctx, L, t, { try: n }) {
      const steps = TRIES[n - 1].steps;
      walked(ctx, L, steps, t, { chip: `Try ${n}`, found: withPit(foundIn(n - 1), steps, t), outcome: WHAT[TRIES[n - 1].out] });
    },
  },
  'tries-run': {
    check: ({ from, to }) => need(whole(from, 1, TRAIN) && whole(to, from, TRAIN), `tries-run needs args.from and args.to, whole numbers from 1 to ${TRAIN} with from not above to`),
    draw(ctx, L, t, { from, to }) {
      const at = t * (to - from + 1), k = Math.min(Math.floor(at), to - from), n = from + k, steps = TRIES[n - 1].steps, local = at - k;
      walked(ctx, L, steps, local, { chip: `Try ${n}`, found: withPit(foundIn(n - 1), steps, local), outcome: WHAT[TRIES[n - 1].out] });
    },
  },
  'learned-walk': {
    check() {},
    draw(ctx, L, t) {
      walked(ctx, L, GOOD.steps, t, { chip: `After ${TRAIN} tries`, lit: true, arrows: true, outcome: WHAT[GOOD.out] });
    },
  },
  'loop-turn': {
    ring: true,
    check: ({ turn }) => need(whole(turn, 1, LEN), `loop-turn needs args.turn, a whole number from 1 to ${LEN}`),
    draw(ctx, L, t, { turn }) {
      const st = GOOD.steps[turn - 1], before = GOOD.steps.slice(0, turn - 1), answered = Math.max(0, (t - 0.5) * 2);
      const hero = walkAt([st], answered), path = answered >= 1 ? [...before, st] : before;
      drawBoard(ctx, L, { lit: true, found: new Set(), night: false, path, hero, arrows: new Map() });
      drawChips(ctx, L, `Turn ${turn}`, f1(sum(path)), '');
      drawRing(ctx, L, { hot: t < 0.5 ? 'pick' : 'answer', pickText: `chooses ${MOVES[st.a][0]}`, answerText: answered > 0 ? ansOf(st) : 'a reward and a new situation' });
    },
  },
  'lantern-out': {
    check: ({ after }) => need([1, 2, 7].includes(after), 'lantern-out needs args.after, one of 1, 2 or 7'),
    draw(ctx, L, t, { after }) {
      const cut = cutWalk(after), w = walkAt(cut.steps, t), out = { pit: 'fell in a pit', wall: 'stuck at a wall', door: 'reached the door' }[cut.out];
      walked(ctx, L, cut.steps, t, { chip: `Lantern out after turn ${after}`, lit: true, night: w.done >= after, outcome: out });
    },
  },
};

export const LESSONS = {
  'learning-by-reward': ['room-intro', 'blind-try', 'tries-run', 'learned-walk'],
  loop: ['room-intro', 'loop-turn', 'lantern-out'],
};
