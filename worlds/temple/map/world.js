import { STOPS, stopOf } from '../stops.js';
import { LAYOUT } from './layout.js';

export const world = {
  id: 'temple',
  stops: STOPS,
  stopOf,
  at: stop => LAYOUT[stop].at,
  beat: stop => LAYOUT[stop].beat,
  words: { here: 'Your explorer is here.', back: 'Back to the temple', begin: 'Begin the descent', again: 'Walk it again' },
};
