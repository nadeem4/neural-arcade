// The top-down yard board's names. Map metres have x to the right and y up; the slab sits on the open ground in front of the station, centred on x 0 and z 1.5.
const CENTRE_Z = 1.5, PAD = 8;

export const yardXZ = (x, y, [W, H]) => [x - W / 2, CENTRE_Z + H / 2 - y];

// The scale (pixels a metre) and the pixel offset of the yard's top-left corner inside `area`, with X and Y turning map metres into pixels.
export const fit = ({ x, y, w, h }, [W, H]) => {
  const s = Math.min((w - PAD) / W, (h - PAD) / H), ox = x + (w - s * W) / 2, oy = y + (h - s * H) / 2;
  return { s, ox, oy, X: m => ox + m * s, Y: m => oy + (H - m) * s };
};

// A tap (CSS pixels from the canvas's top-left corner) as yard metres, held to the yard.
export const metres = (pt, area, yard) => {
  const { s, ox, oy } = fit(area, yard), [W, H] = yard;
  return { x: Math.max(0, Math.min(W, (pt.x - ox) / s)), y: Math.max(0, Math.min(H, H - (pt.y - oy) / s)) };
};

const INK = '#8fd3ff', GOLD = '#ffcf5a', DIM = '#b9aecb';

// The marks the lesson hands over, drawn on the 2D canvas over the slab: the dashed route, the trail, one 2 px dot for each guess, the beacon with the ring of its last reading, and a line of words in the yard's bottom-left corner.
export const paintMarks = (g, { s, ox, oy, X, Y }, [, H], { route, trail, dots, beacon, ring, note }) => {
  g.lineWidth = 1; g.strokeStyle = 'rgba(184,174,203,.35)'; g.setLineDash([4, 5]); g.beginPath();
  route.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
  g.stroke(); g.setLineDash([]);
  g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath();
  trail.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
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
