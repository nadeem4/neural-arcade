import { describe, it, expect } from 'vitest';
import { stepper } from '../games/maze/step-cards.js';

function setup(steps, wide = false, opts) {
  const focused = [];
  const els = { '[data-next]': { focus: () => focused.push('next') }, '[data-back]': { focused: false, matches() { return this.focused; } }, '[data-now]': {}, '[data-work]': { innerHTML: '' }, '[data-dots]': { innerHTML: '' }, '[data-count]': {} };
  const said = [], phases = [], busy = [], seen = [], finished = [];
  const st = { reset() {} };
  const { refresh } = stepper({ $: q => els[q], st, say: t => said.push(t), busy: b => busy.push(b), wide: () => wide, finish: () => finished.push(1) }, steps, p => { phases.push(p); seen.push(els['[data-work]'].innerHTML); }, opts);
  return { refresh, focused, now: els['[data-now]'], next: els['[data-next]'], back: els['[data-back]'], work: els['[data-work]'], dots: els['[data-dots]'], count: els['[data-count]'], said, phases, busy, seen, finished };
}
const plain = [1, 2, 3].map(i => ({ title: 'T' + i, body: () => `<p>B${i}</p>` }));
const cards = html => (html.match(/class="ms-card/g) ?? []).length;
const lit = html => (html.match(/<i class="ms-on">/g) ?? []).length;

describe('step slideshow', () => {
  it('with a scene word and an opening card, the kicker and the now line say Scene and the first card is the opening', () => {
    const s = setup(plain, false, { word: 'Scene', open: { kicker: 'The story begins', title: 'Nobody left a map', body: '<p>Dark.</p>' } });
    expect(s.work.innerHTML).toContain('The story begins');
    expect(s.work.innerHTML).toContain('Nobody left a map');
    expect(s.work.innerHTML).not.toContain('Before you start');
    s.next.onclick();
    expect(s.work.innerHTML).toContain('Scene 1 of 3');
    expect(s.now.textContent).toBe('Scene 1 of 3: T1');
  });
  it('opens on a Before you start card that names the steps and the Start button', () => {
    const s = setup(plain);
    expect(s.work.innerHTML).toContain('Before you start');
    expect(s.work.innerHTML).toContain('3 steps');
    expect(s.next.textContent).toBe('Start');
    expect(s.back.disabled).toBe(true);
    expect(s.count.textContent).toBe('');
    expect(lit(s.dots.innerHTML)).toBe(0);
    expect(s.phases).toEqual([0]);
  });
  it('Next shows exactly one step, lights its dots and reports the finished steps', () => {
    const s = setup(plain);
    s.next.onclick();
    expect(cards(s.work.innerHTML)).toBe(1);
    expect(s.work.innerHTML).toContain('Step 1 of 3');
    expect(s.work.innerHTML).toContain('T1');
    expect(s.work.innerHTML).toContain('<p>B1</p>');
    expect(s.next.textContent).toBe('Next');
    expect(s.back.disabled).toBe(false);
    expect(s.count.textContent).toBe('1 of 3');
    expect(lit(s.dots.innerHTML)).toBe(1);
    expect(s.phases.at(-1)).toBe(1);
  });
  it('after the last step the button reads Start again and pressing it returns to the intro', () => {
    const s = setup(plain);
    for (let i = 0; i < 3; i++) s.next.onclick();
    expect(s.next.textContent).toBe('Start again');
    s.next.onclick();
    expect(s.work.innerHTML).toContain('Before you start');
    expect(s.phases.at(-1)).toBe(0);
  });
  it('finishes the lesson on reaching the last step, and not before', () => {
    const s = setup(plain);
    s.next.onclick(); s.next.onclick();
    expect(s.finished).toHaveLength(0);
    s.next.onclick();
    expect(s.finished).toHaveLength(1);
    s.back.onclick();
    expect(s.finished).toHaveLength(1);
  });
  it('Back shows the earlier step and sets the room for it', () => {
    const s = setup(plain);
    s.next.onclick(); s.next.onclick();
    s.back.onclick();
    expect(s.work.innerHTML).toContain('<p>B1</p>');
    expect(s.count.textContent).toBe('1 of 3');
    expect(s.phases.at(-1)).toBe(1);
  });
  it('the sums are folded on a narrow screen and open on a wide one, and a step without sums has none', () => {
    const steps = [{ title: 'T', body: () => '<p>B</p>', sums: () => '<table>S</table>' }, { title: 'U', body: () => '<p>C</p>' }];
    const narrow = setup(steps, false), wide = setup(steps, true);
    narrow.next.onclick(); wide.next.onclick();
    expect(narrow.work.innerHTML).toMatch(/<details><summary>Show the sums<\/summary><table>S<\/table>/);
    expect(wide.work.innerHTML).toMatch(/<details open>/);
    narrow.next.onclick();
    expect(narrow.work.innerHTML).not.toContain('details');
  });
  it('a step with play locks the buttons until it is done, then shows its body', () => {
    let finish;
    const s = setup([{ title: 'Walk', body: () => '<p>B1</p>', play: done => { finish = done; } }]);
    s.next.onclick();
    expect(s.busy).toEqual([true]);
    expect(s.work.innerHTML).not.toContain('<p>B1</p>');
    finish();
    expect(s.busy).toEqual([true, false]);
    expect(s.work.innerHTML).toContain('<p>B1</p>');
  });
  it('a playing step can fill its card as it goes', () => {
    let live;
    const s = setup([{ title: 'Walk', body: () => '<p>B1</p>', play: (done, l) => { live = l; } }]);
    s.next.onclick();
    live('<p>half</p>');
    expect(s.work.innerHTML).toContain('<p>half</p>');
  });
  it('Next plays a step again after Back, and Back itself plays nothing', () => {
    let plays = 0;
    const s = setup([{ title: 'Walk', body: () => '<p>B1</p>', play: done => { plays++; done(); } }, { title: 'Two', body: () => '<p>B2</p>' }]);
    s.next.onclick(); s.next.onclick();
    s.back.onclick(); s.back.onclick();
    expect(plays).toBe(1);
    s.next.onclick();
    expect(plays).toBe(2);
  });
  it('keeps Back disabled while a step plays, even as it fills its card', () => {
    let live;
    const s = setup([{ title: 'Walk', body: () => '<p>B1</p>', play: (done, l) => { live = l; } }]);
    s.next.onclick();
    live('<p>half</p>');
    expect(s.back.disabled).toBe(true);
  });
  it('puts the sums before the result line, and at the end when there is no result line', () => {
    const steps = [{ title: 'T', body: () => '<p>B</p><p class="ms-sum">R</p>', sums: () => '<table>S</table>' }, { title: 'U', body: () => '<p>C</p>', sums: () => '<table>S</table>' }];
    const s = setup(steps);
    s.next.onclick();
    expect(s.work.innerHTML).toMatch(/<\/details><p class="ms-sum">R<\/p>/);
    s.next.onclick();
    expect(s.work.innerHTML).toMatch(/<p>C<\/p><details/);
  });
  it('moves focus to Next when Back is disabled while it has focus, and names the step in a live line', () => {
    const s = setup(plain);
    s.next.onclick();
    expect(s.now.textContent).toBe('Step 1 of 3: T1');
    s.back.focused = true;
    s.back.onclick();
    expect(s.focused).toEqual(['next']);
    expect(s.now.textContent).toBe('');
  });
  it('clears the say line on every move and runs the lesson sync after the card is drawn', () => {
    const s = setup(plain);
    s.next.onclick();
    expect(s.said.every(t => t === '')).toBe(true);
    expect(s.said).toHaveLength(2);
    expect(s.seen.at(-1)).toContain('<p>B1</p>');
  });
  it('a step with a task shows the task and keeps Next off until done() is true and refresh is called', () => {
    let ok = false;
    const s = setup([{ title: 'T', task: 'Open every chest.', done: () => ok, body: () => '<p>Done text</p>' }, ...plain]);
    s.next.onclick();
    expect(s.work.innerHTML).toContain('Open every chest.');
    expect(s.work.innerHTML).not.toContain('Done text');
    expect(s.next.disabled).toBe(true);
    ok = true;
    s.refresh();
    expect(s.work.innerHTML).toContain('Done text');
    expect(s.next.disabled).toBe(false);
  });
});
