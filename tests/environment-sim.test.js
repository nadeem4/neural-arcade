import { describe, it, expect } from 'vitest';
import { CARDS, CAP, GUSTS, ALL, rollout, control, randomPolicy, phrase, scores, lasted, WORDS } from '../concepts/environment/sim.js';

const without = c => ({ ...ALL, [c]: false });
const allCombos = () => Array.from({ length: 32 }, (_, m) => Object.fromEntries(CARDS.map((c, i) => [c, !!(m >> i & 1)])));
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

describe('lesson 17, each missing card', () => {
  it('without reset, try 2 starts at the lean try 1 ended on, which the sentence prints', () => {
    for (const cards of [{}, without('reset')]) {
      const r = rollout(cards, control, 3);
      expect(r.res[1].start).toBe(r.rec[r.res[0].steps * 2 - 1].th);
      expect(phrase('reset', r)).toBe(`try 2 began leaning ${Math.round(Math.abs(r.res[1].start) * 180 / Math.PI)} degrees, left over from try 1`);
    }
    expect(Math.abs(rollout({}, control, 3).res[1].start)).toBe(1.5);
  });

  it('without reset the starts are all 0 and with it every start is a small lean under 2.9 degrees', () => {
    expect(rollout({ ...ALL, reset: false }, control, 3).res[0].start).toBe(0);
    const starts = rollout(ALL, control, 20).res.map(t => Math.abs(t.start));
    expect(Math.max(...starts)).toBeLessThan(.05);
    expect(new Set(starts).size).toBe(20);
  });

  it('without observation the robot is upright for under 2 seconds a try, whatever the other cards', () => {
    for (const cards of allCombos().filter(c => !c.observation)) {
      const r = rollout(cards, control, 3);
      expect(mean(r.res.map(t => t.up)) * .02, JSON.stringify(cards)).toBeLessThan(2);
    }
  });

  it('without action the controller changes nothing: the same ticks as a controller that always sends 0', () => {
    expect(rollout(without('action'), control, 3).rec).toEqual(rollout(ALL, () => 0, 3).rec);
    expect(rollout(ALL, control, 3).rec).not.toEqual(rollout(ALL, () => 0, 3).rec);
  });

  it('without reward every score is 0, and with it a score is the steps upright', () => {
    expect(scores(rollout(without('reward'), control, 3))).toEqual([0, 0, 0]);
    const r = rollout(ALL, control, 3);
    expect(scores(r)).toEqual(r.res.map(t => t.up));
  });

  it('without done try 1 runs past 250 steps, and the seconds on the floor are the steps it counted not upright', () => {
    for (const cards of allCombos().filter(c => !c.done)) {
      const t = rollout(cards, control, 3).res[0];
      expect(t.steps, JSON.stringify(cards)).toBeGreaterThan(CAP);
      expect(t.steps - t.up).toBeGreaterThan(0);
    }
    const r = rollout(without('done'), control, 3);
    expect(phrase('done', r)).toBe('try 1 had not ended after 10.0 seconds, 8.6 of them with the robot on the floor');
    expect(Math.max(...rollout(ALL, control, 3).res.map(t => t.steps))).toBeLessThanOrEqual(CAP);
  });
});

describe('lesson 17, the learners', () => {
  it('a random learner is upright for under 3 seconds at every strength on the dial', () => {
    for (let s = 1; s <= 8; s++) expect(Math.max(...rollout(ALL, randomPolicy(s), 20).res.map(t => t.up)) * .02, `strength ${s}`).toBeLessThan(3);
  });

  it('the controller averages more than the random learner at strengths 4 and 8, and 10 of its 20 tries last all 250 steps', () => {
    const ctl = rollout(ALL, control, 20), rand = [4, 8].map(s => rollout(ALL, randomPolicy(s), 20));
    for (const r of rand) expect(mean(scores(ctl))).toBeGreaterThan(mean(scores(r)));
    expect(lasted(ctl)).toBe(10);
    expect(WORDS.ctlTale(ctl, rand)).toContain('10 of the 20 tries lasted the full 250 steps');
  });

  it('every try that fell had a stronger gust than every try that stayed up, and the sentence names both limits', () => {
    const ctl = rollout(ALL, control, 20), fell = GUSTS.filter((_, i) => ctl.res[i].score < CAP), up = GUSTS.filter((_, i) => ctl.res[i].score >= CAP);
    expect(Math.min(...fell)).toBeGreaterThan(Math.max(...up));
    expect(WORDS.ctlTale(ctl, [ctl])).toContain('Every try that fell had a gust of at least 128 newtons, and every try that stayed up had one of at most 119.');
  });
});

describe('lesson 17, a fall', () => {
  it('a try that falls is held lying at 1.5 radians, not past it', () => {
    const r = rollout(without('action'), control, 1);
    expect(Math.abs(r.rec.at(-1).th)).toBe(1.5);
  });
});
