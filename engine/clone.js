// Small networks that copy a teacher: pairs of (what it saw, what it did) in, one number per output out.
import { mulberry32 } from './rng.js';
import { createActs, forward, genomeLength } from './tinynet.js';
import { trainEpoch } from './train.js';

export const makeNet = (sizes, seed) => {
  const r = mulberry32(seed);
  return { sizes, genome: Float64Array.from({ length: genomeLength(sizes) }, () => (r() - .5) * 1.2) };
};

// Trains in place, one pass over `data` ({ input, target } pairs, one pair a step) a round, and returns the loss after each round.
export const fit = (net, data, rounds, { seed, lr }) => {
  const rng = mulberry32(seed);
  return Array.from({ length: rounds }, () => trainEpoch(net.genome, net.sizes, data, { lr, batch: 1, rng }));
};

export const act = (net, input) => Array.from(forward(net.genome, net.sizes, input, createActs(net.sizes)));
