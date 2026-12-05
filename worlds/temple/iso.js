// Shared by the lesson rooms drawn in canvas code (corridor-view.js, chest-view.js): the isometric grid, the view fit and the light glow.
export const Q = (r, c, h = 0) => [(c - r) * 64, (c + r) * 32 - h];
export const mid = (r, c) => Q(r + 0.5, c + 0.5);
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const fit = (b, a) => {
  const v = { ...b };
  if (v.w / v.h < a) { const w = v.h * a; v.x -= (w - v.w) / 2; v.w = w; } else { const h = v.w / a; v.y -= (h - v.h) / 2; v.h = h; }
  return v;
};

export function glow(c, x, y, rad, inner) {
  const g = c.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, inner); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
}
