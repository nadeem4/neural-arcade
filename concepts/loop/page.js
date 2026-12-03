// Lesson 2 stage: one try of Coin Runner, one turn per Step. The rule and the turn live in ./sim.js; this file only shows them.
import { makeTicker } from '../../engine/ticker.js';
import { readTheme } from '../../assets/theme.js';
import { ACTIONS } from '../../games/runner/sim.js';
import * as render from '../../games/runner/render.js';
import { levelView, put, putHtml } from '../../games/runner/stage-view.js';
import { finish } from '../../assets/finish.js';
import { startLoop, chooseAction, turnSteps, inWords, reward, LEAP } from './sim.js';

const SEND_WAIT = 14, PLAY_WAIT = 4; // 60 Hz ticks the chosen action stays lit before the level moves
const root = document.querySelector('.runner-stage');
const $ = s => root.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = {
  level: $('.rs-level'), turn: $('[data-turn]'), score: $('[data-score]'), step: $('[data-step]'), play: $('[data-play]'),
  agent: $('[data-agent]'), env: $('[data-env]'), moves: [...$('[data-moves]').children], ans: $('[data-ans]'),
  say: $('[data-say]'), cut: $('[data-cut]'), log: $('[data-log]'), reset: $('[data-reset]'),
};
const view = levelView(el.level, () => { ui(); redraw(); });

let loop, fx, turn, playing, log, dark = readTheme().dark, dirty = false, ticker, raf = 0;
const busy = () => !!turn || playing;
const over = () => !!loop.run.outcome;

function wake() {
  if (raf) return;
  ticker = makeTicker();
  raf = requestAnimationFrame(frame);
}
function redraw() { dirty = true; wake(); }

function start() {
  loop = startLoop(el.cut.checked); fx = render.createFx(); render.follow(fx, loop.run.g, true);
  turn = null; playing = false; log = [];
  el.moves.forEach(li => li.classList.remove('sent'));
  el.agent.removeAttribute('aria-current'); el.env.removeAttribute('aria-current');
  putHtml(el.ans, '');
  put(el.say, 'The hero is at the start of the level. It follows a written rule and does not learn yet: keep running, and leap when the level says a pit, a wall or an enemy is close.');
  ui(); redraw();
}

function ui() {
  el.step.disabled = !view.art || busy() || over();
  put(el.play, playing ? 'Pause' : 'Play');
  el.play.disabled = !view.art || over() || (!playing && !!turn);
  el.reset.hidden = !loop.turns;
  put(el.turn, `Turn ${loop.turns}`);
  put(el.score, `Score ${loop.run.score.toFixed(1)}`);
  putHtml(el.log, log.slice(0, 4).map(r => `<li><span>Turn ${r.n}</span><span>${r.action}</span><b>${r.result}</b></li>`).join(''));
}

function beginTurn() {
  const action = chooseAction(loop);
  turn = { action, gen: turnSteps(loop, action), wait: reduce ? 0 : playing ? PLAY_WAIT : SEND_WAIT };
  el.moves.forEach((li, i) => li.classList.toggle('sent', i === action));
  if (!playing) { el.agent.setAttribute('aria-current', 'true'); el.env.removeAttribute('aria-current'); putHtml(el.ans, ''); }
  ui();
}

function endTurn(r) {
  const { action } = turn, name = ACTIONS[action], cut = loop.cut;
  turn = null;
  log.unshift({ n: loop.turns, action: name, result: cut ? 'no answer' : reward(r) });
  if (!playing) { el.agent.removeAttribute('aria-current'); el.env.setAttribute('aria-current', 'true'); }
  putHtml(el.ans, cut ? 'The level says nothing back.' : `This move earned <b class="${r < 0 ? 'rs-neg' : ''}">${reward(r)}</b> points. The level also says that ${inWords(loop)}.`);
  if (over()) {
    playing = false;
    put(el.say, loop.run.outcome === 'finished'
      ? `The hero reached the flag after ${loop.turns} turns. Every one of those turns was the same two steps: the hero picked a move, then the level answered.`
      : 'The hero fell into a pit. The level was not answering, so the hero never found out the pit was there.');
  } else if (!playing) {
    put(el.say, cut ? `The level did not answer, so the hero learned nothing new and picked ${name} again. It has no way to see a pit coming.`
      : `The level's last answer said ${action === LEAP ? 'something dangerous was close' : 'nothing dangerous was close'}, so the hero picked ${name}.`);
  }
  ui(); redraw();
  finish(root);
}

function tickOnce() {
  if (!turn) { if (!playing) return; beginTurn(); }
  if (turn.wait > 0) { turn.wait--; return; }
  let r = turn.gen.next();
  while (reduce && !r.done) r = turn.gen.next();
  if (r.done) return endTurn(r.value);
  render.react(fx, loop.run.g, r.value);
  render.settle(fx);
}

function frame(now) {
  const n = ticker(now);
  for (let k = 0; k < n; k++) tickOnce();
  if (dirty || (turn && turn.wait <= 0)) { view.draw(loop.run.g, fx, dark); dirty = false; }
  raf = busy() ? requestAnimationFrame(frame) : 0;
}

el.step.onclick = () => { beginTurn(); wake(); };
el.play.onclick = () => {
  playing = !playing;
  if (playing) {
    el.agent.removeAttribute('aria-current'); el.env.removeAttribute('aria-current');
    put(el.say, 'The turns now keep coming: the hero picks a move, the level answers, again and again. Press Pause to stop and read one turn slowly.');
  }
  ui(); wake();
};
el.cut.onchange = start;
el.reset.onclick = start;
document.addEventListener('na-theme', () => { dark = readTheme().dark; redraw(); });

start();
