import { describe, it, expect } from 'vitest';
import { ACTIONS, DECIDE } from '../games/runner/sim.js';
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
  });

  it('with the answer cut the agent sends Run 18 times and dies in pit 1, score 9.2', () => {
    const { loop, turns } = playAll(true);
    expect(turns).toHaveLength(18);
    expect(turns.every(t => ACTIONS[t.action] === 'Run')).toBe(true);
    expect(loop.run.outcome).toBe('died');
    expect(Math.round(loop.run.score * 10) / 10).toBe(9.2);
    expect(inWords(loop)).toBe('in the pit, try over');
  });

  it('a turn runs DECIDE physics steps and pays their score change', () => {
    const loop = startLoop(false), before = loop.run.score, it = turnSteps(loop, chooseAction(loop));
    let steps = 0, r;
    while (!(r = it.next()).done) steps++;
    expect(steps).toBe(DECIDE);
    expect(r.value).toBeCloseTo(loop.run.score - before, 9);
  });

  it('turns 1, 9, 14 and 15 match the stage and write-up', () => {
    const loop = startLoop(false), seen = [];
    for (let n = 1; n <= 15; n++) {
      const t = takeTurn(loop);
      seen.push({ action: ACTIONS[t.action], reward: reward(t.reward), now: inWords(loop) });
    }
    expect(seen[0]).toEqual({ action: 'Run', reward: '+0.76', now: 'clear ahead' });
    expect(seen[8]).toMatchObject({ action: 'Run', reward: '+1.26', now: 'clear ahead' });
    expect(seen[13].now).toBe('pit 2 tiles ahead');
    expect(seen[14].action).toBe('Leap');
  });
});
