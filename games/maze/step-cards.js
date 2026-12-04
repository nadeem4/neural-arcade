// Step slideshow for the derivation lessons: one step shows at a time beside the room, with Back and Next. No DOM beyond what the lesson's stage.html holds.
import { mathHtml } from '../../assets/tracks/math.js';

const card = (kicker, title, body) => `<section class="ms-card"><p class="ms-kicker">${kicker}</p>${title && `<p class="ms-head">${title}</p>`}${body}</section>`;
export const key = text => `<p class="ms-key">${mathHtml(text)}</p>`;

export const res = text => `<p class="ms-sum">${text}</p>`;

// Rows of [label, sum, class?]; each sum is typeset.
export const table = (...rows) => `<table class="ms-table"><tbody>${rows.map(([l, m, c]) => `<tr${c ? ` class="${c}"` : ''}><th scope="row">${l}</th><td>${mathHtml(m)}</td></tr>`).join('')}</tbody></table>`;

// Rows of [sentence, sum]: the sentence, then its typeset sum on the next line.
export const sums = (...rows) => rows.map(([l, m]) => `<p>${l}<br>${mathHtml(m)}</p>`).join('');

// steps: [{ title, body(), sums?(), play?(done, live), task?, done?() }]; live(html) shows html in the card while it plays.
// A step with a task shows the task and keeps Next off until done() is true; the returned refresh() paints the current step again.
// One step shows at a time. body is the short part; sums is the working, folded behind "Show the sums" unless wide() is true.
// sync(phase) sets the room for the number of finished steps; finish() fires when the last step is reached.
// word replaces "Step" in the kicker and the now line; open is { kicker, title, body } for a card before the first step.
export function stepper({ $, st, say, busy, wide, finish }, steps, sync, { word = 'Step', open } = {}) {
  const n = steps.length;
  let phase = 0;
  const show = (k, body = '', sums) => {
    const work = $('[data-work]');
    const fold = sums ? `<details${wide() ? ' open' : ''}><summary>Show the sums</summary>${sums}</details>` : '';
    const at = body.lastIndexOf('<p class="ms-sum">');
    const full = at < 0 ? body + fold : body.slice(0, at) + fold + body.slice(at);
    work.innerHTML = k
      ? card(`${word} ${k} of ${n}`, steps[k - 1].title, full)
      : open ? card(open.kicker, open.title, open.body)
      : card('Before you start', '', `<p>This lesson has ${n} steps. Press Start to see the first one.</p>`);
    work.scrollTop = 0;
  };
  const paint = () => {
    const s = steps[phase - 1], held = s?.task && !s.done();
    show(phase, held ? `<p>${s.task}</p>` : s?.body(), held ? undefined : s?.sums?.());
    $('[data-next]').disabled = !!held;
  };
  const settle = () => {
    const s = steps[phase - 1];
    st.reset();
    paint();
    const back = $('[data-back]');
    back.disabled = !phase;
    if (back.disabled && back.matches(':focus')) $('[data-next]').focus();
    $('[data-next]').textContent = !phase ? 'Start' : phase === n ? 'Start again' : 'Next';
    $('[data-dots]').innerHTML = steps.map((_, i) => `<i${i < phase ? ' class="ms-on"' : ''}></i>`).join('');
    $('[data-count]').textContent = phase ? `${phase} of ${n}` : '';
    $('[data-now]').textContent = phase ? `${word} ${phase} of ${n}: ${s.title}` : '';
    say('');
    sync(phase);
    if (phase === n) finish();
  };
  $('[data-back]').onclick = () => { phase--; settle(); };
  $('[data-next]').onclick = () => {
    if (phase === n) { phase = 0; return settle(); }
    if (!steps[phase].play) { phase++; return settle(); }
    show(phase + 1, '');
    busy(true);
    steps[phase].play(() => { busy(false); phase++; settle(); }, html => show(phase + 1, html));
  };
  settle();
  return { refresh: paint };
}
