// Lesson 1 stage: the page of the real Coin Runner. Watched tries and learning use the game's own sim and renderer.
import { makeTicker } from '../../engine/ticker.js';
import { drawLine } from '../../engine/curve.js';
import { readTheme } from '../../assets/theme.js';
import { sizeCanvas } from '../../games/racer/track-view.js';
import { PRESETS, startTry, tick } from '../../games/runner/sim.js';
import * as render from '../../games/runner/render.js';
import { createSession, finish, shown, round1, meanScores, TARGET, CHART_EVERY } from './sim.js';

const WATCH_STEPS = 2, FAST_STEPS = 8; // physics steps per 60 Hz tick: a watched try, and the fast forward while learning
const root = document.querySelector('.runner-stage');
const $ = s => root.querySelector(s);
const num = v => v.toLocaleString('en-US');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const START_SAY = 'The hero has never seen this level. Nobody tells it what a pit or a coin is.';

const level = $('.rs-level'), chart = $('.rs-chart'), ctx = level.getContext('2d');
const ticker = makeTicker();
let art, session, run, fx, busy, watched, log, line, dirty, levelView, chartView;

function reset() {
  session = createSession(); busy = null; watched = 0; log = []; line = [];
  run = startTry(null, PRESETS.balanced.rules, null);
  fx = render.createFx(); render.follow(fx, run.g, true);
  say(START_SAY); ui(); dirty = true; drawChart();
}

const tries = () => session.trainer.tries;
const label = () => (tries() ? `After ${num(tries())} tries` : 'Before learning');
const say = t => { $('[data-say]').textContent = t; };

function ui() {
  const t = tries();
  $('[data-go]').textContent = t ? 'Let the AI play' : watched ? 'Try again' : 'Watch a try';
  $('[data-go]').disabled = !art || busy === 'learn';
  $('[data-learn]').textContent = busy === 'learn' ? 'Stop' : t >= TARGET ? 'Learned' : t ? 'Keep learning' : 'Let it learn';
  $('[data-learn]').disabled = !art || busy === 'try' || t >= TARGET;
  $('[data-veil]').hidden = busy !== 'learn';
  $('[data-reset]').hidden = !(watched || t) || !!busy;
  $('[data-log]').innerHTML = log.slice(0, 4).map(r => `<li><span>${r.n}</span><span>${r.what}</span><b>${r.score}</b></li>`).join('');
  chips();
}
function chips() {
  $('[data-try]').textContent = busy === 'learn' ? `Learning: try ${num(Math.max(1, tries()))}` : label();
  $('[data-score]').textContent = `Score ${round1(run.score)}`;
}

function drawChart() {
  if (!chartView) return;
  const c = chart.getContext('2d');
  c.setTransform(chartView.dpr, 0, 0, chartView.dpr, 0, 0);
  drawLine(c, line, { width: chartView.w, height: chartView.h, theme: readTheme(), max: 80, format: String,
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
  ui(); dirty = true;
}

function stopLearning(text) { busy = null; say(text); ui(); dirty = true; }

$('[data-go]').onclick = () => {
  begin(session.watch()); watched++; busy = 'try';
  const t = tries();
  say(t >= TARGET ? 'The hero after 3,000 tries of learning.' : t ? 'The hero part-way through learning.' : 'The hero has learned nothing yet. It picks its moves at random.');
  if (reduce) { finish(run); render.follow(fx, run.g, true); endTry(); } else ui();
};
$('[data-learn]').onclick = () => {
  if (busy === 'learn') return stopLearning(`Stopped after ${num(tries())} tries. Press Let the AI play to see what it has learned so far.`);
  busy = 'learn'; begin(session.show());
  say('Fast forward. It plays try after try and does more of what paid.');
  if (reduce) { while (tries() < TARGET) session.learnBatch(); line = meanScores(session.trainer.history); drawChart(); stopLearning('It has learned from 3,000 tries. Let it play to see what it learned.'); } else ui();
};
$('[data-reset]').onclick = reset;

function loop(now) {
  const n = ticker(now);
  if (busy === 'try') {
    for (let k = 0; k < n * WATCH_STEPS && !run.outcome; k++) advance();
    if (run.outcome) endTry();
  } else if (busy === 'learn') {
    session.learnBatch();
    line = meanScores(session.trainer.history); drawChart();
    for (let k = 0; k < n * FAST_STEPS; k++) { advance(); if (run.outcome) begin(session.show()); }
    if (tries() >= TARGET) stopLearning('It has learned from 3,000 tries. Let it play to see what it learned.'); else chips();
  }
  if (art && levelView && (busy || dirty)) {
    render.follow(fx, run.g);
    render.drawLevel(ctx, run.g, fx, art, { width: levelView.w, dpr: levelView.dpr });
    dirty = false;
  }
  requestAnimationFrame(loop);
}

new ResizeObserver(() => { levelView = sizeCanvas(level, 5 / 8); dirty = true; }).observe(level);
new ResizeObserver(() => { chartView = sizeCanvas(chart); drawChart(); }).observe(chart);
new MutationObserver(drawChart).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

render.loadArt(new URL('../../games/runner/art/', import.meta.url).href).then(a => { art = a; ui(); dirty = true; });
reset();
requestAnimationFrame(loop);
