// Lesson 3 stage: the hero bumps three coin blocks. The payouts and values live in ./sim.js; this file only shows them.
import { makeTicker } from '../../engine/ticker.js';
import { readTheme } from '../../assets/theme.js';
import { blocksView, BLOCK_X } from '../../games/runner/blocks-view.js';
import { put } from '../../games/runner/stage-view.js';
import { BLOCKS, createBlocks, bump, oneDecimal as f1 } from './sim.js';

const WALK = 12, HOP = 24, TOP = 12, POP = 30; // 60 Hz ticks
const BATCH = 4, EACH = 20, START_AT = 1;
const DASH = '–';
const START_SAY = 'The hero has never bumped these blocks. It knows nothing about them yet.';
const root = document.querySelector('.runner-stage');
const $ = s => root.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const under = i => BLOCK_X[i] + 0.5;
const cols = [...root.querySelectorAll('[data-col]')];
const el = { bumps: $('[data-bumps]'), coins: $('[data-coins]'), say: $('[data-say]'), all: $('[data-all]'), reset: $('[data-reset]') };
const view = blocksView($('.rs-level'), () => { ui(); redraw(); });

let b, scene, anim, batch, dark = readTheme().dark, dirty = false, ticker, raf = 0;
const busy = () => !!anim || batch;
const everyEach = () => b.n.every(k => k >= EACH);

function wake() {
  if (raf) return;
  ticker = makeTicker();
  raf = requestAnimationFrame(frame);
}
function redraw() { dirty = true; wake(); }

function start() {
  b = createBlocks(); anim = null; batch = false;
  scene = { at: START_AT, hop: 0, walk: false, pop: null, frame: 0 };
  put(el.say, START_SAY);
  ui(); redraw();
}

function ui() {
  const best = b.bumps ? b.value.indexOf(Math.max(...b.value.map((v, i) => (b.n[i] ? v : -1)))) : -1;
  cols.forEach((c, i) => {
    c.classList.toggle('rs-lit', i === best);
    put(c.querySelector('[data-last]'), b.last[i] === null ? DASH : String(b.last[i]));
    put(c.querySelector('[data-n]'), b.n[i] ? String(b.n[i]) : DASH);
    put(c.querySelector('[data-val]'), b.n[i] ? f1(b.value[i]) : DASH);
    c.querySelector('[data-bump]').disabled = !view.art || busy();
  });
  put(el.bumps, `Bumps ${b.bumps}`);
  put(el.coins, `Coins ${b.total}`);
  put(el.all, everyEach() ? 'Done' : 'Bump each block 20 times');
  el.all.disabled = !view.art || busy() || everyEach();
  el.reset.hidden = !b.bumps;
}

function sayAfter(i, pay) {
  if (everyEach()) {
    const [a, bb, c] = b.value.map(f1);
    return `After 20 bumps each, the values are ${a}, ${bb} and ${c}. Block B, which paid only 2 on its first bump, pays the most. The blocks really pay 5, 8 and 3 on average, so the values are close but not exact.`;
  }
  if (b.n.every(k => k === 1)) return 'After one bump each, block A looks best with 7 coins. Block B paid only 2, so it looks like a poor block. But one payout can be luck. Bump block B again.';
  if (i === 1 && b.n[1] === 2) return 'Block B paid 13 this time. Its value is now the average of 2 and 13, which is 7.5. One bump was not enough to judge it.';
  return `Block ${BLOCKS[i].name} paid ${pay} coins. Its value is the average of everything it has paid so far: ${f1(b.value[i])}.`;
}

function hit(i) {
  const pay = bump(b, i);
  scene.pop = reduce ? null : { i, t: 0 };
  put(el.say, sayAfter(i, pay));
  ui();
}

function bumpBlock(i) {
  if (reduce) { scene.at = under(i); hit(i); redraw(); return; }
  anim = { i, k: 0, from: scene.at };
  ui(); wake();
}

function bumpAll() {
  if (reduce) {
    BLOCKS.forEach((_, i) => { while (b.n[i] < EACH) hit(i); });
    scene.at = under(1); redraw(); return;
  }
  batch = true; scene.at = under(1);
  ui(); wake();
}

function step() {
  scene.frame++;
  if (anim) {
    anim.k++;
    if (anim.k <= WALK) { scene.walk = true; scene.at = anim.from + (under(anim.i) - anim.from) * anim.k / WALK; }
    else {
      const h = anim.k - WALK;
      scene.walk = false; scene.hop = h / HOP;
      if (h === TOP) hit(anim.i);
      if (h >= HOP) { scene.hop = 0; anim = null; ui(); }
    }
  } else if (batch) {
    for (let n = 0; n < BATCH && !everyEach(); n++) {
      const short = b.n.filter(k => k < EACH);
      hit(b.n.indexOf(Math.min(...short)));
    }
    if (everyEach()) { batch = false; ui(); }
  }
  if (scene.pop && (scene.pop.t += 1 / POP) >= 1) scene.pop = null;
}

function frame(now) {
  const n = ticker(now);
  for (let k = 0; k < n; k++) step();
  if (n || dirty) { view.draw(scene, dark); dirty = false; }
  raf = busy() || scene.pop ? requestAnimationFrame(frame) : 0;
}

root.querySelectorAll('[data-bump]').forEach(btn => { btn.onclick = () => bumpBlock(+btn.dataset.bump); });
el.all.onclick = bumpAll;
el.reset.onclick = start;
document.addEventListener('na-theme', () => { dark = readTheme().dark; redraw(); });

start();
