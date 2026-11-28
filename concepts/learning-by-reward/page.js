// Lesson 1 stage: the page of the real Coin Runner. Watched tries and learning use the game's own sim and renderer.
import { makeTicker } from '../../engine/ticker.js';
import { drawLine } from '../../engine/curve.js';
import { readTheme } from '../../assets/theme.js';
import { PRESETS, startTry, tick } from '../../games/runner/sim.js';
import * as render from '../../games/runner/render.js';
import { createSession, finish, shown, round1, meanScores, TARGET, CHART_EVERY } from './sim.js';

const WATCH_STEPS = 2, FAST_STEPS = 8; // physics steps per 60 Hz tick: a watched try, and the fast forward while learning
const BATCHES_PER_FRAME = 20; // reduced motion: learning runs unseen, spread over frames so the page stays responsive
const root = document.querySelector('.runner-stage');
const $ = s => root.querySelector(s);
const num = v => v.toLocaleString('en-US');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const START_SAY = 'The hero has never seen this level. Nobody tells it what a pit or a coin is.';
const LEARNED_SAY = `It has learned from ${num(TARGET)} tries. Let it play to see what it learned.`;

const el = {
  level: $('.rs-level'), chart: $('.rs-chart'), say: $('[data-say]'), go: $('[data-go]'), learn: $('[data-learn]'),
  veil: $('[data-veil]'), reset: $('[data-reset]'), log: $('[data-log]'), tries: $('[data-try]'), score: $('[data-score]'),
};
const ctx = el.level.getContext('2d');
const put = (node, text) => { if (node.textContent !== text) node.textContent = text; };
const fit = (canvas, ratio) => {
  const dpr = devicePixelRatio || 1, w = canvas.clientWidth, h = ratio ? w * ratio : canvas.clientHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  return { dpr, w, h };
};

let art, session, run, fx, busy, watched, log, line, levelView, chartView;
let theme = readTheme(), dirty = false, chartDirty = false, ticker, raf = 0;

// Frames run only while a try or learning is going, or a redraw is waiting.
function wake() {
  if (raf) return;
  ticker = makeTicker();
  raf = requestAnimationFrame(loop);
}
function redraw() { dirty = true; wake(); }

function reset() {
  session = createSession(); busy = null; watched = 0; log = []; line = []; chartDirty = true;
  begin(startTry(null, PRESETS.balanced.rules, null));
  say(START_SAY); ui(); redraw();
}

const tries = () => session.trainer.tries;
const label = () => (tries() ? `After ${num(tries())} tries` : 'Before learning');
const say = t => put(el.say, t);

function ui() {
  const t = tries();
  put(el.go, t ? 'Let the AI play' : watched ? 'Try again' : 'Watch a try');
  el.go.disabled = !art || busy === 'learn';
  put(el.learn, busy === 'learn' ? 'Stop' : t >= TARGET ? 'Learned' : t ? 'Keep learning' : 'Let it learn');
  el.learn.disabled = !art || busy === 'try' || t >= TARGET;
  el.veil.hidden = busy !== 'learn';
  el.reset.hidden = !(watched || t) || !!busy;
  el.log.innerHTML = log.slice(0, 4).map(r => `<li><span>${r.n}</span><span>${r.what}</span><b>${r.score}</b></li>`).join('');
  chips();
}
function chips() {
  put(el.tries, busy === 'learn' ? `Learning: try ${num(Math.max(1, tries()))}` : label());
  put(el.score, `Score ${round1(run.score)}`);
}

function drawChart() {
  const c = el.chart.getContext('2d');
  c.setTransform(chartView.dpr, 0, 0, chartView.dpr, 0, 0);
  drawLine(c, line, { width: chartView.w, height: chartView.h, theme, max: 80, format: String,
    empty: 'Press Let it learn to fill this line.', first: 'Nothing learned', last: i => `${num((i + 1) * CHART_EVERY)} tries learned` });
}

function advance() {
  render.react(fx, run.g, tick(run), { reduceMotion: reduce });
  render.settle(fx);
}
function begin(next) { run = next; fx = render.createFx(); render.follow(fx, run.g, true); }

function endTry() {
  const r = shown(run), t = tries();
  if (t && log[0]?.n === label()) log.shift();
  log.unshift({ n: t ? label() : `Watch ${watched}`, what: r.what, score: r.score });
  busy = null;
  if (run.outcome === 'finished') say(`It reached the flag. Score ${r.score}.` + (t ? ' Nobody told it to. The flag pays the most, and points were enough.' : ' That was luck: try again.'));
  else if (run.outcome === 'timeout') say(`It ran out of time. Score ${r.score}.` + (t ? ' It has learned part of the level, not all of it.' : ''));
  else say(`It ${r.what}. Score ${r.score}.` + (t ? ' It has learned part of the level, not all of it.' : ` Nobody said ${r.thing} are bad: it only saw its score drop by 5.`));
  ui(); redraw();
}

function stopLearning(text) { busy = null; say(text); ui(); redraw(); }

el.go.onclick = () => {
  begin(session.watch()); watched++; busy = 'try';
  const t = tries();
  say(t >= TARGET ? `The hero after ${num(TARGET)} tries of learning.` : t ? 'The hero part-way through learning.' : 'The hero has learned nothing yet. It picks its moves at random.');
  if (reduce) { finish(run); render.follow(fx, run.g, true); endTry(); } else { ui(); redraw(); }
};
el.learn.onclick = () => {
  if (busy === 'learn') return stopLearning(`Stopped after ${num(tries())} tries. Press Let the AI play to see what it has learned so far.`);
  busy = 'learn'; begin(session.show());
  say('Fast forward. It plays try after try and does more of what paid.');
  ui(); redraw();
};
el.reset.onclick = reset;

function loop(now) {
  const n = ticker(now);
  if (busy === 'try') {
    for (let k = 0; k < n * WATCH_STEPS && !run.outcome; k++) advance();
    if (run.outcome) endTry();
  } else if (busy === 'learn') {
    for (let b = 0; b < (reduce ? BATCHES_PER_FRAME : 1) && tries() < TARGET; b++) session.learnBatch();
    const grown = meanScores(session.trainer.history, line.length);
    if (grown.length) { line.push(...grown); chartDirty = true; }
    if (!reduce) for (let k = 0; k < n * FAST_STEPS; k++) { advance(); if (run.outcome) begin(session.show()); }
    if (tries() >= TARGET) stopLearning(LEARNED_SAY); else chips();
  }
  if (chartDirty && chartView) { drawChart(); chartDirty = false; }
  const animating = busy && !(reduce && busy === 'learn');
  if (art && levelView && (dirty || animating)) {
    render.follow(fx, run.g);
    render.drawLevel(ctx, run.g, fx, art, { width: levelView.w, dpr: levelView.dpr, dark: theme.dark });
    dirty = false;
  }
  raf = busy ? requestAnimationFrame(loop) : 0;
}

new ResizeObserver(() => { levelView = fit(el.level, 5 / 8); redraw(); }).observe(el.level);
new ResizeObserver(() => { chartView = fit(el.chart); chartDirty = true; redraw(); }).observe(el.chart);
document.addEventListener('na-theme', () => { theme = readTheme(); chartDirty = true; redraw(); });

render.loadArt(new URL('../../games/runner/art/', import.meta.url).href).then(a => { art = a; ui(); redraw(); });
reset();
