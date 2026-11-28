// Lesson 1 on Coin Runner: the game's own trainer, plus the two watch streams. No DOM, so tests run it as the page does.
import { mulberry32 } from '../../engine/rng.js';
import { createTrainer, startTry, tick, PRESETS, BATCH, PITS, GROUND } from '../../games/runner/sim.js';
import { STORY_SEED } from '../../games/runner/story-data.js';

export const TARGET = 3000, TRAIN_SEED = STORY_SEED, WATCH_SEED = 7, CHART_EVERY = 20;

export function createSession() {
  const trainer = createTrainer(PRESETS.balanced.rules, TRAIN_SEED);
  const watchRng = mulberry32(WATCH_SEED), showRng = mulberry32(WATCH_SEED + 1);
  const start = rng => startTry(trainer.L, trainer.rules, rng);
  return {
    trainer,
    // Watching never touches the trainer's rng, so learning is the same on every load. Once the hero has learned, a replay is the same try again.
    watch: () => start(trainer.tries ? mulberry32(WATCH_SEED) : watchRng),
    show: () => start(showRng),
    learnBatch() {
      for (let i = 0; i < BATCH && trainer.tries < TARGET; i++) trainer.runTry();
    },
  };
}

export function finish(run) {
  while (!run.outcome) tick(run);
  return run;
}

// Means of each full block of CHART_EVERY tries, skipping the first `done` blocks.
export const meanScores = (history, done = 0) => {
  const out = [];
  for (let i = done * CHART_EVERY; i + CHART_EVERY <= history.length; i += CHART_EVERY) {
    out.push(history.slice(i, i + CHART_EVERY).reduce((s, h) => s + h.score, 0) / CHART_EVERY);
  }
  return out;
};

export const round1 = v => Math.round(v * 10) / 10;

// What a finished try says about itself: the score to one decimal and what ended it.
export function shown(run) {
  const { g } = run;
  let what = 'reached the flag', thing = null;
  if (run.outcome === 'timeout') what = 'ran out of time';
  else if (run.outcome === 'died') {
    if (g.y < GROUND - 1) {
      const pit = PITS.findIndex(([a, b]) => g.x + 0.4 >= a && g.x + 0.4 < b + 1) + 1;
      what = `fell in pit ${pit}`; thing = 'pits';
    } else { what = 'was caught by the enemy'; thing = 'enemies'; }
  }
  return { score: round1(run.score), what, thing };
}
