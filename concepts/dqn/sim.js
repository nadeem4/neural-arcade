// Lesson 19: the network alone, one push updated with and without the frozen copy, and the two switches, as three step cards. Pure, no DOM.
// Every number comes from the recorded runs in games/balance/lesson-runs.js.
import data from '../../games/balance/lesson-runs.js';
import { res } from '../../games/maze/step-cards.js';
import { R, rows, f1, f3, sec, liveHtml, switchHtml } from '../../games/balance/stage-view.js';

const S = data.sum;
const gap = r => Math.abs(r.q - r.target).toFixed(3);

export const NAMES = { plain: 'The network alone', mem: 'With the memory', frz: 'With the frozen copy', both: 'With the memory and the frozen copy' };
export const COLS = [];
export const HINT = 'Both switches are off. Turn one on, or press Train 300 tries.';
const PICK_HTML = switchHtml([['data-mem', 'Memory: off'], ['data-frz', 'Frozen copy: off']], () => false);
export const settingKey = (mem, frz) => (mem && frz ? 'both' : mem ? 'mem' : frz ? 'frz' : 'plain');

export const CARDS = [
  { title: 'Train the network alone', key: 'plain',
    body: () => '<p>After every push the network learns from that one push, as Q-learning did in the maze. The curve shows how many seconds each try lasted.</p>'
      + res('In this run the cart never got better. A try lasted about 0.6 seconds at the start and about 0.3 seconds at the end.'),
    sums: () => rows(['The best try lasted', `${sec(R.plain.best.len)} seconds`], ['It was try number', R.plain.best.ep], ['The last 150 tries lasted on average', `${f1(R.plain.end)} seconds`]) },
  { title: 'Update one push 50 times',
    body: () => '<p>Take one push to the right. Its target is 0.97 times the best value of the next moment, and the same network gives both numbers.</p>'
      + `<p>The value moved toward the target, and the target moved away from it. They are still ${gap(S.plain.end)} apart.</p>`
      + res(`With the frozen copy the target held still, and the value came within ${gap(S.frozen.end)} of it.`),
    sums: () => rows(['At the start the push is worth', f3(S.plain.start.q)], ['At the start the target is', f3(S.plain.start.target)], ['After 50 updates the push is worth', f3(S.plain.end.q)], ['After 50 updates the target is', f3(S.plain.end.target)])
      + '<p>Do the same 50 updates with the target read from a frozen copy of the network.</p>'
      + rows(['After 50 updates the push is worth', f3(S.frozen.end.q)], ['After 50 updates the target is', f3(S.frozen.end.target)]) },
  { title: 'Try the two fixes',
    body: () => '<p>The memory keeps the last 10,000 pushes, and each update learns from 32 of them picked at random. The frozen copy gives the targets and is refreshed once every 500 pushes.</p><p>In this run the memory alone did not help. It helps only once the target holds still.</p>' + liveHtml(PICK_HTML) },
];
