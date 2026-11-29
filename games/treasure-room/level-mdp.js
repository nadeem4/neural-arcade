// The icy floor: moves slip, so the best plan changes. Compare the dry and icy plans, run them on ice, and name the five MDP parts.
import { mulberry32 } from '../../engine/rng.js';
import { stateId } from '../../assets/grid.js';
import { START, SLIP, valueIteration, greedyPolicy, runPolicy, bestPathCells, adjacentToPit } from './sim.js';

export const TAGS = ['states', 'actions', 'rewards', 'slip', 'gamma'];
const pct = p => Math.round(p * 100);

export function tagNote(tag, { slip = SLIP, gamma = 0.9 } = {}) {
  return {
    states: 'States: every open tile of the room is a place the robot can be.',
    actions: 'Actions: up, down, left or right, chosen on every tile.',
    rewards: 'Rewards: -1 for every step, +10 for the treasure, -10 for the pit.',
    slip: `Slip chance: a move works ${pct(1 - 2 * slip)}% of the time and slips to each side ${pct(slip)}% of the time.`,
    gamma: `Discount: ${gamma} shrinks each later reward, so far-off ones count for less.`,
  }[tag];
}

const planFor = (room, gamma, slip) => {
  const values = valueIteration(room, { gamma, slip });
  return { values, policy: greedyPolicy(room, values, { gamma, slip }) };
};

// The AI's plan on a dry floor and on an icy one: the most likely route, its start value, and whether it passes next to the pit.
export function compareRoutes(room, gamma, slipEach) {
  const one = slip => {
    const { values, policy } = planFor(room, gamma, slip);
    const cells = bestPathCells(room, policy);
    return { policy, cells, startValue: values[stateId(room, START)], pitAdjacent: cells.some(c => adjacentToPit(room, c)) };
  };
  return { dry: one(0), icy: one(slipEach) };
}

// n seeded trips of a policy on a floor that slips slipEach to each side; the same seed gives the same trips.
export function simulateTrips(room, policy, { slipEach, n, seed }) {
  const rng = mulberry32(seed);
  let treasure = 0, pit = 0, sum = 0;
  for (let i = 0; i < n; i++) {
    const r = runPolicy(room, policy, { slip: slipEach, rng });
    if (r.outcome === 'treasure') treasure++;
    else if (r.outcome === 'pit') pit++;
    sum += r.total;
  }
  return { treasure, pit, meanTotal: sum / n };
}

// One plain sentence from the two results: fewer pit falls wins, then the higher mean score; otherwise say they matched.
export function tripsVerdict(dry, icy) {
  if (dry.pit !== icy.pit) return dry.pit > icy.pit ? 'On ice, the plan made for ice fell in the pit less.' : 'This time the dry plan fell in the pit less.';
  if (dry.meanTotal !== icy.meanTotal) return dry.meanTotal < icy.meanTotal ? 'On ice, the plan made for ice scored higher.' : 'This time the dry plan scored higher.';
  return 'This time both plans did the same.';
}
