// The explorer's score picture for lesson 1: payout icons and the chart of every try, in the temple's colours.
export const PAY_ICONS = [
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V9a6 6 0 0 1 12 0v12z" fill="#ffcf5a"/><circle cx="14.5" cy="14" r="1.2" fill="#2a1a00"/></svg>',
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6l10 6-10 6L2 12z" fill="#000" stroke="#ff8a6b" stroke-width="1.6"/></svg>',
  '<svg viewBox="0 0 24 24" fill="#c9c0ae" aria-hidden="true"><ellipse cx="9" cy="9" rx="3" ry="4.5"/><ellipse cx="9" cy="17" rx="2.2" ry="2"/><ellipse cx="16" cy="11" rx="3" ry="4.5"/><ellipse cx="16" cy="19" rx="2.2" ry="2"/></svg>',
];
const TONE = { door: '#ffcf5a', pit: '#ff8a6b', cap: '#8a8478' };
export const VB = { w: 336, h: 150 };
export const chartInner = (tries, means, n, cur) => {
  const cx = i => 34 + i / (tries.length - 1) * (VB.w - 46), cy = v => 8 + (10 - v) / 24 * (VB.h - 26);
  return `<line x1="34" x2="${VB.w - 12}" y1="${cy(0)}" y2="${cy(0)}" stroke="rgba(255,255,255,.2)"/>
  <text x="28" y="${cy(9) + 4}" text-anchor="end">+9</text><text x="28" y="${cy(0) + 4}" text-anchor="end">0</text><text x="28" y="${cy(-10) + 4}" text-anchor="end">−10</text>
  <text x="34" y="${VB.h - 2}">Try 1</text><text x="${VB.w - 12}" y="${VB.h - 2}" text-anchor="end">Try ${tries.length}</text>
  ${tries.slice(0, n).map((t, i) => `<circle cx="${cx(i).toFixed(1)}" cy="${cy(t.score).toFixed(1)}" r="2" fill="${TONE[t.out]}" opacity=".75"/>`).join('')}
  <polyline fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" points="${means.slice(0, Math.floor(n / 10)).map((v, i) => `${cx(i * 10 + 4.5).toFixed(1)},${cy(v).toFixed(1)}`).join(' ')}"/>
  ${n ? `<line x1="${cx(cur)}" x2="${cx(cur)}" y1="4" y2="${VB.h - 16}" stroke="#fff" stroke-width="1.5"/><circle cx="${cx(cur)}" cy="${cy(tries[cur].score)}" r="5" fill="${TONE[tries[cur].out]}" stroke="#fff" stroke-width="2"/>` : ''}`;
};
