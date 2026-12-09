export const L1 = .3, L2 = .25, REACH = L1 + L2;

export const fk = (a, b) => ({ x: L1 * Math.cos(a) + L2 * Math.cos(a + b), y: L1 * Math.sin(a) + L2 * Math.sin(a + b) });

// The joint angles that put the hand on a point, with the elbow bent up and bent down, or null where the arm cannot reach.
export const ik = ({ x, y }) => {
  const c = (x * x + y * y - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  if (Math.abs(c) > 1 + 1e-9) return null;
  const e = Math.acos(Math.max(-1, Math.min(1, c)));
  const at = b => ({ a: Math.atan2(y, x) - Math.atan2(L2 * Math.sin(b), L1 + L2 * Math.cos(b)), b });
  return { up: at(-e), down: at(e) };
};

// The side view's pixels a metre (k) and where the shoulder sits (ox, oy) inside `area`, which holds the reach with room for the shelf; unframe reads a pixel back as arm metres.
export const frame = a => {
  const k = Math.min(a.w / .8, a.h / .7);
  return { k, ox: a.x + (a.w - .8 * k) / 2 + .1 * k, oy: a.y + (a.h - .7 * k) / 2 + .6 * k };
};

export const unframe = ({ k, ox, oy }, p) => ({ x: (p.x - ox) / k, y: (oy - p.y) / k });

// The words beside the arm's elbows over the side view: each label at arm metres `frame` turns into pixels, moved `dy` pixels down.
export const paintArm = (g, { k, ox, oy }, _, { labels }) => {
  g.fillStyle = '#b9aecb'; g.font = '500 12px ui-monospace, monospace'; g.textAlign = 'center';
  for (const { text, x, y, dy } of labels) g.fillText(text, ox + x * k, oy - y * k + dy);
  g.textAlign = 'start';
};
