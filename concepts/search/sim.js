// Lesson 24: ghosts walk ahead on the explorer's rulebook from lesson 23 before a real step. The look, the choice and the lines the scenes print. No DOM; importing it loads the temple world through lesson 9's sim, which reads matchMedia.
import { sheetTable } from '../../assets/stage/stage.js';
import { mulberry32 } from '../../engine/rng.js';
import { STEP_CAP } from '../../games/maze/sim.js';
import { GAMMA, NAMES, f1, tile } from '../../games/maze/lesson-room.js';
import { ROOM, X } from '../mdp/sim.js';
import { makeLearner, walk, imagine, argmax, best, realStep, num } from '../model-based/sim.js';

// learn: the 20 walks that write the rulebook; ghosts: the draws of every look.
const SEEDS = { learn: 12, ghosts: 5 };
export const AT = X, WALKS = 20, GHOSTS = 25, LONG = 12, SHORT = 2, MOST = 12;
const TIE = 0.05;

export const trainedLearner = (seed = SEEDS.learn, walks = WALKS) => {
  const L = makeLearner(), rnd = mulberry32(seed);
  for (let i = 0; i < walks; i++) walk(L, rnd);
  return L;
};

// For every first move, `GHOSTS` ghosts walk up to `depth` steps on the rulebook, following the stored arrows after the first move, and stop where it has no line. With `leaf`, a ghost that has not ended adds the number of its last tile, discounted. A first move the rulebook has no line for is `blank`.
export function look(L, s, depth, leaf, rnd) {
  return [0, 1, 2, 3].map(a0 => {
    let sum = 0, chest = 0, pit = 0;
    const ends = {};
    for (let g = 0; g < GHOSTS; g++) {
      let at = s, a = a0, k = 1, tot = 0, open = true;
      for (let d = 0; d < depth; d++) {
        const e = imagine(L, at, a, rnd);
        if (!e) break;
        tot += k * e.r; k *= GAMMA; at = e.s2;
        if (e.done) { open = false; if (e.outcome === 'big') chest++; else pit++; break; }
        a = argmax(L.Q[at], rnd);
      }
      sum += tot + (open && leaf ? k * best(L.Q[at]) : 0);
      ends[at] = (ends[at] || 0) + 1;
    }
    return { a: a0, avg: sum / GHOSTS, chest, pit, ends, blank: !L.M[s * 4 + a0] };
  });
}
const looks = new WeakMap();
export const lookAt = (L, depth, leaf) => {
  const m = looks.get(L) ?? looks.set(L, new Map()).get(L), key = depth * 2 + leaf;
  if (!m.has(key)) m.set(key, look(L, AT, depth, leaf, mulberry32(SEEDS.ghosts)));
  return m.get(key);
};

// The moves whose ghosts earned within TIE of the best, among the moves the rulebook has a line for.
export function top(rows) {
  const known = rows.filter(r => !r.blank), m = Math.max(...known.map(r => r.avg));
  return known.filter(r => m - r.avg < TIE);
}
// The first move to take; ties are broken at random.
export function choose(rows, rnd) {
  const known = rows.filter(r => !r.blank), pool = known.length ? known : rows, m = Math.max(...pool.map(r => r.avg));
  const ties = pool.filter(r => m - r.avg < 1e-9);
  return ties[Math.floor(rnd() * ties.length)].a;
}

// One real walk from the start with no random moves, each move picked by `pick(s)`.
export function play(pick, rnd) {
  let s = ROOM.start, gold = 0;
  for (let i = 0; i < STEP_CAP; i++) {
    const e = realStep(s, pick(s), rnd);
    gold += e.r; s = e.s2;
    if (e.done) return { gold, out: e.outcome };
  }
  return { gold, out: 'cap' };
}

const tied = rows => { const n = top(rows).map(r => NAMES[r.a]); return n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`; };

// Scene 1
export const oneTale = rows => {
  const t = top(rows);
  return t.length === 1 ? `${NAMES[t[0].a]} did best: its ghosts earned ${f1(t[0].avg)} gold on average, and ${t[0].chest} of the ${GHOSTS} reached the chest.` : `${tied(rows)} tie at ${f1(t[0].avg)} gold.`;
};

// Scene 2
export const shortTale = rows => {
  const reached = rows.reduce((t, r) => t + r.chest, 0), down = rows[NAMES.indexOf('Down')], t = top(rows);
  return `${reached ? num(reached, 'ghost') : 'No ghost'} reached the chest in ${SHORT} steps. Down still shows the pit: ${down.pit} of its ${GHOSTS} ghosts fell in, and it earned ${f1(down.avg)} gold. ${tied(rows)} tie at ${f1(t[0].avg)} gold, so the look cannot choose between them.`;
};

// Scene 3
export const readTale = (depth, leaf, rows) => {
  const t = top(rows), how = `With ${num(depth, 'step')} and the number ${leaf ? 'read' : 'not read'}`;
  return t.length === 1 ? `${how}, ${NAMES[t[0].a]} is the best first move at ${f1(t[0].avg)} gold.` : `${how}, ${tied(rows)} tie at ${f1(t[0].avg)} gold, so the look cannot choose.`;
};
export const rowsTable = rows => {
  const t = top(rows);
  return sheetTable(['First move', 'Gold', 'Chest', 'Pit'], rows.map(r => (r.blank ? [NAMES[r.a], 'No line yet', '', ''] : [NAMES[r.a], f1(r.avg), `${r.chest} of ${GHOSTS}`, `${r.pit} of ${GHOSTS}`])), t.length === 1 ? t[0].a : -1);
};

// Scene 4: the recorded test
// [key, label, depth, leaf]; the arrows row has no look.
export const WAYS = [['arrows', 'Stored arrows, no look'], ['alone2', `Looks ${SHORT} steps`, SHORT, 0], ['alone8', 'Looks 8 steps', 8, 0], ['alone16', 'Looks 16 steps', 16, 0], ['read2', `Looks ${SHORT} steps and reads the number`, SHORT, 1]];
export const pickFor = (L, [, , depth, leaf], rnd) => (depth ? s => choose(look(L, s, depth, leaf, rnd), rnd) : s => argmax(L.Q[s], rnd));
const depthOf = k => WAYS.find(w => w[0] === k)[2];
export const testTale = runs => { const w = runs.ways; return `Following their stored arrows, the explorers reach the chest in ${w.arrows.chest} walks of 100. Looking ahead without the number, they reach it in ${w.alone2.chest} walks at ${num(depthOf('alone2'), 'step')}, ${w.alone8.chest} at ${num(depthOf('alone8'), 'step')} and ${w.alone16.chest} at ${num(depthOf('alone16'), 'step')}. Looking only ${num(depthOf('read2'), 'step')} and reading the number, they reach it in ${w.read2.chest}.`; };
export const testRows = runs => WAYS.map(([k, name]) => [name, f1(runs.ways[k].gold)]);
export const settledTale = runs => `When the same explorers have walked ${runs.settled.walks} times, the stored arrows earn ${f1(runs.settled.arrows)} gold a walk and the short look that reads the number earns ${f1(runs.settled.read2)}.`;
export function barsHtml(runs) {
  const rows = WAYS.map(([k, name], i) => `<text x="0" y="${i * 40 + 14}">${name}: ${runs.ways[k].chest} in 100</text><rect class="${k === 'read2' ? 'st-gold' : 'st-bar'}" x="0" y="${i * 40 + 20}" width="${runs.ways[k].chest * 3.6}" height="12" rx="3"/>`).join('');
  return `<div class="st-crowd"><figure><svg class="st-curve" viewBox="0 0 400 ${WAYS.length * 40}" role="img" aria-label="Walks in 100 that reach the chest. ${WAYS.map(([k, name]) => `${name}: ${runs.ways[k].chest}`).join('. ')}.">${rows}</svg><figcaption>Walks in 100 that reach the chest, for ${runs.explorers} explorers playing ${runs.plays} walks each. Gold is the short look that reads the number.</figcaption></figure></div>`;
}

export const keyHtml = () => `<p class="st-key">${NAMES.map((n, i) => `<span><i class="st-g${i}"></i>${n}</span>`).join('')}</p>`;
export const dotsOf = rows => rows.filter(r => !r.blank).flatMap(r => Object.entries(r.ends).map(([s, n]) => ({ s: +s, g: r.a, share: n / GHOSTS })));
