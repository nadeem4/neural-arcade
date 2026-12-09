import { worldOf } from './worlds.js';
import { flatLessons } from '../tracks/model.js';
import { nextLesson } from '../tracks/progress.js';

const live = track => flatLessons([track]).filter(l => l.status === 'live');

// What the screen shows for a set of done lessons: Continue, where the hero stands, which stops burn, how far the gold line runs. Lessons not live count in the totals, never as done, and the hero waits at the last live lesson when none is left to do.
export function mapState(done, track) {
  const world = worldOf(track);
  const { stops, stopOf } = world;
  const lessons = live(track);
  const every = flatLessons([track]);
  const nextId = nextLesson(done, track)?.id;
  const next = lessons.find(l => l.id === nextId) ?? null;
  const here = stopOf((next ?? lessons.at(-1)).n);
  const inStop = i => lessons.filter(l => stopOf(l.n) === i);
  const doneIn = stops.map((_, i) => inStop(i).filter(l => done.includes(l.id)).length);
  return {
    track,
    world,
    first: lessons[0],
    count: lessons.filter(l => done.includes(l.id)).length,
    total: every.length,
    next,
    line: !next ? world.words.again : done.some(id => lessons.some(l => l.id === id)) ? 'Continue' : world.words.begin,
    here,
    lit: stops.map((_, i) => i <= here || doneIn[i] > 0),
    done: doneIn,
    doneIds: done,
    totals: stops.map((_, i) => every.filter(l => stopOf(l.n) === i).length),
    at: world.at(here),
  };
}

export function enterLesson(stop, done, track) {
  const room = live(track).filter(l => worldOf(track).stopOf(l.n) === stop);
  return room.find(l => !done.includes(l.id)) ?? room[0];
}
