// The 2D overlay of the record page, drawn over the stage: score chips, the outcome line, the loop diagram and the caption, in the site's type. Pure functions of a 2D context and numbers; no transforms.
import { MAX_TURN } from '../worlds/temple/map/layout.js';

const FONT = '"Schibsted Grotesk", "Segoe UI", sans-serif';
const C = { door: '#ffcf5a', ink: '#ecedf3', dim: '#a0a9b4', chip: '#161b23' };

// The 5% safe rectangle, and the rectangle of the frame the stage may fill: below the chips (or the loop diagram) and above the caption.
export function layout(w, h, ring = false) {
  const wide = w >= h, u = Math.min(w, h) / 1080;
  const S = { x: w * 0.05, y: h * 0.05, w: w * 0.9, h: h * 0.9 };
  const top = S.y + (ring ? S.h * 0.4 : 150 * u), bottom = h - (S.y + S.h) + 230 * u;
  return { w, h, wide, u, S, chipY: S.y + 28 * u, outY: S.y + 124 * u, pad: [top, bottom, wide ? 0.07 * w : 0], turn: wide ? -MAX_TURN : MAX_TURN };
}

export function text(ctx, t, x, y, { px, align = 'left', color = C.ink, weight = 700, max = Infinity }) {
  let size = px;
  ctx.font = `${weight} ${size}px ${FONT}`;
  while (size > 8 && ctx.measureText(t).width > max) { size -= 1; ctx.font = `${weight} ${size}px ${FONT}`; }
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color;
  ctx.fillText(t, x, y);
}

// Left chip (try or turn), the score on the right and an optional outcome line under them.
export function drawChips(ctx, L, { chip, score, outcome }) {
  const px = 40 * L.u, y = L.chipY + px;
  text(ctx, chip, L.S.x, y, { px, color: C.door, max: L.S.w * 0.6 });
  if (score) {
    text(ctx, score, L.S.x + L.S.w, y, { px, align: 'right', color: C.ink, max: L.S.w * 0.2 });
    text(ctx, 'Score', L.S.x + L.S.w - L.S.w * 0.2 - 16 * L.u, y, { px: 28 * L.u, align: 'right', color: C.dim, weight: 500, max: L.S.w * 0.15 });
  }
  if (outcome) text(ctx, outcome, L.S.x, L.outY, { px: 44 * L.u, color: C.ink, max: L.S.w });
}

export const clear = (ctx, w, h) => ctx.clearRect(0, 0, w, h);

export function drawHud(ctx, L, hud) {
  if (!hud) return;
  drawChips(ctx, L, hud);
  if (hud.ring) drawRing(ctx, L, hud.ring);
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
