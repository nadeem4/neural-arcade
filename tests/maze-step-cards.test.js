import { describe, it, expect } from 'vitest';
import { stepper } from '../games/maze/step-cards.js';

function setup(steps) {
  const next = {}, all = { hidden: false }, work = { innerHTML: '' };
  const els = { '[data-next]': next, '[data-all]': all, '[data-work]': work };
  const said = [], phases = [], busy = [];
  const st = { reset() {} };
  stepper({ $: q => els[q], st, say: t => said.push(t), busy: b => busy.push(b) }, steps, p => phases.push(p));
  return { next, all, work, said, phases, busy };
}
const plain = [1, 2, 3].map(i => ({ title: 'T' + i, body: () => `<p>B${i}</p>` }));
const cards = html => (html.match(/class="ms-card/g) ?? []).length;
const filled = html => (html.match(/<p>B\d<\/p>/g) ?? []).length;

describe('step cards', () => {
  it('start with every card empty and the first step on the orange button', () => {
    const s = setup(plain);
    expect(cards(s.work.innerHTML)).toBe(3);
    expect(filled(s.work.innerHTML)).toBe(0);
    expect(s.next.textContent).toBe('Step 1 of 3: T1');
    expect(s.said.at(-1)).toBe('Press the orange button to start.');
  });
  it('fill one card per press and name the next step', () => {
    const s = setup(plain);
    s.next.onclick();
    expect(filled(s.work.innerHTML)).toBe(1);
    expect(s.next.textContent).toBe('Step 2 of 3: T2');
    expect(s.said.at(-1)).toBe('Step 1 of 3 is done. Read its card, then press the orange button for step 2.');
    expect(s.phases.at(-1)).toBe(1);
  });
  it('after the last press the button reads Start again, and pressing it empties the cards', () => {
    const s = setup(plain);
    for (let i = 0; i < 3; i++) s.next.onclick();
    expect(s.next.textContent).toBe('Start again');
    expect(s.all.hidden).toBe(true);
    s.next.onclick();
    expect(filled(s.work.innerHTML)).toBe(0);
    expect(s.phases.at(-1)).toBe(0);
  });
  it('Show every card fills them all at once', () => {
    const s = setup(plain);
    s.all.onclick();
    expect(filled(s.work.innerHTML)).toBe(3);
    expect(s.next.textContent).toBe('Start again');
  });
  it('a step with play locks the buttons until it is done, then fills its card', () => {
    let finish;
    const s = setup([{ title: 'Walk', body: () => '<p>B1</p>', play: done => { finish = done; } }]);
    s.next.onclick();
    expect(s.busy).toEqual([true]);
    expect(filled(s.work.innerHTML)).toBe(0);
    finish();
    expect(s.busy).toEqual([true, false]);
    expect(filled(s.work.innerHTML)).toBe(1);
  });
  it('a playing step can fill its card as it goes', () => {
    let live;
    const s = setup([{ title: 'Walk', body: () => '<p>B1</p>', play: (done, l) => { live = l; } }]);
    s.next.onclick();
    live('<p>half</p>');
    expect(s.work.innerHTML).toContain('<p>half</p>');
  });
  it('runs the lesson sync after the cards are drawn and the line is said', () => {
    const seen = [];
    const next = {}, work = { innerHTML: '' }, said = [];
    const els = { '[data-next]': next, '[data-all]': { hidden: false }, '[data-work]': work };
    stepper({ $: q => els[q], st: { reset() {} }, say: t => said.push(t), busy() {} }, plain, p => seen.push([filled(work.innerHTML), said.length, p]));
    next.onclick();
    expect(seen.at(-1)).toEqual([1, 2, 1]);
  });
});
