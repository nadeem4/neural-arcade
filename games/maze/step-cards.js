// Step slideshow for the derivation lessons: one step shows at a time beside the room, with Back and Next. No DOM beyond what the lesson's stage.html holds.
import { mathHtml } from '../../assets/tracks/math.js';

const card = (kicker, title, body) => `<section class="ms-card"><p class="ms-kicker">${kicker}</p>${title && `<p class="ms-head">${title}</p>`}${body}</section>`;
export const key = text => `<p class="ms-key">${mathHtml(text)}</p>`;

export const res = text => `<p class="ms-sum">${text}</p>`;

// Rows of [label, sum, class?]; each sum is typeset.
export const table = (...rows) => `<table class="ms-table"><tbody>${rows.map(([l, m, c]) => `<tr${c ? ` class="${c}"` : ''}><th scope="row">${l}</th><td>${mathHtml(m)}</td></tr>`).join('')}</tbody></table>`;

// Rows of [sentence, sum]: the sentence, then its typeset sum on the next line.
export const sums = (...rows) => rows.map(([l, m]) => `<p>${l}<br>${mathHtml(m)}</p>`).join('');

// steps: [{ title, body(), sums?(), play?(done, live) }]; live(html) shows html in the card while it plays.
// One step shows at a time. body is the short part; sums is the working, folded behind "Show the sums" unless wide() is true.
// sync(phase) sets the room for the number of finished steps.
export function stepper({ $, st, say, busy, wide }, steps, sync) {
  const n = steps.length;
  let phase = 0;
  const show = (k, body, sums) => {
    const work = $('[data-work]');
    const fold = sums ? `<details${wide() ? ' open' : ''}><summary>Show the sums</summary>${sums}</details>` : '';
    work.innerHTML = k
      ? card(`Step ${k} of ${n}`, steps[k - 1].title, body + fold)
      : card('Before you start', '', `<p>This lesson has ${n} steps. Press Start to see the first one.</p>`);
    work.scrollTop = 0;
    $('[data-back]').disabled = !k;
    $('[data-next]').textContent = !k ? 'Start' : k === n ? 'Start again' : 'Next';
    $('[data-dots]').innerHTML = steps.map((_, i) => `<i${i < k ? ' class="ms-on"' : ''}></i>`).join('');
    $('[data-count]').textContent = k ? `${k} of ${n}` : '';
  };
  const settle = () => { const s = steps[phase - 1]; st.reset(); show(phase, s?.body(), s?.sums?.()); say(''); sync(phase); };
  $('[data-back]').onclick = () => { phase--; settle(); };
  $('[data-next]').onclick = () => {
    if (phase === n) { phase = 0; return settle(); }
    if (!steps[phase].play) { phase++; return settle(); }
    show(phase + 1, '');
    busy(true);
    steps[phase].play(() => { busy(false); phase++; settle(); }, html => show(phase + 1, html));
  };
  settle();
}
