import { describe, it, expect } from 'vitest';
import { DECIDE, PRESETS, ACTIONS, startTry, tickHuman } from '../games/runner/sim.js';
import { startLoop, chooseAction, turnSteps, inWords, reward } from '../concepts/loop/sim.js';

const takeTurn = loop => {
  const action = chooseAction(loop), it = turnSteps(loop, action);
  let r;
  while (!(r = it.next()).done);
  return { action, reward: r.value };
};

const playAll = cut => {
  const loop = startLoop(cut), turns = [];
  while (!loop.run.outcome) turns.push(takeTurn(loop));
  return { loop, turns };
};

describe('the loop on Coin Runner', () => {
  it('with the answer the rule finishes the level in 56 turns, score 73.3, 5 coins', () => {
    const { loop, turns } = playAll(false);
    expect(turns).toHaveLength(56);
    expect(loop.run.outcome).toBe('finished');
    expect(Math.round(loop.run.score * 10) / 10).toBe(73.3);
    expect(loop.run.coins).toBe(5);
    expect(turns.some(t => t.action === 2)).toBe(true);
  });

  it('with the answer cut the agent sends Run 18 times and dies in pit 1, score 9.2', () => {
    const { loop, turns } = playAll(true);
    expect(turns).toHaveLength(18);
    expect(turns.every(t => ACTIONS[t.action] === 'Run')).toBe(true);
    expect(loop.run.outcome).toBe('died');
    expect(Math.round(loop.run.score * 10) / 10).toBe(9.2);
    expect(inWords(loop)).toBe('in the pit, try over');
  });

  it('each turn reward is the score change of 7 physics steps', () => {
    const { turns } = playAll(false);
    const run = startTry(null, PRESETS.balanced.rules, null);
    for (const t of turns.slice(0, 20)) {
      const before = run.score;
      for (let i = 0; i < DECIDE && !run.outcome; i++) tickHuman(run, t.action);
      expect(t.reward).toBeCloseTo(run.score - before, 9);
    }
  });

  it('turn 1 is Run for +0.76 and clear ahead', () => {
    const loop = startLoop(false), t = takeTurn(loop);
    expect(ACTIONS[t.action]).toBe('Run');
    expect(reward(t.reward)).toBe('+0.76');
    expect(inWords(loop)).toBe('clear ahead');
  });

  it('the answer puts a pit two tiles ahead into words, and the next action is Leap', () => {
    const loop = startLoop(false);
    let t;
    do t = takeTurn(loop); while (inWords(loop) !== 'pit 2 tiles ahead');
    expect(ACTIONS[takeTurn(loop).action]).toBe('Leap');
  });
});
