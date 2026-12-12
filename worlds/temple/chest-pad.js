// The three chest cards of lessons 3 and 4, shown in the temple stage's result sheet. A card is a button (`data-act` is the chest's index) while its chest may be opened.
import { ICON } from '../../assets/stage/icons.js';
import { ROOMS } from './rooms.js';

const NAMES = ROOMS['chest-room'].names;

// One dot per payout on a 0 to 18 line with a gold marker at the estimate; a dashed line marks what the chest really pays.
function dotsSvg(a, real, avg) {
  const x = v => +(6 + v / 18 * 88).toFixed(1), stack = {}, tally = a.reduce((n, v) => (n[v] = (n[v] || 0) + 1, n), {}), tall = Math.max(1, ...Object.values(tally));
  // Past five of one payout the dots would merge, so the strip turns into bars of the same counts.
  const marks = tall > 5
    ? Object.entries(tally).map(([v, n]) => `<rect class="st-bar" x="${x(+v) - 1.9}" y="${(31 - n / tall * 27).toFixed(1)}" width="3.8" height="${(n / tall * 27).toFixed(1)}" rx="1"/>`).join('')
    : a.map(v => { const k = stack[v] = (stack[v] ?? -1) + 1; return `<circle cx="${x(v)}" cy="${(28 - 5.5 * k).toFixed(1)}" r="2.6"/>`; }).join('');
  const m = a.length ? x(avg(a)) : null;
  return `<svg class="st-dots" viewBox="0 0 100 40" aria-hidden="true"><line class="st-base" x1="4" x2="96" y1="32" y2="32"/>${marks}${real == null ? '' : `<line class="st-real" x1="${x(real)}" x2="${x(real)}" y1="1" y2="32"/>`}${m == null ? '' : `<path class="st-est" d="M${m - 4} 40h8l-4-6.5z"/>`}</svg>`;
}

// pays: what each chest has paid. avg, f1 and opens: the lesson's own average, one-decimal and "n opens" words. can[i]: the card is a live button. plain: only the payouts, no line. means: what each chest really pays. swatch: the colour square of lesson 4's key squares.
export function cardsHtml(pays, { avg, f1, opens, can = [], hit = -1, plain = false, means = null, swatch = false } = {}) {
  return `<div class="st-cards" data-pad aria-live="off">${NAMES.map((n, i) => {
    const a = pays[i], really = means ? [['', `Really pays ${means[i]}`]] : [];
    const lines = plain ? [['st-dim', a.length ? `Paid ${a.join(', then ')}` : 'Not opened yet']]
      : a.length ? [['st-est', `Estimate ${f1(avg(a))}`], ...really, ['st-dim', opens(a.length)]] : [['st-dim', 'Not opened yet'], ...really];
    return `<button class="st-col${i === hit ? ' st-hit' : ''}" type="button" data-act="${i}"${can[i] ? '' : ' disabled'} aria-label="${can[i] ? 'Open the' : 'The'} ${n} chest. ${lines.map(l => l[1]).join('. ')}.">`
      + `<span class="st-cn">${swatch ? `<i class="st-sw st-c${i}"></i>` : ''}${n}${can[i] ? ICON.key : ''}</span>`
      + `${plain ? '' : `${dotsSvg(a, means?.[i], avg)}<span class="st-ax" aria-hidden="true"><i>0</i><i>6</i><i>12</i><i>18</i></span>`}${lines.map(([c, l]) => `<span class="st-ln ${c}">${l}</span>`).join('')}</button>`;
  }).join('')}</div>`;
}
