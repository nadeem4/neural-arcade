// The chest room of lessons 3 and 4: three chests against the back wall of a stone room, the explorer in front.
// makeChestRoom(canvas) returns `reset`, `showOpen(i, payout, ms)`, `wait(ms)` and `onTap`, which the page sets to take a tap on a chest (its index).
import { loadArt, CELL, TW, TH, TOP_Y as TOP } from './render.js';

const ART_URL = new URL('./art/', import.meta.url).href;
const NR = 3, NC = 5, EW = 64, EH = 96, EK = 1.35, SPOT = [2, 4];
const NAMES = ['Left', 'Middle', 'Right'];
const Q = (r, c, h = 0) => [(c - r) * 64, (c + r) * 32 - h];
const mid = (r, c) => Q(r + 0.5, c + 0.5);
const chestSpot = i => Q(0.55, i + 1.5, 14);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const fit = (b, a) => {
  const v = { ...b };
  if (v.w / v.h < a) { const w = v.h * a; v.x -= (w - v.w) / 2; v.w = w; } else { const h = v.w / a; v.y -= (h - v.h) / 2; v.h = h; }
  return v;
};
const WORLD = (() => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const [x, y] = mid(r, c); x0 = Math.min(x0, x - 64); x1 = Math.max(x1, x + 64); y0 = Math.min(y0, y - 150); y1 = Math.max(y1, y + 50); }
  return { x: x0 - 10, y: y0 - 10, w: x1 - x0 + 20, h: y1 - y0 + 20 };
})();

const ic = d => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const KEY = ic('<circle cx="4.8" cy="11.2" r="2.8"/><path d="M6.8 9.2 13.5 2.5M11 5l2 2M9 7l1.6 1.6"/>');
const COIN = ic('<circle cx="8" cy="8" r="5.8"/><circle cx="8" cy="8" r="2.4"/>');

// A chip's text with its icon in front: a key before every key count, a coin before the gold.
export const chipHtml = text => (/key/i.test(text) ? KEY : /^Gold/.test(text) ? COIN : '') + text;

function glow(c, x, y, rad, inner) {
  const g = c.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, inner); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
}

export function makeChestRoom(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, view = null, art = null, onScreen = true;
  const hero = { face: 0 }, lids = [0, 1, 2].map(() => ({ t0: -1e9, dur: 1 })), pops = [];

  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 3); W = canvas.clientWidth; H = canvas.clientHeight;
    const w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(H * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (W) view = fit(WORLD, W / H);
  };
  const wait = ms => new Promise(ok => (still || ms <= 0 ? ok() : setTimeout(ok, ms)));
  const room = {
    onTap: null,
    wait,
    reset() { lids.forEach((l, i) => { lids[i] = { t0: -1e9, dur: 1 }; }); pops.length = 0; hero.face = 0; },
    showOpen(i, payout, ms = 900) {
      const now = performance.now();
      lids[i] = { t0: now, dur: ms };
      pops.push({ i, text: '+' + payout, t0: now, dur: ms });
      hero.face = i === 2 ? 0 : 6;
    },
  };
  canvas.addEventListener('click', e => {
    if (!view || !room.onTap) return;
    const b = canvas.getBoundingClientRect(), k = view.w / b.width, x = view.x + (e.clientX - b.left) * k, y = view.y + (e.clientY - b.top) * k;
    const d = [0, 1, 2].map(i => Math.hypot(chestSpot(i)[0] - x, chestSpot(i)[1] - y)), best = Math.min(...d);
    if (best < 38) room.onTap(d.indexOf(best));
  });

  const tile = (i, [x, y]) => ctx.drawImage(art.tiles, i * TW, 0, TW, TH, x - 64, y - TOP, TW, TH);
  const poly = (pts, fillStyle) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fillStyle; ctx.fill(); };
  const lidAt = (l, now) => {
    const u = (now - l.t0) / l.dur;
    return u < 0 || u >= 1 ? 0 : still ? 1 : u < 0.2 ? u / 0.2 : u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25;
  };
  function drawChest(i, lid) {
    const r0 = 0.55, c0 = i + 1.5, hr = 0.22, hc = 0.3, h = 22, lh = 9, P = (dr, dc, z) => Q(r0 + dr, c0 + dc, z);
    poly([P(hr, -hc, 0), P(hr, hc, 0), P(hr, hc, h), P(hr, -hc, h)], '#8a5a2b');
    poly([P(-hr, hc, 0), P(hr, hc, 0), P(hr, hc, h), P(-hr, hc, h)], '#6a4220');
    if (lid < 0.03) {
      poly([P(hr, -hc, h), P(hr, hc, h), P(hr, hc, h + lh), P(hr, -hc, h + lh)], '#9a6630');
      poly([P(-hr, hc, h), P(hr, hc, h), P(hr, hc, h + lh), P(-hr, hc, h + lh)], '#7a4f26');
      poly([P(-hr, -hc, h + lh), P(hr, -hc, h + lh), P(hr, hc, h + lh), P(-hr, hc, h + lh)], '#b88445');
    } else {
      poly([P(-hr, -hc, h), P(hr, -hc, h), P(hr, hc, h), P(-hr, hc, h)], '#2a1a0c');
      const a = lid * 1.85, fr = -hr + 2 * hr * Math.cos(a), fz = h + 46 * Math.sin(a);
      poly([P(-hr, -hc, h), P(-hr, hc, h), P(fr, hc, fz), P(fr, -hc, fz)], '#7a4f26');
      ctx.globalCompositeOperation = 'lighter';
      const [gx, gy] = P(0, 0, h + 4); glow(ctx, gx, gy, 70 * lid, 'rgba(255,200,80,.75)');
      ctx.globalCompositeOperation = 'source-over';
    }
    poly([P(hr, -0.05, 0), P(hr, 0.05, 0), P(hr, 0.05, h + (lid < 0.03 ? lh : 0)), P(hr, -0.05, h + (lid < 0.03 ? lh : 0))], '#e0b04a');
  }
  function pill(text, x, y, bg, fg) {
    ctx.font = '700 14px "Schibsted Grotesk", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 17, h = 24;
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.fillStyle = fg; ctx.fillText(text, x, y + 0.5);
  }

  const items = [];
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
    const p = mid(r, c);
    if (c === 0) items.push([r + c - 0.9, () => tile(CELL.wallE, p)]);
    if (r === 0) items.push([r + c - 0.9, () => tile(CELL.wallS, p)]);
    items.push([r + c, () => tile(CELL.stone, p)]);
  }
  for (let i = 0; i < 3; i++) items.push([i + 1.5, now => drawChest(i, lidAt(lids[i], now))]);
  {
    const [hx, hy] = mid(...SPOT);
    items.push([SPOT[0] + SPOT[1] + 0.5, () => ctx.drawImage(art.explorer, 0, hero.face / 2 * EH, EW, EH, hx - 32 * EK, hy - 74 * EK, EW * EK, EH * EK)]);
  }
  items.sort((a, b) => a[0] - b[0]);

  function frame() {
    if (!canvas.isConnected) return;
    requestAnimationFrame(frame);
    if (!W) size();
    if (!W || !art || !onScreen) return;
    const now = performance.now(), k = W / view.w * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#07080d'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k, 0, 0, k, -view.x * k, -view.y * k);
    for (const [, draw] of items) draw(now);
    const s = W / view.w, px = ([x, y]) => [(x - view.x) * s, (y - view.y) * s];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    NAMES.forEach((n, i) => { const [x, y] = px(chestSpot(i)); pill(n, x, y - 52 * s, 'rgba(233,237,242,.92)', '#0f1319'); });
    for (let j = pops.length - 1; j >= 0; j--) {
      const o = pops[j], u = (now - o.t0) / o.dur;
      if (u >= 1) { pops.splice(j, 1); continue; }
      const [x, y] = px(chestSpot(o.i)), rise = still ? 0 : Math.min(1, u * 1.6) * 38 * s;
      ctx.globalAlpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
      pill(o.text, x, y - 80 * s - rise, '#ffcf5a', '#2a1a00');
      ctx.globalAlpha = 1;
    }
  }

  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(canvas);
  new ResizeObserver(size).observe(canvas);
  loadArt(ART_URL).then(a => { art = a; });
  requestAnimationFrame(frame);
  return room;
}
