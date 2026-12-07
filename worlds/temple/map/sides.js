const R = 22, GAP = 8;

const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
const circle = p => ({ l: p.x - R, r: p.x + R, t: p.y - R, b: p.y + R });
const label = (p, left) => (left
  ? { l: p.x - R - GAP - p.w, r: p.x - R - GAP, t: p.y - R, b: p.y + R }
  : { l: p.x + R + GAP, r: p.x + R + GAP + p.w, t: p.y - R, b: p.y + R });

// pins: { x, y, w } circle centre and label width. Returns, per pin, whether its label goes left of the circle so no label covers another pin or label.
export function sides(pins) {
  const placed = [], out = pins.map(() => false);
  const circles = pins.map(circle);
  [...pins.keys()].sort((a, b) => pins[a].y - pins[b].y).forEach(i => {
    const right = label(pins[i], false);
    const blocked = [...circles.filter((_, k) => k !== i), ...placed];
    out[i] = blocked.some(b => hit(right, b));
    placed.push(out[i] ? label(pins[i], true) : right);
  });
  return out;
}
