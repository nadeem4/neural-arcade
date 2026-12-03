// What a maze lesson page needs to show the real room in a canvas: art, the walk, tile labels and shading, taps, and the page's own lines.
// The sim and renderer stay the game's own.
import { drawMaze, isoLayout, screenDir, turnCell, loadArt, lightOf } from './render.js';
import { f1 } from './lesson-room.js';
import { finish } from '../../assets/finish.js';

const ART_URL = new URL('./art/', import.meta.url).href;
const THEME = { tray: '#07080f', body: '"Schibsted Grotesk", system-ui, sans-serif' };
const BEAT = 15; // frames per move
// The pad button each arrow key presses: its data-a, as the stage.html pads number the actions.
const arrowAction = key => ({ ArrowUp: 0, ArrowDown: 1, ArrowLeft: 2, ArrowRight: 3 })[key];

// The forced reflow between remove and add is what restarts the animation.
const replay = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

// The tile arrow of render.js, in the room's own angle, for a move button.
export function arrowSvg(a) {
  const [dr, dc] = screenDir(a), pr = -dc, pc = dr;
  const pts = [[-0.2, 0.06], [0.04, 0.06], [0.04, 0.15], [0.24, 0], [0.04, -0.15], [0.04, -0.06], [-0.2, -0.06]]
    .map(([u, v]) => { const r = dr * u + pr * v, c = dc * u + pc * v; return `${((c - r) * 40).toFixed(1)},${((c + r) * 20).toFixed(1)}`; });
  return `<svg viewBox="-14 -9 28 18" width="28" height="18" aria-hidden="true"><polygon points="${pts.join(' ')}" fill="currentColor"/></svg>`;
}

// `st.walk(steps, done)` plays steps (from run()) one move at a time; `st.label(s)` and `st.shade(s)` return a tile's text and darkness (or null / 0);
// `st.policy` is the arrow per tile; `st.onStep(c)` fires as each step lands; `st.onTile(s)` fires on a tap.
function makeStage(canvas, map) {
  const ctx = canvas.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const st = { s: map.start, policy: null, label: null, shade: null, onStep: null, onTile: null };
  let art = null, queue = [], t = 0, then = null, pose = {}, size = { w: 0, h: 0 };
  const land = c => {
    st.s = c.s2; pose = { action: c.a, outcome: c.outcome, e: 0.4 };
    if (c.outcome === 'big' || c.outcome === 'small') replay(canvas.parentElement, 'ms-win');
    st.onStep?.(c);
  };
  const finish = () => { const f = then; then = null; f?.(); };
  st.reset = () => { st.s = map.start; queue = []; then = null; pose = {}; };
  st.walk = (steps, done) => {
    then = done;
    if (reduce) { steps.forEach(land); return finish(); }
    queue = steps.slice(); t = 0;
    if (!queue.length) finish();
  };
  const frame = () => {
    if (!canvas.isConnected) return;
    const { w, h } = size;
    if (w && art) {
      let explorer = pose, robot = st.s;
      const c = queue[0];
      if (c) {
        t++;
        if (c.s2 === c.from) explorer = { action: c.a }; else { explorer = { from: c.from, action: c.a, k: Math.min(1, t / BEAT) }; robot = c.s2; }
        if (t >= BEAT) { queue.shift(); t = 0; land(c); if (!queue.length) finish(); }
      }
      drawMaze(ctx, THEME, { map, policy: st.policy, robot, explorer, art, w, h });
      const { th, P, centre } = isoLayout(map, w, h);
      for (let s = 0; s < map.nStates; s++) {
        const dim = st.shade ? st.shade(s) : 0;
        if (dim > 0) {
          const { r, c: col } = turnCell(map, s);
          ctx.beginPath();
          [[0, 0], [0, 1], [1, 1], [1, 0]].forEach(([a, b], i) => { const [x, y] = P(r + a, col + b); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
          ctx.closePath(); ctx.fillStyle = `rgba(7,8,15,${dim})`; ctx.fill();
        }
      }
      ctx.font = '700 13px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,12,4,.9)'; ctx.fillStyle = '#fff0d2';
      for (let s = 0; s < map.nStates; s++) {
        const text = st.label && s !== robot ? st.label(s) : null;
        if (text != null) { const [x, y] = centre(s); ctx.strokeText(text, x, y + th * 0.28); ctx.fillText(text, x, y + th * 0.28); }
      }
    }
    requestAnimationFrame(frame);
  };
  canvas.onclick = e => {
    if (!st.onTile) return;
    const box = canvas.getBoundingClientRect(), { centre } = isoLayout(map, size.w, size.h);
    let best = 0, bd = Infinity;
    for (let s = 0; s < map.nStates; s++) { const [x, y] = centre(s), d = Math.hypot(x - (e.clientX - box.left), y - (e.clientY - box.top)); if (d < bd) { bd = d; best = s; } }
    st.onTile(best);
  };
  new ResizeObserver(() => {
    const dpr = devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); size = { w, h };
  }).observe(canvas);
  loadArt(ART_URL).then(a => { art = a; });
  requestAnimationFrame(frame);
  return st;
}

// Plays one walk with `onStep` firing as each step lands, then clears it.
export const walk = (st, steps, done, onStep = null) => { st.onStep = onStep; st.walk(steps, () => { st.onStep = null; done(); }); };

// Labels each floor tile with its value from `get()` (hidden under 0.05) and shades it by that value.
export function valueRoom(st, map, get) {
  st.label = s => (map.cells[s] === '.' && Math.abs(get()[s]) >= 0.05 ? f1(get()[s]) : null);
  st.shade = s => (map.cells[s] === '.' ? 0.66 * (1 - lightOf(Math.max(0, get()[s]))) : 0);
}

// The stage inside a lesson's `.maze-stage` root, with the helpers every lesson's page.js uses:
// make builds the stage from the canvas and map, for a lesson that draws its own room.
// finish (the lesson is done), say (the line under the room, fading in when its text changes), chips (the two labels on the room), result (a finished try, once), busy (lock the buttons while it walks), wide (a screen wide enough for the sums to start open).
export function mountStage(root, map, make = makeStage) {
  const $ = q => root.querySelector(q), $$ = q => root.querySelectorAll(q), tries = [];
  const pad = $('.ms-pad');
  if ($('[data-a]')) {
    pad.insertAdjacentHTML('beforebegin', '<p class="ms-keys">You can also use the arrow keys.</p>');
    root.addEventListener('keydown', e => {
      const a = arrowAction(e.key), btn = a === undefined ? null : $(`[data-a="${a}"]`);
      if (!btn || btn.disabled) return;
      e.preventDefault();
      btn.click();
    });
  }
  return {
    finish: () => finish(root),
    $, $$, st: make($('.ms-room'), map),
    say: text => {
      const line = $('[data-say]');
      if (line.textContent === text) return;
      line.textContent = text;
      if (text) replay(line, 'ms-fade');
    },
    chips: (a, b) => { $('[data-c1]').textContent = a; $('[data-c2]').textContent = b; },
    result: row => {
      if (!tries.includes(row)) tries.push(row);
      $('[data-results]').replaceChildren(...tries.map(r => Object.assign(document.createElement('li'), { textContent: r })));
    },
    wide: () => matchMedia('(min-width: 861px)').matches,
    busy: on => $$('button').forEach(b => { b.disabled = on; }),
  };
}
