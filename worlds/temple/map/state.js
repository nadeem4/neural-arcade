import { LAYOUT } from './layout.js';
import { STOPS, stopOf } from '../stops.js';
import { flatLessons } from '../../../assets/tracks/model.js';
import { nextLesson } from '../../../assets/tracks/progress.js';

const live = track => flatLessons([track]).filter(l => l.status === 'live');

// What the screen shows for a set of done lessons: Continue, where the explorer stands, which rooms burn, how far the gold line runs.
export function mapState(done, track) {
  const lessons = live(track);
  const nextId = nextLesson(done, track)?.id;
  const next = lessons.find(l => l.id === nextId) ?? null;
  const here = next ? stopOf(next.n) : STOPS.length - 1;
  const inStop = i => lessons.filter(l => stopOf(l.n) === i);
  const doneIn = STOPS.map((_, i) => inStop(i).filter(l => done.includes(l.id)).length);
  return {
    track,
    first: lessons[0],
    count: lessons.filter(l => done.includes(l.id)).length,
    total: lessons.length,
    next,
    line: !next ? 'Walk it again' : done.some(id => lessons.some(l => l.id === id)) ? 'Continue' : 'Begin the descent',
    here,
    lit: STOPS.map((_, i) => i <= here || doneIn[i] > 0),
    done: doneIn,
    totals: STOPS.map((_, i) => inStop(i).length),
    at: LAYOUT[here].at,
  };
}

export function enterLesson(stop, done, track) {
  const room = live(track).filter(l => stopOf(l.n) === stop);
  return room.find(l => !done.includes(l.id)) ?? room[0];
}
