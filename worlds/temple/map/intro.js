import { LAYOUT } from './layout.js';
import { STOPS } from '../stops.js';

const OVERVIEW = 4200, SPEED = 3.2, PAUSE = 500, HOLD = 3600, CLOSE = 2600;
const OPENING = { label: 'Reinforcement learning', title: 'The Sunken Temple', text: 'One explorer goes down through ten rooms. Each room teaches one more way to learn from reward.' };
const CLOSING = { label: '', title: 'Now it is your turn.', text: 'Ten rooms. Pick one, or start at the corridor.' };
const LAST = LAYOUT.length - 1;

// Beats laid end to end: { ms0, ms1, from, to (path positions), lit, camera, stop, since, caption }. With `calm` the walks are left out, so each room is one still view.
function build(calm) {
  const beats = [];
  let ms = 0, at = 0;
  const add = (len, b) => { beats.push({ ms0: ms, ms1: ms + len, from: at, to: at, stop: -1, since: 0, caption: null, ...b }); ms += len; };
  add(OVERVIEW, { lit: 0, camera: 'overview', caption: { ...OPENING, stop: -1 } });
  LAYOUT.forEach((s, i) => {
    const caption = { title: STOPS[i], text: s.beat, stop: i };
    if (!calm) {
      add((s.at - at) / SPEED * 1000, { to: s.at, lit: i, camera: 'follow', moving: true });
      add(PAUSE, { from: s.at, to: s.at, lit: i + 1, camera: 'follow' });
    }
    at = s.at;
    add(HOLD, { from: at, to: at, lit: i + 1, camera: 'circle', stop: i, caption });
  });
  add(CLOSE, { lit: LAYOUT.length, camera: 'circle', stop: LAST, since: HOLD, caption: { ...CLOSING, stop: LAST } });
  return { beats, length: ms };
}
const TIMELINES = { false: build(false), true: build(true) };

export const introLength = calm => TIMELINES[!!calm].length;

// What the screen shows at `ms` into the intro. Fills and returns `out`, so a frame can reuse one object.
export function introAt(ms, calm = false, out = {}) {
  const { beats, length } = TIMELINES[!!calm];
  const t = Math.max(0, Math.min(ms, length));
  const b = beats.find(x => t < x.ms1) ?? beats.at(-1);
  const f = (t - b.ms0) / (b.ms1 - b.ms0);
  out.pos = b.from + (b.to - b.from) * f;
  out.moving = !!b.moving;
  out.lit = b.lit;
  out.caption = b.caption;
  out.camera = b.camera;
  out.stop = b.stop;
  out.t = b.since + t - b.ms0;
  out.done = ms >= length;
  return out;
}

// The milliseconds of the intro that bring the explorer to room `stop` and hold on it; `to` is the last millisecond of the hold, since a beat ends where the next begins.
export function roomBeat(stop) {
  const { beats } = TIMELINES.false, at = beats.findIndex(b => b.stop === stop);
  return { from: beats[at - 2].ms0, to: beats[at].ms1 - 1 };
}
