import { describe, it, expect } from 'vitest';
import { TRACKS, trackById } from '../assets/tracks/index.js';
import {
  flatLessons, lessonById, lessonLabel, lessonHref, trackHref, neighbours, trackCounts,
  chipsForGame, tracksOfGame, moreGames, validateTracks,
} from '../assets/tracks/model.js';
import { GAMES, gameById } from '../assets/games.js';

const bad = edit => { const t = structuredClone(TRACKS); edit(t); return validateTracks(t, GAMES); };

describe('lesson model', () => {
  it('numbers lessons within their track and resolves the game', () => {
    const all = flatLessons();
    expect(all).toHaveLength(2 + 26 + 29);
    const ret = lessonById('return');
    expect(ret).toMatchObject({ trackId: 'reinforcement-learning', partTitle: 'A chain of decisions', partIndex: 2, n: 6, total: 26, game: 'maze' });
    expect(lessonById('reward-design')).toMatchObject({ n: 25, game: 'city' });
    expect(lessonById('pid')).toMatchObject({ partTitle: 'Feedback', partIndex: 1, n: 4, total: 29, game: 'balance', video: null });
    expect(lessonById('nope')).toBeUndefined();
  });
  it('formats labels and links', () => {
    expect(lessonLabel(lessonById('return'))).toBe('Lesson 6: Return');
    expect(lessonLabel(lessonById('return'), ', ')).toBe('Lesson 6, Return');
    expect(lessonHref(lessonById('return'), '../../')).toBe('../../concepts/return/');
    expect(trackHref('physical-ai', '../')).toBe('../physical-ai/');
  });
  it('finds live neighbours in the same track', () => {
    expect(neighbours('mdp').next.id).toBe('bellman-equation');
    expect(neighbours('sarsa').next.id).toBe('function-approximation');
    expect(neighbours('function-approximation').next.id).toBe('dqn');
    expect(neighbours('dqn').next.id).toBe('policy-gradient');
    expect(neighbours('policy-gradient').next.id).toBe('actor-critic');
    expect(neighbours('actor-critic').next.id).toBe('ppo');
    expect(neighbours('ppo').next.id).toBe('model-based');
    expect(neighbours('model-based').next.id).toBe('search');
    expect(neighbours('search').next.id).toBe('reward-design');
    expect(neighbours('reward-design').next.id).toBe('map-of-rl');
    expect(neighbours('map-of-rl').next).toBeNull();
    expect(neighbours('mdp').prev.id).toBe('value');
    expect(neighbours('learning-by-reward').prev).toBeNull();
    expect(neighbours('loop').prev.id).toBe('learning-by-reward');
    expect(neighbours('learning-from-examples').next.id).toBe('learning-by-selection');
    expect(neighbours('learning-by-selection').next).toBeNull();
  });
  it('counts lessons', () => {
    expect(trackCounts(trackById('reinforcement-learning'))).toEqual({ total: 26, live: 26, soon: 0 });
  });
  it('builds chips from live lessons only', () => {
    expect(chipsForGame('maze').map(c => c.id)).toEqual(['learning-by-reward', 'loop', 'bandit', 'exploration', 'state', 'return', 'policy', 'value', 'mdp', 'bellman-equation', 'value-iteration', 'policy-iteration', 'monte-carlo', 'td-learning', 'action-values', 'q-learning', 'sarsa', 'function-approximation', 'dqn', 'policy-gradient', 'actor-critic', 'ppo', 'model-based', 'search', 'map-of-rl']);
    expect(chipsForGame('city').map(c => c.id)).toContain('reward-design');
    expect(chipsForGame('runner').map(c => c.id)).toEqual(['state', 'policy', 'policy-gradient', 'reward-design']);
    expect(chipsForGame('maze').find(c => c.id === 'value')).toEqual({
      id: 'value', label: 'Lesson 8: Value', href: 'concepts/value/',
      says: 'The value of a tile is the return that waits for the explorer there.',
    });
    expect(chipsForGame('teach')).toEqual([{ id: 'learning-from-examples', label: 'Lesson 1: Learning from examples', href: 'concepts/learning-from-examples/', says: null }]);
    expect(chipsForGame('nothing')).toEqual([]);
  });
  it('finds tracks and lessons of a game', () => {
    expect(tracksOfGame('maze').map(t => t.id)).toEqual(['reinforcement-learning']);
    expect(tracksOfGame('racer').map(t => t.id)).toEqual(['neural-networks']);
  });
});

describe('validateTracks', () => {
  it('accepts the real config', () => {
    expect(validateTracks(TRACKS, GAMES)).toEqual([]);
  });
  const rl = t => t[1].parts[0].lessons;
  it('rejects a duplicate lesson id', () => {
    expect(bad(t => { rl(t)[0].id = 'loop'; }).join()).toMatch(/duplicate lesson id loop/);
  });
  it('rejects a duplicate track id', () => {
    expect(bad(t => { t[2].id = 'neural-networks'; }).join()).toMatch(/duplicate track id neural-networks/);
  });
  it('rejects a bad status', () => {
    expect(bad(t => { rl(t)[0].status = 'later'; }).join()).toMatch(/status/);
  });
  it('rejects a lesson with neither level nor game', () => {
    expect(bad(t => { t[0].parts[0].lessons[0].game = undefined; }).join()).toMatch(/learning-from-examples.*level or a game/);
  });
  it('rejects an unknown game', () => {
    expect(bad(t => { rl(t)[1].wild[0].game = 'ghost'; }).join()).toMatch(/unknown game ghost/);
    expect(bad(t => { t[0].parts[0].lessons[0].game = 'ghost'; }).join()).toMatch(/unknown game ghost/);
    expect(bad(t => { t[2].game = 'ghost'; }).join()).toMatch(/unknown game ghost/);
  });
  it('rejects a level that is not the lesson\'s own id', () => {
    expect(bad(t => { rl(t)[0].level = 'loop'; }).join()).toMatch(/level loop must be its own id/);
  });
  it('rejects a wild entry without says or a boolean show', () => {
    expect(bad(t => { rl(t)[1].wild[0].says = ''; }).join()).toMatch(/says/);
    expect(bad(t => { rl(t)[1].wild[0].show = 'yes'; }).join()).toMatch(/show/);
  });
  it('rejects a live lesson without a learn line or a takeaway', () => {
    expect(bad(t => { delete rl(t)[1].learn; }).join()).toMatch(/lesson loop: a live lesson needs learn/);
    expect(bad(t => { rl(t)[1].takeaway = ' '; }).join()).toMatch(/lesson loop: a live lesson needs takeaway/);
  });
  it('rejects a question that is not a string ending in a question mark', () => {
    expect(bad(t => { rl(t)[1].question = 'Who decides'; }).join()).toMatch(/lesson loop: question must end in "\?"/);
    expect(bad(t => { rl(t)[1].question = 7; }).join()).toMatch(/question/);
  });
  it('rejects needs pointing nowhere', () => {
    expect(bad(t => { t[1].needs[0].track = 'ghost'; }).join()).toMatch(/needs.*track ghost/);
    expect(bad(t => { t[1].needs[0].before = 'ghost'; }).join()).toMatch(/needs.*lesson ghost/);
  });
  it('rejects a video that is not null or an 11-character id', () => {
    expect(bad(t => { rl(t)[0].video = 'short'; }).join()).toMatch(/video/);
    expect(bad(t => { rl(t)[0].video = 'abcdefghijk'; })).toEqual([]);
  });
  it('accepts a video with a whole-second start and refuses any other start', () => {
    expect(bad(t => { rl(t)[0].video = { id: 'abcdefghijk', start: 95 }; })).toEqual([]);
    expect(bad(t => { rl(t)[0].video = { id: 'abcdefghijk', start: 0 }; })).toEqual([]);
    expect(bad(t => { rl(t)[0].video = { id: 'abcdefghijk', start: 1.5 }; }).join()).toMatch(/video/);
    expect(bad(t => { rl(t)[0].video = { id: 'abcdefghijk', start: -1 }; }).join()).toMatch(/video/);
    expect(bad(t => { rl(t)[0].video = { id: 'short', start: 5 }; }).join()).toMatch(/video/);
  });
});

describe('moreGames', () => {
  const ids = (g, max) => moreGames(gameById(g), GAMES, TRACKS, max).map(x => x.id);
  it('lists other games that share a track, newest first, at most 3', () => {
    expect(ids('city')).toEqual(['maze', 'runner', 'balance']);
    expect(ids('city')).not.toContain('city');
    expect(ids('city', 2)).toHaveLength(2);
  });
  it('tops up with the newest other games, no duplicates, never itself', () => {
    const r = ids('racer');
    expect(r).toHaveLength(3);
    expect(r[0]).toBe('teach');
    expect(r).not.toContain('racer');
    expect(new Set(r).size).toBe(3);
  });
  it('falls back to the newest other games when none share a track', () => {
    expect(ids('balance')).toEqual(['city', 'maze', 'runner']);
  });
});
