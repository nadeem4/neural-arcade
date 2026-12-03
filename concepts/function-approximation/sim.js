// Lesson 18: a table of 100 slices against a small network on the cart, as three step cards. Pure, no DOM.
// Every number comes from the recorded runs in games/balance/lesson-runs.js.
import data from '../../games/balance/lesson-runs.js';
import { res } from '../../games/maze/step-cards.js';
import { R, rows, f1, f3, big, liveHtml, switchHtml } from '../../games/balance/stage-view.js';

const G = data.gen;

export const NAMES = { t3: 'A table of 3 slices', t10: 'A table of 10 slices', t100: 'A table of 100 slices', both: 'A network' };
export const COLS = [['Numbers it keeps', k => (k === 'both' ? data.weights : big(2 * R[k].cells))]];
export const HINT = 'A table of 3 slices is picked. Press Train 300 tries and watch the curve.';
const PICK_HTML = switchHtml(Object.entries(NAMES).map(([k, name]) => [`data-set="${k}"`, name]), attr => attr === 'data-set="t3"');

export const CARDS = [
  { title: 'Cut the readings into a table', key: 't100',
    body: () => '<p>To use a table, cut each of the four readings into 100 slices. Every mix of four slices is one cell.</p>'
      + rows([`Cells the cart reached in ${big(data.episodes)} tries`, big(R.t100.visited)], ['Cells it reached only once', big(R.t100.once)])
      + res('Most cells it reached, it reached only once. What it learned there is never used again.'),
    sums: () => rows(['The table has', '100 \u00d7 100 \u00d7 100 \u00d7 100 = 100,000,000 cells'], ['The last 150 tries lasted on average', `${f1(R.t100.end)} seconds`]) },
  { title: 'Teach one moment, read the next',
    body: () => '<p>Now take the network. As a pretend example, teach it 20 times that a push to the right ends in a fall when the pole leans about 3 degrees. In the real cart that push helps. Then read a moment it was never taught: the pole leaning about 3.4 degrees.</p>'
      + rows(['The moment next to it, before', f3(G.before.b)], ['The moment next to it, after', f3(G.after.b)])
      + res('The moment next to it moved too. In the table of 100 slices those two moments are two cells, and the second cell would not have changed.'),
    sums: () => rows(['The taught moment, before', f3(G.before.a)], ['The taught moment, after', f3(G.after.a)]) },
  { title: 'Compare the table and the network',
    body: () => '<p>Pick how the cart keeps its values, then train it. Few slices blur different moments into one cell. Many slices leave most cells empty.</p>' + liveHtml(PICK_HTML)
      + '<p class="cs-note">The network on this card learns with two fixes that lesson 19 explains.</p>' },
];
