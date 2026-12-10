import { R } from './robot.js';

// The top-down yard board's names. Map metres have x to the right and y up; the slab sits on the open ground in front of the station, centred on x 0 and z 1.5.
const CENTRE_Z = 1.5, PAD = 8;

export const yardXZ = (x, y, [W, H]) => [x - W / 2, CENTRE_Z + H / 2 - y];

// The scale (pixels a metre) and the pixel offset of the yard's top-left corner inside `area`, with X and Y turning map metres into pixels.
export const fit = ({ x, y, w, h }, [W, H]) => {
  const s = Math.min((w - PAD) / W, (h - PAD) / H), ox = x + (w - s * W) / 2, oy = y + (h - s * H) / 2;
  return { s, ox, oy, X: m => ox + m * s, Y: m => oy + (H - m) * s };
};

// A pointer (CSS pixels from the canvas's top-left corner) as yard metres, y up, not held to the yard: a drag may leave the board.
export const boardPoint = (pt, area, yard) => {
  const { s, ox, oy } = fit(area, yard);
  return { x: (pt.x - ox) / s, y: yard[1] - (pt.y - oy) / s };
};

// A tap as yard metres, held to the yard.
export const metres = (pt, area, yard) => {
  const { x, y } = boardPoint(pt, area, yard), [W, H] = yard;
  return { x: Math.max(0, Math.min(W, x)), y: Math.max(0, Math.min(H, y)) };
};

// Starts a new path through points in map metres (or pixels, with the default X and Y) and leaves it open for the caller to stroke.
const poly = (g, pts, X = v => v, Y = X) => {
  g.beginPath();
  pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y)));
};

const INK = '#8fd3ff', GOLD = '#ffcf5a', DIM = '#b9aecb';

// The marks the lesson hands over, drawn on the 2D canvas over the slab: the dashed route, the trail, one 2 px dot for each guess, the beacon with the ring of its last reading, and a line of words in the yard's bottom-left corner.
export const paintMarks = (g, { s, ox, oy, X, Y }, [, H], { route, trail, dots, beacon, ring, note }) => {
  g.lineWidth = 1; g.strokeStyle = 'rgba(184,174,203,.35)'; g.setLineDash([4, 5]);
  poly(g, route, X, Y);
  g.stroke(); g.setLineDash([]);
  g.strokeStyle = INK; g.lineWidth = 1.5;
  poly(g, trail, X, Y);
  g.stroke();
  if (beacon) {
    g.fillStyle = GOLD; g.fillRect(X(beacon.x) - 6, Y(beacon.y) - 6, 12, 12);
    if (ring > 0) {
      g.strokeStyle = GOLD; g.globalAlpha = .45; g.lineWidth = 1; g.beginPath();
      g.arc(X(beacon.x), Y(beacon.y), ring * s, 0, 2 * Math.PI); g.stroke(); g.globalAlpha = 1;
    }
  }
  g.fillStyle = INK;
  for (const p of dots) g.fillRect(X(p.x) - 1, Y(p.y) - 1, 2, 2);
  g.fillStyle = DIM; g.font = '500 12px ui-monospace, monospace';
  g.fillText(note, ox + 6, oy + s * H - 6);
};

const BLUE = 'rgba(143,211,255,.28)', RED = '#ff7a6b';

// A room of square tiles numbered along each row from the top left, drawn over the slab: the opened tiles, a gold outline on the crates the learner placed, the way as a line through the tile middles, the goal's ring, and one line of words along the bottom edge.
export const paintGrid = (g, { s, ox, oy, X }, [W, H], { opened, mine, path, goal, note }) => {
  const px = i => X(i % W), py = i => oy + (i / W | 0) * s, mid = i => [px(i) + s / 2, py(i) + s / 2];
  g.fillStyle = BLUE;
  for (const i of opened) g.fillRect(px(i) + 1, py(i) + 1, s - 2, s - 2);
  g.strokeStyle = GOLD; g.lineWidth = 1;
  for (const i of mine) g.strokeRect(px(i) + 2.5, py(i) + 2.5, s - 5, s - 5);
  if (path) { g.strokeStyle = INK; g.lineWidth = Math.max(2, s / 5); poly(g, path.map(mid)); g.stroke(); }
  g.strokeStyle = g.fillStyle = GOLD; g.lineWidth = 2;
  g.beginPath(); g.arc(...mid(goal), s * .34, 0, 7); g.stroke();
  g.beginPath(); g.arc(...mid(goal), s * .12, 0, 7); g.fill();
  if (note) { g.fillStyle = RED; g.font = '500 12px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(note, ox + s * W / 2, oy + s * H - 6); g.textAlign = 'start'; }
};

// A path to follow, drawn over the slab: a faint band as wide as the limit either side, the dashed path, the robot's trace, the line from the robot to the point it aims at with a ring on it, and the label of the goal.
export const paintFollow = (g, { s, X, Y }, _, { path, band, trace, from, aim, goal }) => {
  const line = (pts, w, col, dash = []) => {
    g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.lineJoin = g.lineCap = 'round';
    poly(g, pts, X, Y); g.stroke(); g.setLineDash([]);
  };
  line(path, band * s, 'rgba(255,255,255,.12)'); line(path, 2, DIM, [6, 5]); line(trace, 2.5, INK);
  g.strokeStyle = GOLD; g.lineWidth = 1; g.beginPath(); g.moveTo(X(from[0]), Y(from[1])); g.lineTo(X(aim[0]), Y(aim[1])); g.stroke();
  g.beginPath(); g.arc(X(aim[0]), Y(aim[1]), 5, 0, 7); g.stroke();
  g.fillStyle = GOLD; g.font = '500 12px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(goal.label, X(goal.x), Y(goal.y) + 14); g.textAlign = 'start';
};

const LINE = { demo: 'rgba(255,207,90,.35)', now: INK, ok: INK, bad: RED, wall: DIM, mid: 'rgba(255,255,255,.3)', goal: GOLD };

// Paths of the hand over the slab, each of a kind (a past demonstration, the one being made, a test that reached the shelf or missed it, and for a corridor its wall, its dashed middle and its gold end line), the dots on their ends, and, when there is a shelf, its ring as wide as the reach and its label.
export const paintTrails = (g, { s, X, Y }, _, { lines, dots, shelf, reach, label }) => {
  g.lineJoin = g.lineCap = 'round'; g.lineWidth = 2;
  for (const { pts, kind } of lines) { g.strokeStyle = LINE[kind]; g.setLineDash(kind === 'mid' ? [6, 6] : []); poly(g, pts, X, Y); g.stroke(); }
  g.setLineDash([]);
  for (const d of dots) { g.fillStyle = d.kind === 'bad' ? RED : GOLD; g.beginPath(); g.arc(X(d.x), Y(d.y), 4, 0, 7); g.fill(); }
  if (!shelf) return;
  g.strokeStyle = GOLD; g.lineWidth = 1; g.setLineDash([4, 4]); g.beginPath(); g.arc(X(shelf[0]), Y(shelf[1]), reach * s, 0, 7); g.stroke(); g.setLineDash([]);
  g.fillStyle = DIM; g.font = '500 12px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(label, X(shelf[0]), Y(shelf[1]) + reach * s + 16); g.textAlign = 'start';
};

// Six bars stacked over the slab, one for each layer of the stack: a gold bar when the layer is on and a dark one when it is off, with its name and lessons inside, a red outline and a word on the right where `tag` is set, and the title above. Every word is held to the bar by a maximum width.
const BAR_OFF = '#2f2542', BAR_INK = '#241c33';
export const paintBars = (g, { s, ox, oy }, [W, H], { title, bars }) => {
  const w = s * W, top = oy + 20, bh = Math.max(22, (s * H - 20) / bars.length - 4);
  g.font = '500 12px ui-monospace, monospace'; g.textAlign = 'left'; g.fillStyle = DIM; g.fillText(title, ox, oy + 12, w);
  bars.forEach(({ name, lessons, on, tag }, i) => {
    const y = top + i * (bh + 4), one = bh < 34, ty = y + (one ? bh / 2 + 4 : 15);
    g.fillStyle = on ? GOLD : BAR_OFF; g.fillRect(ox, y, w, bh);
    if (tag) { g.strokeStyle = RED; g.lineWidth = 2; g.strokeRect(ox + 1, y + 1, w - 2, bh - 2); }
    g.font = `500 ${one ? 11 : 12}px ui-monospace, monospace`; g.fillStyle = on ? BAR_INK : DIM;
    g.fillText(name, ox + 8, ty, tag && one ? w - 24 - tag.length * 6.6 : w - 16);
    if (!one) g.fillText(`Lessons ${lessons}`, ox + 8, y + 29, w - 16);
    if (tag) { g.fillStyle = on ? BAR_INK : RED; g.textAlign = 'right'; g.fillText(tag, ox + w - 8, one ? ty : y + 29, tag.length * 6.6 + 4); g.textAlign = 'left'; }
  });
};

// Which body the board shows: the robot unless `top` was given the cart, and neither while there is no place to draw it.
export const bodiesOf = at => ({ robot: !!at && at.body !== 'cart', cart: !!at && at.body === 'cart' });

// Four objects on the table and the body's way to the one it chose, drawn over the slab: each object is a shape of one of five colours (`col` 0 to 4: red, blue, green, yellow, pink) for its kind (`kind` 0 to 4: square, circle, wide block, tall block, triangle) with its name below, the target one ringed in gold, and a line from `from` to `to` when there is a choice.
const TABLE_COLOURS = ['#e5484d', '#4aa3ff', '#46c37b', '#ffd34d', '#ff8ad8'];
export const paintTable = (g, { s, X, Y }, [W, H], { objs, from, to, say, verdict }) => {
  g.strokeStyle = DIM; g.lineWidth = 1; g.strokeRect(X(0), Y(H), W * s, H * s);
  const R = s * .26;
  if (from && to) { g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(X(from[0]), Y(from[1])); g.lineTo(X(to[0]), Y(to[1])); g.stroke(); }
  g.font = '500 12px ui-monospace, monospace'; g.textAlign = 'center';
  for (const { x, y, col, kind, name, target } of objs) {
    const cx = X(x), cy = Y(y);
    g.fillStyle = TABLE_COLOURS[col];
    if (kind === 0) g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    else if (kind === 1) { g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); }
    else if (kind === 2) g.fillRect(cx - R * 1.4, cy - R * .7, R * 2.8, R * 1.4);
    else if (kind === 3) g.fillRect(cx - R * .6, cy - R * 1.2, R * 1.2, R * 2.4);
    else { g.beginPath(); g.moveTo(cx, cy - R); g.lineTo(cx + R, cy + R); g.lineTo(cx - R, cy + R); g.fill(); }
    if (target) { g.strokeStyle = GOLD; g.lineWidth = 2; g.strokeRect(cx - R * 1.6, cy - R * 1.5, R * 3.2, R * 3); }
    g.fillStyle = DIM; g.fillText(name, cx, cy + R * 1.5 + 14);
  }
  if (say) { g.textAlign = 'start'; g.fillStyle = DIM; g.fillText(say, X(0), Y(H) - 6); }
  if (verdict) { g.textAlign = 'start'; g.fillStyle = verdict.ok ? INK : RED; g.fillText(verdict.text, X(0), Y(0) + 16); }
  g.textAlign = 'start';
};

// A workshop and the picture a camera takes of it, drawn over the slab: the workshop's frame (the left square, `side` metres), the shelf, the path so far and its end dot, and beside the frame the camera picture, `cells` by `cells` squares of two channels (the hand in blue, the shelf in gold), brighter where the number is larger.
export const paintCamera = (g, { s, X, Y }, [W], { side, shelf, path, ok, pic, cells, label }) => {
  g.strokeStyle = DIM; g.lineWidth = 1; g.strokeRect(X(0), Y(side), side * s, side * s);
  if (shelf) { g.fillStyle = GOLD; g.fillRect(X(shelf[0]) - s * .2, Y(shelf[1]) - s * .2, s * .4, s * .4); }
  if (path.length) {
    g.strokeStyle = ok === false ? RED : INK; g.lineWidth = 2; g.lineJoin = g.lineCap = 'round'; poly(g, path, X, Y); g.stroke();
  }
  const gap = .2, size = (W - side - 2 * gap) / cells, left = side + gap, top = side - gap;
  for (let c = 0; c < 2; c++) for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
    const v = pic[c * cells * cells + i * cells + j];
    if (!v) continue;
    g.fillStyle = c ? GOLD : INK; g.globalAlpha = Math.min(1, v) * (c ? .9 : .8);
    g.fillRect(X(left + i * size), Y(top - j * size), size * s - 1, size * s - 1);
  }
  g.globalAlpha = 1; g.strokeStyle = DIM; g.strokeRect(X(left), Y(top), size * cells * s, size * cells * s);
  g.fillStyle = DIM; g.font = '500 12px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(label, X(left + size * cells / 2), Y(top - size * cells) + 16); g.textAlign = 'start';
};

// The wheel dropped onto the spring floor, side on over the slab: the floor line and the wheel at height `z` metres above it, with the height drawn EXAG times taller so a few millimetres show, and a line of words along the bottom.
const FLOOR = .35, EXAG = 5;
export const paintWheel = (g, { s, ox, oy, X, Y }, [W, H], { z, note }) => {
  g.strokeStyle = DIM; g.lineWidth = 2; g.beginPath(); g.moveTo(X(0), Y(FLOOR)); g.lineTo(X(W), Y(FLOOR)); g.stroke();
  g.fillStyle = GOLD; g.beginPath(); g.arc(X(W / 2), Y(Math.max(R, Math.min(H - R, FLOOR + R + EXAG * z))), R * s, 0, 7); g.fill();
  g.fillStyle = DIM; g.font = '500 12px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(note, ox + s * W / 2, oy + s * H - 6); g.textAlign = 'start';
};
