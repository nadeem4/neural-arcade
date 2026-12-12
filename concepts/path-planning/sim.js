import { count } from '../../worlds/outpost/index.js';

export const W = 12, H = 9, MAX_MINE = 20, MIN_MINE = 3;
const id = (x, y) => y * W + x;
export const START = id(0, 4), GOAL = id(11, 4);
const ROOM = { W, H, start: START, goal: GOAL };
export const FIX = [[6, 0], [6, 1], [6, 2], [6, 5], [6, 6], [6, 7], [3, 2], [3, 4], [3, 6], [8, 5], [9, 2], [9, 6]].map(([x, y]) => id(x, y));
export const GATE = [id(6, 3), id(6, 4), id(11, 1)];

// A tile as the map metres of its middle (x right, y up), and a point in map metres as the tile under it.
export const centre = i => [i % W + .5, H - .5 - (i / W | 0)];
export const tileAt = ({ x, y }) => (H - 1 - Math.floor(y)) * W + Math.floor(x);

// Searches outward on four-way moves. With `guess` it tries first the tile whose steps so far plus its column and row count to the goal is least, and on a tie the tile that looks closer to the goal; otherwise the guess is 0.
// Returns the tiles in the order they were opened, and the way as a list of tiles (null when the goal cannot be reached).
export const search = (blocked, guess, { W: w, H: h, start, goal } = ROOM) => {
  const gx = goal % w, gy = goal / w | 0, hs = i => (guess ? Math.abs(i % w - gx) + Math.abs((i / w | 0) - gy) : 0);
  const g = new Map([[start, 0]]), from = new Map(), open = [start], order = [];
  while (open.length) {
    let b = 0;
    open.forEach((i, j) => { const f = g.get(i) + hs(i), fb = g.get(open[b]) + hs(open[b]); if (f < fb || (f === fb && hs(i) < hs(open[b]))) b = j; });
    const i = open.splice(b, 1)[0]; order.push(i);
    if (i === goal) { const path = [i]; while (from.has(path[0])) path.unshift(from.get(path[0])); return { order, n: order.length, path, len: path.length - 1 }; }
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const x = i % w + dx, y = (i / w | 0) + dy, j = y * w + x;
      if (x < 0 || y < 0 || x >= w || y >= h || blocked.has(j) || g.has(j)) continue;
      g.set(j, g.get(i) + 1); from.set(j, i); open.push(j);
    }
  }
  return { order, n: order.length, path: null, len: 0 };
};

// A tap on a tile: adds one of the player's crates, takes one away, or changes nothing; `full` is set when the tap was refused for being one crate too many.
export const toggle = (mine, i) => {
  if (mine.includes(i)) return { mine: mine.filter(m => m !== i) };
  if (FIX.includes(i) || i === START || i === GOAL) return { mine };
  if (mine.length >= MAX_MINE) return { mine, full: true };
  return { mine: [...mine, i] };
};

export const EMPTY = search(new Set(FIX), true);
const BASE = EMPTY.len;
export const longer = r => !!r?.path && r.len > BASE;

const tiles = n => count(n, 'tile'), steps = n => count(n, 'step');

export const WORDS = {
  alt: 'A grid of floor tiles seen from above, with the robot on the left, the goal on the right and crates in between',
  none: 'No way through',
  full: `You have already placed ${MAX_MINE} crates.`,
  noSearch: 'No search yet',
  opened: n => `Tiles opened: ${n}`,
  style: ['Plain outward', 'Goal first'],
  crates: n => `Your crates: ${n} of ${MAX_MINE}`,
  open: {
    story: 'Station 4: the cargo maze',
    title: 'Plan a path',
    start: 'Start',
    body: 'The robot is in a store room full of crates and must reach the goal on the other side. Before it moves, a planner has to find the way. You will watch one search work, make it cleverer, and then block its way yourself.',
    rules: [['play', 'The picture is the room seen from above. Each square is one tile.'], ['flag', 'The robot stands on the left. The goal is the gold ring on the right.'], ['alert', 'Crates are boxes on the floor. The robot cannot go through them.']],
  },
  outTitle: 'Search outward',
  outTask: 'Start the search. It spreads out from the robot one ring of tiles at a time, until it reaches the goal.',
  outBtn: 'Search outward',
  outTale: r => `The plain search opened ${tiles(r.n)} before it reached the goal. It found a way that is ${steps(r.len)} long.`,
  outMeans: 'The search has no idea where the goal is, so it spreads out evenly in every direction. It always finds a shortest way, but it wastes work on tiles that lead nowhere useful.',
  outNext: 'Press <b>Next</b>, switch <b>Search style</b> to <b>Goal first</b>, then press <b>Search</b>. Can the search find a way by opening fewer tiles?',
  goalTitle: 'Try the closer tiles first',
  goalTask: 'Switch on "Goal first", which tries tiles that look closer to the goal first. Then search the same room again and compare the number of tiles opened.',
  styleLabel: 'Search style',
  searchBtn: 'Search',
  goalTale: (a, b) => `With "Goal first" the search opened ${tiles(a.n)} instead of ${b.n}. The way it found is ${steps(a.len)} long, ${a.len === b.len ? 'the same length as before' : `against ${b.len} before`}.`,
  goalMeans: 'Each tile gets a guess of how far it is from the goal, found by counting columns and rows. Trying the best guess first skips most tiles that lead the wrong way, and the way found is still a shortest one. This search is called A star.',
  goalNext: 'Press <b>Next</b>, tap tiles to place crates, then press <b>Search</b>. What does the search do when you block its way?',
  blockTitle: 'Block the way',
  clearBtn: 'Remove my crates',
  blockTask: r => (!r ? `Tap empty tiles to place at least ${MIN_MINE} crates that block the direct way, then press Search. A tap on one of your crates takes it away. You can place up to ${MAX_MINE}.`
    : !r.path ? 'The crates wall the goal off, so there is no way through. Tap one of your crates to take it away, then search again.'
    : longer(r) ? 'Your crates forced a longer way.'
    : `The new way is still ${steps(r.len)} long, so your crates are not in the way. Put them in the gap in the middle wall, then search again.`),
  blockTale: r => `With your ${count(r.added, 'crate')}, the search opened ${tiles(r.n)} and found a new way that is ${steps(r.len)} long, instead of ${count(BASE, 'step')}.`,
  blockMeans: 'The search does not care that the room changed. It starts again from the robot and finds the new shortest way. If the crates close every way, it finds that out too, and says so.',
  blockNext: 'Press <b>Next</b> to compare the three searches. How many tiles did each one open?',
  endTitle: 'What the search did',
  endTale: 'Each search gave the same kind of answer: a shortest way, and a count of the tiles it took to find it.',
  endHead: ['Search', 'Tiles opened', 'Steps in the way'],
  endRows: (bfs, astar, mine) => [['Plain outward', bfs.n, bfs.len], ['Goal first', astar.n, astar.len], [`Goal first, with ${count(mine.added, 'new crate')}`, mine.n, mine.len]],
  endMeans: 'A planner searches outward from the start, trying first the tiles that look closest to the goal. It gives the robot a path, not yet a motion.',
};
