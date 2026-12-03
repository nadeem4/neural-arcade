// Lesson 2: the sentence the temple answers with on each turn of the learned walk. The walk is lesson 1's. No DOM.
import { MOVES, f1 } from '../learning-by-reward/sim.js';

const where = st => (st.out === 'door' ? 'The explorer is at the door, so the walk is over.'
  : st.out === 'pit' ? 'The explorer fell in a pit, so the walk is over.'
  : st.s2 === st.from ? 'A wall stopped the explorer, so it stands where it was.'
  : `The explorer now stands one tile ${MOVES[st.a][3]}.`);

export const answer = (st, blind) => `${f1(st.r)} points. ${where(st)}${blind ? ' The explorer cannot see this answer.' : ''}`;
