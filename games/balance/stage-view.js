// What the cart lessons (18 and 19) need to show the real cart in a canvas: the cart and its curve, replays of recorded tries, and the live card.
// The cart's sim and renderer stay the game's own; every number comes from the recording in lesson-runs.js, so a page trains nothing.
import D from './lesson-runs.js';
import { drawStage, layout } from './render.js';
import { readTheme } from '../../assets/theme.js';
import { stepper } from '../maze/step-cards.js';
import { finish } from '../../assets/finish.js';

export const R = D.runs;
export const sec = len => (len / 60).toFixed(1);
export const f1 = v => v.toFixed(1);
export const f3 = v => v.toFixed(3).replace('-', '−');
export const big = v => v.toLocaleString('en');

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const START = { x: 0, th: 0.05 };
let growing;

// Rows of [label, text] as plain text cells; the maze's `table` typesets every cell as a sum.
export const rows = (...r) => `<table class="ms-table"><tbody>${r.map(([l, t]) => `<tr><th scope="row">${l}</th><td>${t}</td></tr>`).join('')}</tbody></table>`;

const btn = (attr, text, pressed) => `<button class="btn" type="button" ${attr}${pressed == null ? '' : ` aria-pressed="${pressed}"`}>${text}</button>`;
export const switchHtml = (items, pressed) => `<div class="cs-sw opts">${items.map(([attr, text]) => btn(attr, text, pressed?.(attr))).join('')}</div>`;

// The cart on its rail, and the curve of how long each try lasted.
function makeStage(root) {
  const canvas = root.querySelector('.cs-room'), ctx = canvas.getContext('2d'), svg = root.querySelector('.cs-curve svg');
  let g = START, fell = false, size = { w: 0, h: 0 }, job = 0, theme = readTheme();
  const draw = () => {
    if (!size.w) return;
    ctx.clearRect(0, 0, size.w, size.h);
    drawStage(ctx, g, { lay: layout(size.w, size.h), theme, fell });
  };
  new ResizeObserver(() => {
    const dpr = devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); size = { w, h }; theme = readTheme(); draw();
  }).observe(canvas);
  return {
    reset() { job++; clearInterval(growing); },
    pose(tr) { job++; theme = readTheme(); const i = tr ? tr.length - 2 : 0; g = tr ? { x: tr[i], th: tr[i + 1] } : START; fell = false; draw(); },
    // A try longer than the recording stops where the recording stops, with the pole still up.
    play(run, done) {
      const mine = ++job, tr = run.tr, n = tr.length / 2;
      theme = readTheme();
      const end = () => { g = { x: tr[2 * n - 2], th: tr[2 * n - 1] }; fell = run.len <= n; draw(); done(); };
      if (reduce()) return end();
      let i = 0;
      const tick = () => {
        if (mine !== job || !canvas.isConnected) return;
        g = { x: tr[2 * i], th: tr[2 * i + 1] }; fell = false; draw();
        if (++i >= n) return end();
        requestAnimationFrame(tick);
      };
      tick();
    },
    // now: the points to draw in orange. old: earlier curves, drawn faint.
    curve(now, old = []) {
      const W = 300, H = 96, n = R.plain.curve.length;
      const line = pts => pts.map((v, i) => `${(22 + (i / (n - 1)) * (W - 26)).toFixed(1)},${(6 + (1 - v / 20) * (H - 22)).toFixed(1)}`).join(' ');
      svg.innerHTML = `<path class="cs-ax" d="M22 6V${H - 16}H${W - 4}"/><text x="18" y="10" text-anchor="end">20</text><text x="18" y="${H - 16}" text-anchor="end">0</text>`
        + `<text x="22" y="${H - 4}">Try 1</text><text x="${W - 4}" y="${H - 4}" text-anchor="end">Try ${big(D.episodes)}</text>`
        + old.map(p => `<polyline class="cs-old" points="${line(p)}"/>`).join('') + (now.length ? `<polyline class="cs-now" points="${line(now)}"/>` : '');
    },
  };
}

// The stage inside a lesson's `.cart-stage` root, with the helpers every cart lesson's page.js uses:
// say (the line under the stage), chips (the two labels on the cart), busy (lock the buttons while it plays), wide (a screen wide enough for the sums to start open).
function mountStage(root) {
  const $ = q => root.querySelector(q), $$ = q => root.querySelectorAll(q);
  return {
    $, $$, st: makeStage(root), finish: () => finish(root),
    say: text => { $('[data-say]').textContent = text; },
    chips: (a, b) => { $('[data-c1]').textContent = a; $('[data-c2]').textContent = b; },
    wide: () => matchMedia('(min-width: 861px)').matches,
    busy: on => $$('button').forEach(b => { b.disabled = on; }),
  };
}

function grow(st, pts, from, to, old, done) {
  if (reduce()) { st.curve(pts.slice(0, to), old); return done(); }
  let i = from;
  clearInterval(growing);
  growing = setInterval(() => { i = Math.min(to, i + 2); st.curve(pts.slice(0, i), old); if (i >= to) { clearInterval(growing); done(); } }, 30);
}

// The try a card plays for a setting: its last try if the cart held the pole by the end, else its best.
const held = key => R[key].end > 15;
export const shownTry = key => (held(key) ? R[key].last : R[key].best);
export const tryLabel = key => `${held(key) ? 'Last' : 'Luckiest'} try: ${sec(shownTry(key).len)} s`;

// A card that trains one setting: the curve grows, then the cart plays that setting's try.
const cardPlay = ({ st, chips }, names, key) => done => {
  chips(names[key], '');
  grow(st, R[key].curve, 0, R[key].curve.length, [], () => { const run = shownTry(key); chips(names[key], tryLabel(key)); st.play(run, done); });
};

export const liveHtml = pickHtml => `${pickHtml}<div class="ms-pad">${btn('data-train', 'Train 300 tries')}${btn('data-clear', 'Start over')}</div><div class="cs-scroll"><table class="ms-table cs-score" data-score></table></div>`;

// The live card: a picker, a Train button and a table that keeps the result of every setting tried.
// pick.wire($, changed) returns { key(), show() }. cols: extra table columns as [heading, key => text].
function mountLive({ $, st, say, chips, busy }, names, pick, cols, hint) {
  let shown = 0;
  const tried = {}, n = R.plain.curve.length, per = 300 / D.bucket;
  const p = pick.wire($, text => fresh(text + ' Training starts again from the beginning. Press Train 300 tries.'));
  const ghosts = () => Object.keys(tried).filter(k => k !== p.key()).map(k => R[k].curve);
  const show = () => {
    const k = p.key();
    p.show();
    $('[data-train]').disabled = shown >= n;
    st.curve(R[k].curve.slice(0, shown), ghosts());
    chips(`Tries: ${big(shown * D.bucket)}`, shown ? `Now: ${f1(R[k].curve[shown - 1])} s` : '');
    $('[data-score]').innerHTML = `<thead><tr><th scope="col">Setting</th>${cols.map(([h]) => `<th scope="col">${h}</th>`).join('')}<th scope="col">Average of the last 150 tries</th></tr></thead><tbody>`
      + Object.entries(names).map(([key, name]) => `<tr><th scope="row">${name}</th>${cols.map(([, f]) => `<td>${f(key)}</td>`).join('')}<td>${tried[key] ? f1(R[key].end) + ' seconds' : 'Not tried yet'}</td></tr>`).join('') + '</tbody>';
  };
  function fresh(text) { shown = 0; st.pose(); show(); say(text); }
  $('[data-clear]').onclick = () => fresh('Training starts again from the beginning.');
  $('[data-train]').onclick = () => {
    const k = p.key(), to = Math.min(n, shown + per);
    busy(true);
    grow(st, R[k].curve, shown, to, ghosts(), () => {
      shown = to;
      const end = shown >= n;
      if (end) tried[k] = true;
      const after = () => {
        busy(false); show();
        say(end
          ? `After ${big(D.episodes)} tries the cart holds the pole for ${f1(R[k].end)} seconds on average. Change the setting and train again to compare.`
          : `After ${big(shown * D.bucket)} tries a try lasts about ${f1(R[k].curve[shown - 1])} seconds. Keep training.`);
      };
      if (end) st.play(R[k].last, after); else after();
    });
  };
  fresh(hint);
}

// A whole cart lesson: the step cards, each keyed card replaying its setting, then the live card.
export function mountCartLesson(root, { CARDS, NAMES, COLS, HINT }, pick) {
  const ctx = mountStage(root), { st, chips } = ctx;
  const steps = CARDS.map(c => (c.key ? { ...c, play: done => cardPlay(ctx, NAMES, c.key)(done) } : c));
  stepper(ctx, steps, phase => {
    const last = steps.slice(0, phase).reverse().find(s => s.key);
    if (phase === steps.length) return mountLive(ctx, NAMES, pick, COLS, HINT);
    if (last) { const run = shownTry(last.key); st.pose(run.tr); st.curve(R[last.key].curve); chips(NAMES[last.key], tryLabel(last.key)); }
    else { st.pose(); st.curve([]); chips('Tries: 0', ''); }
  });
}
