// Step cards for the derivation lessons: one orange button fills one dashed card per press. No DOM beyond what the lesson's stage.html holds.
import { mathHtml } from '../../assets/tracks/math.js';

const card = (title, body, cls = '') => `<section class="ms-card${cls}"><p class="ms-head">${title}</p>${body}</section>`;

export const res = text => `<p class="ms-sum">${text}</p>`;

// Rows of [label, sum, class?]; each sum is typeset.
export const table = (...rows) => `<table class="ms-table"><tbody>${rows.map(([l, m, c]) => `<tr${c ? ` class="${c}"` : ''}><th scope="row">${l}</th><td>${mathHtml(m)}</td></tr>`).join('')}</tbody></table>`;

// Rows of [sentence, sum]: the sentence, then its typeset sum on the next line.
export const sums = (...rows) => rows.map(([l, m]) => `<p>${l}<br>${mathHtml(m)}</p>`).join('');

// steps: [{ title, body(), play?(done, live) }]; live(html) shows html in the card while it plays. sync(phase) sets the room for the number of finished steps.
export function stepper({ $, st, say, busy }, steps, sync) {
  const n = steps.length, cards = [];
  let phase = 0;
  const head = i => `Step ${i + 1} of ${n}: ${steps[i].title}`;
  const draw = () => {
    $('[data-work]').innerHTML = steps.map((_, i) => cards[i] ?? card(head(i), `<p>${i === phase ? 'Press the orange button to fill this card.' : `This card fills after step ${i}.`}</p>`, ' ms-todo')).join('');
    $('[data-next]').textContent = phase < n ? head(phase) : 'Start again';
    $('[data-all]').hidden = phase === n;
  };
  const fill = () => { cards[phase] = card(head(phase), steps[phase].body()); phase++; };
  const settle = text => { st.reset(); sync(phase); draw(); say(text); };
  const done = () => { fill(); settle(phase < n ? `Step ${phase} of ${n} is done. Read its card, then press the orange button for step ${phase + 1}.` : `All ${n} steps are done.`); };
  $('[data-next]').onclick = () => {
    if (phase === n) { phase = 0; cards.length = 0; return settle('Press the orange button to start.'); }
    if (!steps[phase].play) return done();
    busy(true);
    steps[phase].play(() => { busy(false); done(); }, html => { cards[phase] = card(head(phase), html); draw(); });
  };
  $('[data-all]').onclick = () => { while (phase < n) fill(); settle(`All ${n} cards are filled.`); };
  settle('Press the orange button to start.');
}
