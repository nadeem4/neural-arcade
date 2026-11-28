// The state level: you drive the robot or hand over to the AI, and every step is written as a line with a reward tag floating on the tile.
import { ROOM, START, step, valueIteration, greedyPolicy } from './sim.js';
import { stateId, ACTIONS } from '../../assets/grid.js';
import { outcomeNote, logLine } from './words.js';
import { tagTone } from './room-math.js';

const GAMMA = 0.9;
const BEAT = 450; // ms between the AI's steps
const KEYS = { ArrowUp: 0, ArrowDown: 1, ArrowLeft: 2, ArrowRight: 3 };

let POLICY;
const policy = () => (POLICY ??= greedyPolicy(ROOM, valueIteration(ROOM, { gamma: GAMMA }), { gamma: GAMMA }));

export const initial = () => ({ pos: { ...START }, steps: 0, total: 0, done: false, outcome: null, mode: 'you', lastStep: null });

function act(s, action) {
  const r = step(ROOM, s.pos, action);
  const outcome = r.done ? (ROOM.cells[r.pos.y][r.pos.x] === 'T' ? 'treasure' : 'pit') : null;
  return {
    ...s, pos: r.pos, steps: s.steps + 1, total: s.total + r.reward, done: r.done, outcome,
    lastStep: { pos: s.pos, action, reward: r.reward },
  };
}

// Arrow keys and room clicks drive the robot only while canDrive(): not from the level links or a form control.
function wireDrive(on, ui, pos, canDrive, move) {
  on(document, 'keydown', e => {
    if (!(e.key in KEYS) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!canDrive() || e.target.closest?.('#levels, input, select, textarea')) return;
    e.preventDefault(); // stops the page scrolling under the arrow
    move(KEYS[e.key]);
  });
  on(ui.canvas, 'click', e => {
    const c = ui.cellAt(e), p = pos();
    const a = c ? ACTIONS.findIndex(({ dx, dy }) => p.x + dx === c.x && p.y + dy === c.y) : -1;
    if (a >= 0) move(a);
  });
}

// Events: move (you), handover, aiStep, restart.
// Nothing moves once the episode is done, until restart.
export function reduce(s, ev) {
  if (ev.type === 'restart') return initial();
  if (s.done) return s;
  if (ev.type === 'handover') return { ...s, mode: 'ai' };
  if (ev.type === 'move' && s.mode === 'you') return act(s, ev.action);
  if (ev.type === 'aiStep' && s.mode === 'ai') return act(s, policy()[stateId(ROOM, s.pos)]);
  return s;
}

// The play loop both levels share: opts.handover is the button label, opts.onStep(state, tags) lets level 2 add its log and floating tags.
function mountPlay(ui, { handover, onStep, onRestart } = {}) {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ac = new AbortController(), on = (t, ev, fn) => t.addEventListener(ev, fn, { signal: ac.signal });
  const pads = [...ui.panel.querySelectorAll('[data-move]')];
  const handBtn = ui.panel.querySelector('#handover'), restartBtn = ui.panel.querySelector('#restart');
  let s = initial(), timer = null;
  handBtn.textContent = handover;

  const stop = () => { clearInterval(timer); timer = null; };
  function paint() {
    const tags = onStep ? onStep.tags(s) : [];
    ui.draw({ agent: s.pos, tags });
    for (const b of [...pads, handBtn]) b.disabled = s.done || (s.mode === 'ai');
    ui.readout(s.steps, s.total);
  }
  function apply(ev) {
    const before = s;
    s = reduce(s, ev);
    if (s.steps === before.steps) return;
    onStep?.record(s);
    if (s.done) { stop(); ui.say(outcomeNote(s.outcome, s.total)); }
  }
  function tick() {
    if (document.hidden) return; // paused with the tab
    apply({ type: 'aiStep' });
    paint();
  }
  function handOver() {
    apply({ type: 'handover' });
    if (reduceMotion) { for (let i = 0; i < 60 && !s.done; i++) apply({ type: 'aiStep' }); } else timer = setInterval(tick, BEAT);
    paint();
  }
  const move = action => { apply({ type: 'move', action }); paint(); };

  pads.forEach(b => on(b, 'click', () => move(Number(b.dataset.move))));
  on(handBtn, 'click', handOver);
  on(restartBtn, 'click', () => { stop(); s = initial(); onRestart?.(); ui.say(''); paint(); });
  wireDrive(on, ui, () => s.pos, () => !s.done && s.mode === 'you', move);

  paint();
  return { destroy() { stop(); ac.abort(); }, redraw: paint };
}

const KEEP = 8;

export const appendLog = (log, entry) => [...log, logLine(entry)].slice(-KEEP);

export const tagsFor = entry => entry
  ? [{ x: entry.pos.x, y: entry.pos.y, text: entry.reward > 0 ? `+${entry.reward}` : `−${-entry.reward}`, tone: tagTone(entry.reward) }]
  : [];

export function mount(ui) {
  let log = [];
  return mountPlay(ui, {
    handover: 'Let the AI play',
    onStep: {
      record(s) {
        log = appendLog(log, s.lastStep);
        ui.setLog(log);
        ui.say(log[log.length - 1]);
      },
      tags: s => (s.lastStep ? tagsFor({ pos: s.pos, reward: s.lastStep.reward }) : []),
    },
    onRestart() { log = []; ui.setLog(log); },
  });
}
