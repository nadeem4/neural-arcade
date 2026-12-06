// Lesson 23: the explorer writes a rulebook of counts and gold from its real steps, then practises on it. The learner, the seeded walks and the lines the scenes print. No DOM; importing it loads the temple world through lesson 9's sim, which reads matchMedia.
import { mulberry32 } from '../../engine/rng.js';
import { stepEnv, STEP_CAP } from '../../games/maze/sim.js';
import { GAMMA, SIDE, SLIP, NAMES, f1, tile } from '../../games/maze/lesson-room.js';
import { ALPHA, EPS } from '../../games/maze/sampling.js';
import { ROOM, X } from '../mdp/sim.js';

export { ALPHA, EPS, GAMMA };
// walks: the first three walks end in two pits and a cap, and the chest is first reached on walk 5; tries: the first try lands on tile 27 and the 100 give 80, 10 and 10.
export const SEEDS = { walks: 21, tries: 44 };
export const PLAN = 10, PRACTICE = 100, PRACTICES = 5, SHOWN = 3;
export const END = { pit: 'ended in a pit', big: 'reached the chest', cap: 'ran out of steps' };
const RIGHT = 3;

export const realStep = (s, a, rnd) => stepEnv(ROOM, s, rnd() < SLIP ? SIDE[a][rnd() < 0.5 ? 0 : 1] : a);

export const makeLearner = () => ({ Q: Array.from({ length: ROOM.nStates }, () => [0, 0, 0, 0]), M: {}, keys: [] });
export const best = q => Math.max(...q);

// One real step on the rulebook: one more on its count and the gold of that landing written on the same line.
export function record(L, s, a, e) {
  const k = s * 4 + a;
  if (!L.M[k]) { L.M[k] = { n: 0, to: {}, out: {} }; L.keys.push(k); }
  L.M[k].n++;
  L.M[k].to[e.s2] = (L.M[k].to[e.s2] || 0) + 1;
  L.M[k].out[e.s2] = { s2: e.s2, r: e.r, done: e.done, outcome: e.outcome };
}

// The best move of a tile; ties are broken at random so no direction is favoured.
export function argmax(q, rnd) {
  const m = best(q), ties = [0, 1, 2, 3].filter(a => q[a] === m);
  return ties[Math.floor(rnd() * ties.length)];
}

// One imagined landing of move a on tile s, drawn from the counts with the gold written for it; null when the rulebook has no line for it.
export function imagine(L, s, a, rnd) {
  const m = L.M[s * 4 + a];
  if (!m) return null;
  let x = rnd() * m.n;
  for (const s2 in m.to) if ((x -= m.to[s2]) < 0) return m.out[s2];
  return m.out[Object.keys(m.to).at(-1)];
}

const learn = (L, s, a, e) => { L.Q[s][a] += ALPHA * (e.r + (e.done ? 0 : GAMMA * best(L.Q[e.s2])) - L.Q[s][a]); };

// One practice step: a line picked from the rulebook, its landing and gold imagined from it, and the update of lesson 16.
export function practise(L, rnd) {
  const k = L.keys[Math.floor(rnd() * L.keys.length)], s = k >> 2, a = k & 3;
  learn(L, s, a, imagine(L, s, a, rnd));
}

// One real walk from the start, 2 moves in 10 random. After every real step the explorer takes `plan` practice steps.
export function walk(L, rnd, plan = 0) {
  const steps = [];
  let s = ROOM.start, gold = 0, out = 'cap';
  for (let i = 0; i < STEP_CAP; i++) {
    const a = rnd() < EPS ? Math.floor(rnd() * 4) : argmax(L.Q[s], rnd), e = realStep(s, a, rnd);
    learn(L, s, a, e);
    record(L, s, a, e);
    for (let j = 0; j < plan; j++) practise(L, rnd);
    steps.push({ s, a, s2: e.s2, r: e.r, outcome: e.outcome });
    gold += e.r; s = e.s2;
    if (e.done) { out = e.outcome; break; }
  }
  return { steps, gold, out };
}

// The gold a floor tile expects when it is above zero, else null.
export const numberOf = (L, s) => (ROOM.cells[s] === '.' && best(L.Q[s]) > 0 ? best(L.Q[s]) : null);
export const numbered = L => L.Q.filter((_, s) => numberOf(L, s) != null).length;
export const FLOOR = ROOM.cells.filter(c => c === '.').length;
export const visits = (L, s) => [0, 1, 2, 3].reduce((t, a) => t + (L.M[s * 4 + a]?.n || 0), 0);

// The explorer of scenes 1 and 3 and its walks, one more at a time.
export const makeExplorer = () => ({ L: makeLearner(), rnd: mulberry32(SEEDS.walks), walks: [] });
export const goWalk = x => { const w = walk(x.L, x.rnd); x.walks.push(w); return w; };
export const found = x => x.walks.some(w => w.out === 'big');

// 100 tries of Right from the tile X, on the wet floor.
export const TRIES = 100;
export const tries = () => { const rnd = mulberry32(SEEDS.tries); return Array.from({ length: TRIES }, () => realStep(X, RIGHT, rnd)); };

export const num = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const lineOf = (L, s, a) => {
  const m = L.M[s * 4 + a];
  return Object.entries(m.to).map(([t, c]) => `${tile(+t)} for ${f1(m.out[t].r)} gold, ${c} of ${m.n}`).join('; ');
};

// Scene 1
export const oneLive = (L, walks) => {
  const w = walks.at(-1);
  return w ? `Walk ${walks.length} ${END[w.out]} after ${num(w.steps.length, 'step')}. The rulebook holds ${num(L.keys.length, 'line')}.` : 'The rulebook is empty.';
};
export const oneRows = (L, walks) => walks.at(-1).steps.slice(-SHOWN).map(c => [`${tile(c.s)}, ${NAMES[c.a]}`, lineOf(L, c.s, c.a)]);
export const oneTale = (L, walks) => `Three walks are in the rulebook: ${num(L.keys.length, 'line')} from ${walks.reduce((t, w) => t + w.steps.length, 0)} real steps. ${walks.filter(w => w.out === 'pit').length} of the three walks ended in a pit.`;

// Scene 2
export const triesLive = t => (t.length ? `The line reads: ${tile(t[0].s2)}, 1 of 1. To the rulebook, Right from ${tile(X)} always lands there.` : `The rulebook has no line for Right from ${tile(X)}.`);
export const countAt = (t, s2) => t.filter(c => c.s2 === s2).length;
export const triesTale = t => `After ${TRIES} tries the line reads: ${tile(X + 1)}, ${countAt(t, X + 1)} of ${TRIES}; ${tile(X - 6)}, ${countAt(t, X - 6)} of ${TRIES}; the pit on ${tile(X + 6)}, ${countAt(t, X + 6)} of ${TRIES}.`;

// Scene 3
export const practiceLive = (x, done) => (found(x) ? `Walk ${x.walks.length} reached the chest. ${done} practice steps so far. ${num(numbered(x.L), 'tile')} of the ${FLOOR} floor tiles ${numbered(x.L) === 1 ? 'has' : 'have'} a number above zero.` : 'The explorer has not found the chest yet.');
export const practiceTale = (before, L) => `The explorer took ${PRACTICE * PRACTICES} practice steps and no real step. The tiles with a number above zero went from ${before} to ${numbered(L)}.`;

// Scene 4: the recorded race
const total = (runs, a) => a.slice(0, 100 / runs.group).reduce((t, v) => t + v, 0) * runs.group;
export const raceTale = runs => `In walks ${runs.group + 1} to ${2 * runs.group} the ${runs.explorers} explorers that practise average ${f1(runs.ten[1])} gold a walk, and the explorers that do not average ${f1(runs.none[1])}. Over the first 100 walks that adds up to about ${Math.round(total(runs, runs.ten))} gold against ${Math.round(total(runs, runs.none))}.`;
export const raceRows = runs => [0, 1, 2, runs.ten.length - 1].map(i => [`${i * runs.group + 1} to ${(i + 1) * runs.group}`, f1(runs.none[i]), f1(runs.ten[i])]);

// shortcut: the axis is fixed at -10 to 8 gold, which fits the recorded runs; derive it from the data if a re-record leaves that range.
export function curveSvg(runs) {
  const n = runs.none.length, px = i => 40 + i * (350 / (n - 1)), lo = -10, hi = 8, py = v => 8 + (hi - v) / (hi - lo) * 100;
  const line = (d, cls) => `<polyline class="${cls}" points="${d.map((v, i) => `${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(' ')}" fill="none" stroke-linejoin="round"/>`;
  const ticks = [-8, 0, 8].map(v => `<line class="st-axis" x1="40" y1="${py(v)}" x2="390" y2="${py(v)}"/><text x="34" y="${py(v) + 4}" text-anchor="end">${f1(v)}</text>`).join('');
  return `<div class="st-crowd"><figure><svg class="st-curve" viewBox="0 0 400 130" role="img" aria-label="Average gold a walk in ${n} groups of ${runs.group} walks, over ${runs.explorers} explorers. With no practice it ends at ${f1(runs.none.at(-1))} and with ${PLAN} practice steps at ${f1(runs.ten.at(-1))}.">${ticks}${line(runs.none, 'st-line-dim')}${line(runs.ten, 'st-goldline')}<text x="40" y="126">walk 1</text><text x="390" y="126" text-anchor="end">walk ${runs.walks}</text></svg><figcaption>Average gold a walk, in groups of ${runs.group} walks, over ${runs.explorers} explorers. Grey is no practice and gold is ${PLAN} practice steps after every real step.</figcaption></figure></div>`;
}
