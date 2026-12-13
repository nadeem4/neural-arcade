// The named shots of the record page. Each is a pure function of t (0 to 1 across the shot): the pose of the real temple stage (explorer, lantern, open pits) and the overlay text over it. Poses come from the lesson's own sim.
import { TRIES, GOOD, TRAIN, MOVES, PITS, DOOR, WHAT, foundIn, f1, rc } from '../concepts/learning-by-reward/sim.js';
import { LEN, cutWalk, ansOf } from '../concepts/loop/sim.js';
import { LAYOUT } from '../worlds/temple/map/layout.js';
import { roomBeat } from '../worlds/temple/map/intro.js';

const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const need = (ok, msg) => { if (!ok) throw new Error(msg); };
const sum = steps => steps.reduce((t, x) => t + x.r, 0);
const clamp = x => Math.min(1, Math.max(0, x));

const ROOM = LAYOUT[0];
const cell = s => { const [r, c] = rc(s); return [ROOM.x + c, ROOM.z + r]; };
const SETTLE = 0.6;

// A walk of sim steps ({ from, s2, a, out, r }) seen on the stage at t. A step into a pit lands in the first 60% of its time and falls in the rest. `lit` is the lantern, 0 to 1, as a function of how many steps have been walked.
function walk(steps, t, { found = new Set(), all = false, lit = () => 1 }) {
  const at = clamp(t) * steps.length, i = Math.min(Math.floor(at), steps.length - 1), f = at - i, st = steps[i];
  const [r0, c0] = rc(st.from), [r1, c1] = rc(st.s2), [, dr, dc] = MOVES[st.a], pit = st.out === 'pit' && i === steps.length - 1;
  const k = pit ? clamp(f / SETTLE) : f, fall = pit ? clamp((f - SETTLE) / (1 - SETTLE)) ** 2 : 0;
  const bump = st.s2 === st.from ? Math.sin(f * Math.PI) * 0.18 : 0;
  const r = r0 + (r1 - r0) * k + dr * bump, c = c0 + (c1 - c0) * k + dc * bump;
  const open = all ? PITS : [...new Set([...found, ...(pit && f >= SETTLE ? [st.s2] : [])])];
  return {
    done: Math.floor(at),
    scene: {
      kind: 'lesson', at: [ROOM.x + c, ROOM.z + r], door: cell(DOOR), face: [dc, dr], fall, lit: lit(at), open: open.map(cell),
      moving: t < 1 && !(pit && f >= SETTLE), clock: at * 0.45,
    },
  };
}
const withScore = (steps, w) => f1(sum(steps.slice(0, w.done)));

export const SHOTS = {
  'room-intro': {
    check() {},
    pose(t) {
      const { from, to } = roomBeat(0);
      return { scene: { kind: 'intro', ms: from + (to - from) * t }, hud: null };
    },
  },
  'blind-try': {
    check: ({ try: n }) => need(whole(n, 1, TRAIN), `blind-try needs args.try, a whole number from 1 to ${TRAIN}`),
    pose(t, { try: n }) {
      const run = TRIES[n - 1], w = walk(run.steps, t, { found: foundIn(n - 1) });
      return { scene: w.scene, hud: { chip: `Try ${n}`, score: withScore(run.steps, w), outcome: t >= 1 ? WHAT[run.out] : '' } };
    },
  },
  'tries-run': {
    check: ({ from, to }) => need(whole(from, 1, TRAIN) && whole(to, from, TRAIN), `tries-run needs args.from and args.to, whole numbers from 1 to ${TRAIN} with from not above to`),
    pose(t, { from, to }) {
      const at = t * (to - from + 1), k = Math.min(Math.floor(at), to - from), n = from + k, run = TRIES[n - 1], local = at - k;
      const w = walk(run.steps, local, { found: foundIn(n - 1) });
      return { scene: w.scene, hud: { chip: `Try ${n}`, score: withScore(run.steps, w), outcome: local >= 1 || t >= 1 ? WHAT[run.out] : '' } };
    },
  },
  'learned-walk': {
    check() {},
    pose(t) {
      const w = walk(GOOD.steps, t, { all: true });
      return { scene: w.scene, hud: { chip: `After ${TRAIN} tries`, score: withScore(GOOD.steps, w), outcome: t >= 1 ? WHAT[GOOD.out] : '' } };
    },
  },
  'loop-turn': {
    ring: true,
    check: ({ turn }) => need(whole(turn, 1, LEN), `loop-turn needs args.turn, a whole number from 1 to ${LEN}`),
    pose(t, { turn }) {
      const st = GOOD.steps[turn - 1], before = GOOD.steps.slice(0, turn - 1), answered = clamp((t - 0.5) * 2);
      const w = walk([st], answered, { all: true }), done = answered >= 1 ? [...before, st] : before;
      return {
        scene: { ...w.scene, moving: answered > 0 && answered < 1 },
        hud: { chip: `Turn ${turn}`, score: f1(sum(done)), outcome: '', ring: { hot: t < 0.5 ? 'pick' : 'answer', pickText: `chooses ${MOVES[st.a][0]}`, answerText: answered > 0 ? ansOf(st) : 'a reward and a new situation' } },
      };
    },
  },
  'lantern-out': {
    check: ({ after }) => need([1, 2, 7].includes(after), 'lantern-out needs args.after, one of 1, 2 or 7'),
    pose(t, { after }) {
      const cut = cutWalk(after), says = { pit: 'fell in a pit', wall: 'stuck at a wall', door: 'reached the door' };
      const w = walk(cut.steps, t, { all: true, lit: at => 1 - 0.97 * clamp((at - after) / 0.5) });
      return { scene: w.scene, hud: { chip: `Lantern out after turn ${after}`, score: withScore(cut.steps, w), outcome: t >= 1 ? says[cut.out] : '' } };
    },
  },
};

export const LESSONS = {
  'learning-by-reward': ['room-intro', 'blind-try', 'tries-run', 'learned-walk'],
  loop: ['room-intro', 'loop-turn', 'lantern-out'],
};
