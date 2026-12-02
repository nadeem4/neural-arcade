// Lesson 4 stage: the hero picks the blocks itself. The choices, payouts and lines live in ./sim.js; this file only shows them.
import { makeTicker } from '../../engine/ticker.js';
import { readTheme } from '../../assets/theme.js';
import { blocksView, BLOCK_X } from '../../games/runner/blocks-view.js';
import { put, putHtml } from '../../games/runner/stage-view.js';
import { oneDecimal as f1 } from '../bandit/sim.js';
import { finish } from '../../assets/finish.js';
import { BUMPS, createRun, say, resultRow } from './sim.js';

const WALK = 12, HOP = 24, TOP = 12, POP = 30; // 60 Hz ticks
const PER_FRAME = 2, ANIMATED = 3, START_AT = 1;
const DASH = '–';
const TAGS = { best: 'best so far', random: 'random', try: '' };
const root = document.querySelector('.runner-stage');
const $ = s => root.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const under = i => BLOCK_X[i] + 0.5;
const cols = [...root.querySelectorAll('[data-col]')];
const el = { bumps: $('[data-bumps]'), cpb: $('[data-cpb]'), say: $('[data-say]'), step: $('[data-step]'), play: $('[data-play]'), explore: $('[data-explore]'), results: $('[data-results]'), reset: $('[data-reset]') };
const view = blocksView($('.rs-level'), () => { ui(); redraw(); });

let run, scene, anim, playing, lit, line, dark = readTheme().dark, dirty = false, ticker, raf = 0;
const rows = { greedy: null, explore: null };
const over = () => run.b.bumps >= BUMPS;
const wake = () => { if (!raf) { ticker = makeTicker(); raf = requestAnimationFrame(frame); } };
function redraw() { dirty = true; wake(); }

function start() {
  run = createRun(el.explore.checked); anim = null; playing = false; lit = null;
  scene = { at: START_AT, hop: 0, walk: false, pop: null, frame: 0 };
  line = say(run);
  ui(); redraw();
}

function ui() {
  const { b } = run;
  cols.forEach((c, i) => {
    c.classList.toggle('rs-lit', !!lit && lit.i === i);
    put(c.querySelector('[data-tag]'), lit && lit.i === i ? TAGS[lit.kind] : '');
    put(c.querySelector('[data-n]'), String(b.n[i]));
    put(c.querySelector('[data-val]'), b.n[i] ? f1(b.value[i]) : DASH);
  });
  put(el.bumps, `Bump ${b.bumps} of ${BUMPS}`);
  put(el.cpb, `Coins per bump ${b.bumps ? f1(b.total / b.bumps) : '0.0'}`);
  put(el.say, line);
  put(el.play, playing ? 'Pause' : 'Play');
  el.step.disabled = !view.art || !!anim || playing || over();
  el.play.disabled = !view.art || (!!anim && !playing) || over();
  putHtml(el.results, ['greedy', 'explore'].filter(k => rows[k]).map(k => `<li>${rows[k]}</li>`).join(''));
  el.reset.hidden = !b.bumps;
}

function hit(c) {
  const pay = run.hit(c);
  lit = c;
  line = say(run, c, pay);
  if (over()) { rows[run.explore ? 'explore' : 'greedy'] = resultRow(run); playing = false; if (run.explore) finish(root); }
  scene.pop = reduce ? null : { i: c.i, t: 0 };
  ui();
}

function stepOne() {
  const c = run.choose();
  if (reduce) { scene.at = under(c.i); hit(c); redraw(); return; }
  anim = { c, k: 0, from: scene.at };
  ui(); wake();
}

function play() {
  if (playing) { playing = false; ui(); return; }
  if (reduce) { while (!over()) hit(run.choose()); scene.at = under(lit.i); redraw(); return; }
  playing = true; ui(); wake();
}

function tick() {
  scene.frame++;
  if (anim) {
    const { c } = anim;
    anim.k++;
    if (anim.k <= WALK) { scene.walk = true; scene.at = anim.from + (under(c.i) - anim.from) * anim.k / WALK; }
    else {
      const h = anim.k - WALK;
      scene.walk = false; scene.hop = h / HOP;
      if (h === TOP) hit(c);
      if (h >= HOP) { scene.hop = 0; anim = null; ui(); }
    }
  } else if (playing) {
    if (run.b.bumps < ANIMATED) anim = { c: run.choose(), k: 0, from: scene.at };
    else {
      for (let n = 0; n < PER_FRAME && !over(); n++) hit(run.choose());
      scene.at = under(lit.i);
    }
  }
  if (scene.pop && (scene.pop.t += 1 / POP) >= 1) scene.pop = null;
}

function frame(now) {
  const n = ticker(now);
  for (let k = 0; k < n; k++) tick();
  if (n || dirty) { view.draw(scene, dark); dirty = false; }
  raf = anim || playing || scene.pop ? requestAnimationFrame(frame) : 0;
}

el.step.onclick = stepOne;
el.play.onclick = play;
el.reset.onclick = start;
el.explore.onchange = start;
document.addEventListener('na-theme', () => { dark = readTheme().dark; redraw(); });

start();
