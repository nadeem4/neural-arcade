// Flat drawing for the record page: the corridor of lessons 1 and 2 as a 2 by 9 board, plus chips, outcome line and caption. Pure functions of a 2D context and numbers; no transforms, so every call is in canvas pixels.
import { NC, START, DOOR, PITS, MOVES, rc } from '../concepts/learning-by-reward/sim.js';
import { ROOMS } from '../worlds/temple/rooms.js';

const KIND = ROOMS.corridor.rows.join('');
const FONT = '"Schibsted Grotesk", "Segoe UI", sans-serif';
const C = { bg: '#07080d', tile: '#2a2f3a', edge: '#171a22', door: '#ffcf5a', doorInk: '#2a1a00', pit: '#050304', pitRim: '#e63c14', pitInk: '#ff7a5a', hero: '#fff0d2', ink: '#ecedf3', dim: '#a0a9b4', path: 'rgba(255,207,90,.5)', night: 'rgba(5,6,14,.72)', chip: '#161b23' };

// The 5% safe rectangle and the places drawn inside it. `ring` leaves room above the board for the loop diagram.
export function layout(w, h, ring = false) {
  const wide = w >= h, u = Math.min(w, h) / 1080;
  const S = { x: w * 0.05, y: h * 0.05, w: w * 0.9, h: h * 0.9 };
  const cell = Math.min(S.w / 9, S.h * 0.45 / 2);
  const top = S.y + S.h * (ring ? 0.4 : wide ? 0.2 : 0.28);
  const board = { x: S.x + (S.w - cell * 9) / 2, y: top, w: cell * 9, h: cell * 2 };
  return { w, h, wide, u, S, cell, board, chipY: S.y + 28 * u, outY: board.y + board.h + 64 * u };
}

export function clear(ctx, w, h) { ctx.globalAlpha = 1; ctx.fillStyle = C.bg; ctx.fillRect(0, 0, w, h); }

export function text(ctx, t, x, y, { px, align = 'left', color = C.ink, weight = 700, max = Infinity }) {
  let size = px;
  ctx.font = `${weight} ${size}px ${FONT}`;
  while (size > 8 && ctx.measureText(t).width > max) { size -= 1; ctx.font = `${weight} ${size}px ${FONT}`; }
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color;
  ctx.fillText(t, x, y);
}

// A walk is a list of sim steps ({ from, s2, a, out, r }); t runs 0 to 1 across all of them. Returns where the explorer is, how far into its last step it has fallen, and how many steps are complete.
export function walkAt(steps, t) {
  const at = Math.min(1, Math.max(0, t)) * steps.length, i = Math.min(Math.floor(at), steps.length - 1), f = at - i;
  const st = steps[i], [r0, c0] = rc(st.from), [r1, c1] = rc(st.s2);
  const bump = st.s2 === st.from ? Math.sin(f * Math.PI) * 0.18 : 0, [, dr, dc] = MOVES[st.a];
  return {
    r: r0 + (r1 - r0) * f + dr * bump, c: c0 + (c1 - c0) * f + dc * bump,
    fall: st.out === 'pit' && i === steps.length - 1 ? f : 0,
    done: Math.floor(at), step: i,
  };
}

const tileBox = (L, s) => { const [r, c] = rc(s); return [L.board.x + c * L.cell, L.board.y + r * L.cell]; };
const centre = (L, r, c) => [L.board.x + (c + 0.5) * L.cell, L.board.y + (r + 0.5) * L.cell];

function arrow(ctx, L, s, a) {
  const [r, c] = rc(s), [x, y] = centre(L, r, c), [, dr, dc] = MOVES[a], k = L.cell * 0.2;
  ctx.beginPath();
  ctx.moveTo(x + dc * k, y + dr * k); ctx.lineTo(x - dc * k * 0.4 - dr * k * 0.7, y - dr * k * 0.4 + dc * k * 0.7); ctx.lineTo(x - dc * k * 0.4 + dr * k * 0.7, y - dr * k * 0.4 - dc * k * 0.7);
  ctx.closePath(); ctx.fillStyle = C.hero; ctx.fill();
}

// view: { lit, found (set of pit tiles shown), arrows (map tile -> move), path (steps drawn as a trail), hero { r, c, fall } or null, night (draw the dark over the tiles) }
export function drawBoard(ctx, L, view) {
  const pad = 3, cell = L.cell, label = { px: cell * 0.2, align: 'center', max: cell * 0.8 };
  for (let s = 0; s < 18; s++) {
    const [x, y] = tileBox(L, s), open = PITS.includes(s) && (view.lit || view.found.has(s));
    ctx.fillStyle = open ? C.pit : s === DOOR ? C.door : C.tile;
    ctx.fillRect(x + pad, y + pad, cell - 2 * pad, cell - 2 * pad);
    if (open) { ctx.strokeStyle = C.pitRim; ctx.lineWidth = 3; ctx.strokeRect(x + pad + 1.5, y + pad + 1.5, cell - 2 * pad - 3, cell - 2 * pad - 3); text(ctx, '−10', x + cell / 2, y + cell * 0.58, { ...label, color: C.pitInk }); }
    else if (s === DOOR) text(ctx, '+10', x + cell / 2, y + cell * 0.58, { ...label, color: C.doorInk });
    else if (s === START) text(ctx, 'Start', x + cell / 2, y + cell * 0.58, { ...label, color: C.dim, weight: 500 });
  }
  if (view.night) { ctx.fillStyle = C.night; ctx.fillRect(L.board.x, L.board.y, L.board.w, L.board.h); }
  view.arrows.forEach((a, s) => arrow(ctx, L, s, a));
  if (view.path.length) {
    ctx.beginPath(); ctx.moveTo(...centre(L, ...rc(START)));
    view.path.forEach(st => ctx.lineTo(...centre(L, ...rc(st.s2))));
    ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = Math.max(3, cell * 0.06); ctx.strokeStyle = C.path; ctx.stroke();
  }
  if (view.hero && view.hero.fall < 1) {
    const [x, y] = centre(L, view.hero.r, view.hero.c);
    ctx.globalAlpha = 1 - view.hero.fall; ctx.beginPath(); ctx.arc(x, y + view.hero.fall * cell * 0.1, cell * 0.24, 0, Math.PI * 2); ctx.fillStyle = C.hero; ctx.fill(); ctx.globalAlpha = 1;
  }
}

// Left chip (try or turn), the score on the right and an optional line under the board.
export function drawChips(ctx, L, chip, score, outcome) {
  const px = 40 * L.u, y = L.chipY + px;
  text(ctx, chip, L.S.x, y, { px, color: C.door, max: L.S.w * 0.6 });
  if (score !== null) {
    text(ctx, score, L.S.x + L.S.w, y, { px, align: 'right', color: C.ink, max: L.S.w * 0.2 });
    text(ctx, 'Score', L.S.x + L.S.w - L.S.w * 0.2 - 16 * L.u, y, { px: 28 * L.u, align: 'right', color: C.dim, weight: 500, max: L.S.w * 0.15 });
  }
  if (outcome) text(ctx, outcome, L.board.x + L.board.w / 2, L.outY, { px: 44 * L.u, align: 'center', color: C.ink, max: L.S.w });
}

export function drawCaption(ctx, L, caption) {
  if (!caption) return;
  const px = 40 * L.u, gap = px * 1.25, words = caption.split(' '), lines = [];
  ctx.font = `700 ${px}px ${FONT}`;
  for (const word of words) {
    const last = lines.at(-1);
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= L.S.w) lines[lines.length - 1] = `${last} ${word}`; else lines.push(word);
  }
  const bottom = L.S.y + L.S.h - px * 0.3;
  lines.forEach((ln, i) => text(ctx, ln, L.w / 2, bottom - (lines.length - 1 - i) * gap, { px, align: 'center', max: L.S.w }));
}

// The loop diagram: two boxes and two arrows, side by side on a wide frame and stacked on a phone one. `hot` is 'pick' or 'answer'.
export function drawRing(ctx, L, { hot, pickText, answerText }) {
  const bw = L.S.w * (L.wide ? 0.3 : 0.34), bh = 130 * L.u, y0 = L.S.y + 110 * L.u, gap = 150 * L.u;
  const a = { x: L.wide ? L.S.x + L.S.w * 0.08 : L.S.x, y: y0 };
  const b = L.wide ? { x: L.S.x + L.S.w * 0.92 - bw, y: y0 } : { x: L.S.x, y: y0 + bh + gap };
  const box = (p, name, role, on) => {
    ctx.beginPath(); ctx.roundRect(p.x, p.y, bw, bh, 16 * L.u); ctx.fillStyle = C.chip; ctx.fill();
    ctx.lineWidth = on ? 5 : 2; ctx.strokeStyle = on ? C.door : C.dim; ctx.stroke();
    text(ctx, name, p.x + bw / 2, p.y + bh * 0.46, { px: 40 * L.u, align: 'center', max: bw * 0.9 });
    text(ctx, role, p.x + bw / 2, p.y + bh * 0.8, { px: 28 * L.u, align: 'center', color: C.dim, weight: 500, max: bw * 0.9 });
  };
  box(a, 'The explorer', 'the agent', hot === 'pick');
  box(b, 'The temple', 'the environment', hot === 'answer');
  const line = (x1, y1, x2, y2, on) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineWidth = on ? 6 : 3; ctx.lineCap = 'round'; ctx.strokeStyle = on ? C.door : C.dim; ctx.stroke();
    const k = 18 * L.u, ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - k * Math.cos(ang - 0.45), y2 - k * Math.sin(ang - 0.45)); ctx.lineTo(x2 - k * Math.cos(ang + 0.45), y2 - k * Math.sin(ang + 0.45)); ctx.closePath(); ctx.fillStyle = on ? C.door : C.dim; ctx.fill();
  };
  const label = (t, x, y, on, align, max) => text(ctx, t, x, y, { px: 32 * L.u, align, color: on ? C.door : C.dim, max });
  if (L.wide) {
    const ya = y0 + bh * 0.3, yb = y0 + bh * 0.72, x1 = a.x + bw + 20 * L.u, x2 = b.x - 20 * L.u, mid = (x1 + x2) / 2, max = x2 - x1;
    line(x1, ya, x2, ya, hot === 'pick'); line(x2, yb, x1, yb, hot === 'answer');
    label(pickText, mid, ya - 16 * L.u, hot === 'pick', 'center', max); label(answerText, mid, yb + 44 * L.u, hot === 'answer', 'center', max);
  } else {
    const mx = a.x + bw * 0.3, nx = a.x + bw * 0.7, y1 = a.y + bh + 14 * L.u, y2 = b.y - 14 * L.u, lx = a.x + bw + 30 * L.u, max = L.S.x + L.S.w - lx;
    line(mx, y1, mx, y2, hot === 'pick'); line(nx, y2, nx, y1, hot === 'answer');
    label(pickText, lx, y1 + gap * 0.4, hot === 'pick', 'left', max); label(answerText, lx, y1 + gap * 0.85, hot === 'answer', 'left', max);
  }
}
