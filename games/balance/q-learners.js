// Two Q-learners for lessons 18 and 19: a small network and a table over sliced readings, on the cart and pole.
// They draw random numbers in a fixed order, so a seed gives the same tries every time.
import { forward, createActs, genomeLength } from '../../engine/tinynet.js';
import { gradient } from '../../engine/train.js';
import { mulberry32 } from '../../engine/rng.js';
import { newGame, step, LIMIT, START_TILT } from './sim.js';
import { sense } from './ai.js';

export const SIZES = [4, 8, 2], GAMMA = 0.97, PUSH = [-1, 1];
const HOLD = 4; // frames one decision lasts

// Reward 0 for a decision that keeps the pole up and -1 for the fall, so every value sits in the tanh range.
export function train({ seed, episodes, replay, freeze, lr = 0.2, eps0 = 0.3, mem = 10000, batch = 32, refresh = 500, onEp }) {
  const rng = mulberry32(seed), n = genomeLength(SIZES), acts = createActs(SIZES);
  const net = Float64Array.from({ length: n }, () => (rng() * 2 - 1) * 0.3);
  let frozen = net.slice(), steps = 0;
  const memory = [], lens = [];
  const q = (w, x) => Array.from(forward(w, SIZES, x, acts));
  const learn = rows => {
    const data = rows.map(t => {
      const target = q(net, t.x), next = t.done ? 0 : Math.max(...q(freeze ? frozen : net, t.x2));
      target[t.a] = t.done ? -1 : GAMMA * next;
      return { input: t.x, target };
    });
    const { grad } = gradient(net, SIZES, data);
    for (let i = 0; i < n; i++) net[i] -= lr * grad[i];
  };
  for (let ep = 0; ep < episodes; ep++) {
    const tr = [], g = newGame((rng() * 2 - 1) * START_TILT), eps = Math.max(0.02, eps0 * (1 - ep / (episodes * 0.6)));
    let done = false;
    while (!done && g.t < LIMIT) {
      const x = Array.from(sense(g)), qs = q(net, x);
      const a = rng() < eps ? (rng() < 0.5 ? 0 : 1) : qs[1] > qs[0] ? 1 : 0;
      for (let k = 0; k < HOLD && !done; k++) { done = !!step(g, PUSH[a]); tr.push(g.x, g.th); }
      const t = { x, a, x2: Array.from(sense(g)), done };
      if (replay) {
        if (memory.length < mem) memory.push(t); else memory[steps % mem] = t;
        if (memory.length >= batch) learn(Array.from({ length: batch }, () => memory[Math.floor(rng() * memory.length)]));
      } else learn([t]);
      if (++steps % refresh === 0) frozen = net.slice();
    }
    lens.push(g.t);
    onEp && onEp(ep, g.t, net, tr);
  }
  return { lens, net, steps };
}

// A table over `slices` slices of each reading. Cells live in a Map, so only cells the cart reached cost memory.
export function trainTable({ seed, episodes, slices, alpha = 0.2, eps0 = 0.3, onEp }) {
  const rng = mulberry32(seed), Q = new Map(), visits = new Map(), lens = [];
  const cell = x => x.reduce((k, v) => k * slices + Math.min(slices - 1, Math.floor(((v + 1) / 2) * slices)), 0);
  const row = k => { let r = Q.get(k); if (!r) Q.set(k, r = [0, 0]); return r; };
  for (let ep = 0; ep < episodes; ep++) {
    const tr = [], g = newGame((rng() * 2 - 1) * START_TILT), eps = Math.max(0.02, eps0 * (1 - ep / (episodes * 0.6)));
    let done = false;
    while (!done && g.t < LIMIT) {
      const k = cell(Array.from(sense(g))), qs = row(k);
      visits.set(k, (visits.get(k) ?? 0) + 1);
      const a = rng() < eps ? (rng() < 0.5 ? 0 : 1) : qs[1] > qs[0] ? 1 : qs[1] < qs[0] ? 0 : rng() < 0.5 ? 0 : 1;
      for (let i = 0; i < HOLD && !done; i++) { done = !!step(g, PUSH[a]); tr.push(g.x, g.th); }
      const target = done ? -1 : GAMMA * Math.max(...row(cell(Array.from(sense(g)))));
      qs[a] += alpha * (target - qs[a]);
    }
    lens.push(g.t);
    onEp && onEp(ep, g.t, tr);
  }
  const once = [...visits.values()].filter(v => v === 1).length;
  return { lens, cells: slices ** 4, visited: visits.size, once };
}
