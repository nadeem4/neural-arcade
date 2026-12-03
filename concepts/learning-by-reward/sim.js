// Lesson 1: one seeded learner on a two-tile-wide corridor. No DOM, so tests run it as the page does.
// . floor, P pit, S start, T the door
const ROWS = ['......P..', 'S..P....T'];
export const NR = 2, NC = 9, START = NC, DOOR = 2 * NC - 1, TRAIN = 200, SEED = 2444;
const CAP = 40;
export const MOVES = [['Up', -1, 0, 'up'], ['Down', 1, 0, 'down'], ['Left', 0, -1, 'to the left'], ['Right', 0, 1, 'to the right']];
export const rc = s => [Math.floor(s / NC), s % NC];
const kind = s => ROWS[Math.floor(s / NC)][s % NC];
export const PITS = [...Array(NR * NC).keys()].filter(s => kind(s) === 'P');

export function env(s, a) {
  const r = Math.floor(s / NC) + MOVES[a][1], c = s % NC + MOVES[a][2];
  const s2 = r >= 0 && r < NR && c >= 0 && c < NC ? r * NC + c : s, k = kind(s2);
  const out = k === 'T' ? 'door' : k === 'P' ? 'pit' : null;
  return { s2, r: -0.1 + (out === 'door' ? 10 : out === 'pit' ? -10 : 0), out };
}

function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function learner(seed) {
  const q = new Float32Array(NR * NC * 4), rng = mulberry32(seed);
  const top = s => Math.max(q[s * 4], q[s * 4 + 1], q[s * 4 + 2], q[s * 4 + 3]);
  const pick = (s, eps) => {
    if (rng() < eps) return Math.floor(rng() * 4);
    const ties = [0, 1, 2, 3].filter(a => q[s * 4 + a] === top(s));
    return ties[Math.floor(rng() * ties.length)];
  };
  return (eps, learn) => {
    let s = START, score = 0, out = null;
    const steps = [];
    while (!out) {
      const a = pick(s, eps), res = env(s, a);
      if (learn) q[s * 4 + a] += 0.5 * (res.r + 0.9 * (res.out ? 0 : top(res.s2)) - q[s * 4 + a]);
      steps.push({ from: s, a, ...res }); score += res.r; s = res.s2;
      out = res.out || (steps.length >= CAP ? 'cap' : null);
    }
    return { steps, score, out };
  };
}

const attempt = learner(SEED);
export const TRIES = Array.from({ length: TRAIN }, () => attempt(0.2, true));
export const GOOD = attempt(0, false);
export const MEANS = Array.from({ length: TRAIN / 10 }, (_, i) => TRIES.slice(i * 10, i * 10 + 10).reduce((t, x) => t + x.score, 0) / 10);

// The learned first move, repeated on every turn.
export const CUT = (() => {
  let s = START, score = 0, out = null;
  const steps = [];
  while (!out) {
    const res = env(s, GOOD.steps[0].a);
    steps.push({ from: s, a: GOOD.steps[0].a, ...res }); score += res.r; s = res.s2;
    out = res.out || (steps.length >= CAP ? 'cap' : null);
  }
  return { steps, score, out };
})();

export const f1 = v => (Math.abs(v) < 0.05 ? '0' : (v < 0 ? '\u2212' : '+') + Math.abs(v).toFixed(1));
export const WHAT = { pit: 'fell in a pit', door: 'reached the door', cap: 'ran out of moves' };
