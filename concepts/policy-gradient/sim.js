// Lesson 20: the explorer that keeps odds instead of numbers, the plain policy gradient rule, the seeded walks and the lines the scenes print. Pure, no DOM.
import { mulberry32 } from '../../engine/rng.js';
import { stepEnv, REWARD } from '../../games/maze/sim.js';
import { GAMMA, NAMES, run, f1, f2 } from '../../games/maze/lesson-room.js';
import { CHAMBER, START, BIG, SMALL, toward } from '../state/sim.js';

export { CHAMBER, START };
export const SEEDS = { hill: 3, one: 8, pair: [7, 5] };
export const RATE = 0.3, HILL_RATE = 0.15, CAP = 12;
export const GOLD = { big: REWARD.big, small: REWARD.small, pit: 0 };
export const TAPE = { big: 'door', pit: 'pit' };
export const LEANS = 17;

export const makeOdds = () => CHAMBER.cells.map(() => [0, 0, 0, 0]);
export const oddsAt = (theta, s) => {
  const e = theta[s].map(Math.exp), z = e.reduce((a, b) => a + b);
  return e.map(v => v / z);
};
export const oddsOf = theta => CHAMBER.cells.map((c, s) => (c === '.' ? oddsAt(theta, s) : null));

export function walk(theta, rand) {
  let s = START;
  const steps = [];
  for (let t = 0; t < CAP; t++) {
    const p = oddsAt(theta, s);
    let r = rand(), a = 0;
    while (a < 3 && r >= p[a]) r -= p[a++];
    const c = { s, a, ...stepEnv(CHAMBER, s, a) };
    steps.push(c);
    s = c.s2;
    if (c.outcome) return { steps, end: s, outcome: c.outcome, gold: GOLD[c.outcome] };
  }
  return { steps, end: s, outcome: null, gold: 0 };
}

export const worth = w => w.gold * GAMMA ** (w.steps.length - 1);

// Every move of a walk is pushed up in proportion to the gold that followed it, and the other moves on that tile are pushed down.
export function turn(theta, w) {
  w.steps.forEach(({ s, a }, t) => {
    const g = w.gold * GAMMA ** (w.steps.length - 1 - t), p = oddsAt(theta, s);
    p.forEach((pk, k) => { theta[s][k] += RATE * g * ((k === a) - pk); });
  });
}

export const makeExplorer = seed => ({ theta: makeOdds(), rand: mulberry32(seed), walks: [] });
export function learn(x) {
  const w = walk(x.theta, x.rand);
  turn(x.theta, w);
  x.walks.push(w);
  return w;
}

export const pct = p => Math.round(p * 100) + '%';
const count = (walks, outcome) => walks.filter(w => w.outcome === outcome).length;
export const reached = walks => ({ big: count(walks, 'big'), small: count(walks, 'small') });
const times = n => (n === 1 ? 'once' : `${n} times`);
const ended = w => (w.outcome === 'pit' ? 'the pit' : w.outcome ? `the ${w.outcome} chest` : 'no chest before the torch burned out');

const length = chest => run(CHAMBER, (to => s => to[s])(toward(chest)), { g: GAMMA }).steps.length;
export const ROUTE = { big: length(BIG), small: length(SMALL) };
export const routeWorth = kind => GOLD[kind] * GAMMA ** (ROUTE[kind] - 1);

// Scene 1: the bridge and the table that never ends.
export const leanAt = (leans, lean) => Math.round((lean + 1) / (2 / (leans - 1)));
export const leanValue = (leans, i) => -1 + i * 2 / (leans - 1);
export const bridgeSvg = lean => `<svg viewBox="0 0 400 130" role="img" aria-label="The explorer stands on a narrow bridge over a chasm and leans ${lean < 0 ? 'left' : lean > 0 ? 'right' : 'neither way'}." class="st-curve" data-pg="bridge"><path class="st-ground" d="M0 90h110v40H0zM290 90h110v40H290z"/><rect class="st-plank" x="100" y="86" width="200" height="8" rx="3"/><g transform="rotate(${lean * 28} 200 86)"><line x1="200" y1="86" x2="200" y2="40" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><circle class="st-gold" cx="200" cy="30" r="11"/></g></svg>`;
export const leanRows = (leans, lean) => Array.from({ length: leans }, (_, i) => `<div${i === leanAt(leans, lean) ? ' class="st-on"' : ''}><span>Lean ${f2(leanValue(leans, i))}</span><span>worth ?</span></div>`).join('');
export const leanHtml = (leans, lean) => `${bridgeSvg(lean)}<label class="st-line" for="pg-lean" data-pg="label">Lean: ${f2(lean)}</label><input id="pg-lean" type="range" min="-1" max="1" step="${2 / (leans - 1)}" value="${lean}"><div class="st-scroll" data-pg="rows">${leanRows(leans, lean)}</div>`;

// Scene 2: one tile, two moves, one habit. The habit is the chance of going right.
export const makeHill = () => ({ theta: Math.log(0.2 / 0.8), rand: mulberry32(SEEDS.hill), trail: [], last: null });
export const chance = h => 1 / (1 + Math.exp(-h.theta));
export const avgGold = p => GOLD.small + (GOLD.big - GOLD.small) * p;
export function hillStep(h) {
  const p = chance(h), right = h.rand() < p, gold = right ? GOLD.big : GOLD.small;
  h.trail.push(p);
  h.theta += HILL_RATE * gold * (right - p);
  h.last = { right, gold, from: p, to: chance(h) };
}
export function hillLine(h) {
  const l = h.last, p = chance(h);
  if (!l) return `The explorer goes right ${pct(p)} of the time, so it earns about ${f1(avgGold(p))} gold a walk.`;
  const moved = Math.round(Math.abs(l.to - l.from) * 100);
  return `The explorer went ${l.right ? 'right' : 'left'} and found ${l.gold} gold, so the habit moved ${moved < 1 ? 'less than 1 point' : moved + (moved === 1 ? ' point' : ' points')} toward ${l.right ? 'right' : 'left'}. It now goes right ${pct(p)} of the time.`;
}
export const hillTale = h => `After ${h.trail.length} walks the explorer goes right ${pct(chance(h))} of the time. Every walk pushed the habit toward the move it made. A walk to the right found ${GOLD.big} gold and pushed far. A walk to the left found ${GOLD.small} gold and pushed a little the wrong way.`;
export function hillSvg(h) {
  const X = v => 50 + v * 320, Y = g => 180 - g * (150 / GOLD.big), p = chance(h), l = h.last;
  return `<svg class="st-curve" viewBox="0 0 400 230" role="img" aria-label="A rising line of average gold. The explorer goes right ${pct(p)} of the time and earns ${f1(avgGold(p))} gold a walk on average.">
<path d="M50 180H370M50 180V20" class="st-axis"/>
<line x1="${X(0)}" y1="${Y(GOLD.small)}" x2="${X(1)}" y2="${Y(GOLD.big)}" stroke="currentColor" stroke-width="3"/>
${h.trail.map(v => `<circle cx="${X(v)}" cy="${Y(avgGold(v))}" r="4" fill="var(--gold)" opacity=".3"/>`).join('')}
${l ? `<line x1="${X(l.from)}" y1="200" x2="${X(l.to)}" y2="200" stroke="var(--gold)" stroke-width="4"/><circle cx="${X(l.to)}" cy="200" r="5" fill="var(--gold)"/>` : ''}
<circle class="st-gold st-ringed" cx="${X(p)}" cy="${Y(avgGold(p))}" r="9"/>
<g><text x="50" y="224">always left</text><text x="370" y="224" text-anchor="end">always right</text><text x="44" y="${Y(GOLD.small) + 4}" text-anchor="end">${GOLD.small}</text><text x="44" y="${Y(GOLD.big) + 4}" text-anchor="end">${GOLD.big}</text><text x="56" y="16">average gold</text></g></svg>`;
}

// Scene 3: one walk, then its turn.
export const FIRST = oddsAt(makeOdds(), START);
export const walkLine = (w, turned) => {
  if (!w) return 'All arrows are equal, so the first walk is pure chance.';
  if (!turned && w.outcome === 'pit') return 'This walk fell into the pit. This lesson counts only the gold of chests, so it was worth 0 gold. The gold arrows are the moves it used.';
  if (!turned) return `This walk reached ${ended(w)}, so it was worth ${f1(worth(w))} gold. The gold arrows are the moves it used.`;
  return w.gold ? `Every arrow on that walk grew, because the walk earned ${f1(worth(w))} gold. The other arrows on those tiles shrank.` : 'Nothing changed. A walk worth 0 gold turns the odds by 0.';
};
export const threeTale = walks => {
  const none = walks.some(w => !w.gold);
  return `${walks.length} walks, worth ${walks.map(w => f1(worth(w))).join(', ')} gold. A walk that found gold made every arrow on it thicker.${none ? ' A walk that found nothing changed nothing, so the explorer never learns that the pit is bad, only that nothing there paid.' : ''}`;
};
export const startTable = odds => [NAMES.map((n, a) => [n, pct(FIRST[a]), pct(odds[a])]), odds.indexOf(Math.max(...odds))];

// Scene 4: twenty more walks.
export const manyTale = walks => {
  const { big, small } = reached(walks);
  return `In those ${walks.length} walks the explorer reached the small chest ${times(small)} and the big chest ${times(big)}. A walk to the small chest is worth ${f1(routeWorth('small'))} gold and a walk to the big chest ${f1(routeWorth('big'))}, but every chest the explorer reaches makes the arrows on that walk thicker, so it walks there again.`;
};
export const manyTable = walks => {
  const r = reached(walks), rows = [['small', `${ROUTE.small} moves`], ['big', `${ROUTE.big} moves`]].map(([k, m]) => [`The ${k} chest, ${m}`, f1(routeWorth(k)), String(r[k])]);
  return [rows, r.big >= r.small ? 1 : 0];
};

// Scene 5: two explorers.
export const pairTale = ([a, b]) => {
  const [x, y] = [a, b].map(p => reached(p.walks));
  return `Same room, same rule, different luck. The first explorer reached the big chest ${times(x.big)} and the small chest ${times(x.small)}. The second reached the big chest ${times(y.big)} and the small chest ${times(y.small)}.`;
};

const MOVES = [[0, -1], [0, 1], [-1, 0], [1, 0]];
function arrows(x, y, odds) {
  return odds.map((p, a) => {
    const [dx, dy] = MOVES[a], len = 16 + p * 26, w = 2 + p * 16, ex = x + 50 + dx * len, ey = y + 50 + dy * len, hw = w * 0.9 + 3;
    return `<g fill="currentColor" stroke="currentColor" opacity="${(0.25 + p * 0.75).toFixed(2)}"><line x1="${x + 50 + dx * 8}" y1="${y + 50 + dy * 8}" x2="${ex}" y2="${ey}" stroke-width="${w.toFixed(1)}"/><path stroke="none" d="M${ex + dx * (hw + 2)} ${ey + dy * (hw + 2)} L${ex + dy * hw} ${ey + dx * hw} L${ex - dy * hw} ${ey - dx * hw}z"/></g>`;
  }).join('');
}
export function roomSvg(theta, label) {
  const o = oddsOf(theta);
  let out = `<svg viewBox="0 0 400 400" role="img" aria-label="${label}">`;
  CHAMBER.cells.forEach((c, s) => {
    const x = s % CHAMBER.nCols * 100, y = Math.floor(s / CHAMBER.nCols) * 100;
    out += `<rect x="${x + 3}" y="${y + 3}" width="94" height="94" rx="6" class="${c === 'P' ? 'st-pitf' : 'st-floorf'}"/>`;
    if (c === 'T' || c === 'N') out += `<rect x="${x + 50 - (c === 'T' ? 30 : 19)}" y="${y + 52 - (c === 'T' ? 22 : 14)}" width="${c === 'T' ? 60 : 38}" height="${c === 'T' ? 44 : 28}" rx="5" class="st-chestf"/>`;
    else if (c === '.') out += arrows(x, y, o[s]);
  });
  return `${out}</svg>`;
}
export const pairHtml = pair => `<div class="st-pair">${pair.map((p, i) => `<figure>${roomSvg(p.theta, `${['First', 'Second'][i]} explorer: the chamber after ${p.walks.length} walks.`)}<figcaption>${['First', 'Second'][i]} explorer</figcaption></figure>`).join('')}</div>`;

export const tapeHtml = walks => {
  const show = walks.slice(-8), more = walks.length - show.length;
  return walks.length ? `<em>Worth${more ? ` (${more} earlier)` : ''}</em>${show.map(w => `<span class="${TAPE[w.outcome] || ''}">${f1(worth(w))}</span>`).join('')}` : '';
};
