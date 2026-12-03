// The temple corridor of lessons 1 and 2, drawn across the box: the door lit, pits hidden in the dark until the explorer falls in one.
// makeCorridor(canvas) returns the stage the lesson's scenes drive: `scene` (light, badges, arrows), `place`, `walk`, `tween`, `wait`, `reset`.
import { loadArt, CELL, TW, TH, TOP_Y as TOP } from './render.js';
import { NR, NC, START, DOOR, MOVES, PITS, rc } from '../../concepts/learning-by-reward/sim.js';

const ART_URL = new URL('./art/', import.meta.url).href;
const EW = 64, EH = 96, EK = 1.35;
const Q = (r, c, h = 0) => [(c - r) * 64, (c + r) * 32 - h];
const mid = (r, c) => Q(r + 0.5, c + 0.5);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const fit = (b, a) => {
  const v = { ...b };
  if (v.w / v.h < a) { const w = v.h * a; v.x -= (w - v.w) / 2; v.w = w; } else { const h = v.w / a; v.y -= (h - v.h) / 2; v.h = h; }
  return v;
};
const WORLD = (() => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let s = 0; s < NR * NC; s++) { const [x, y] = mid(...rc(s)); x0 = Math.min(x0, x - 64); x1 = Math.max(x1, x + 64); y0 = Math.min(y0, y - 130); y1 = Math.max(y1, y + 50); }
  return { x: x0 - 20, y: y0 - 20, w: x1 - x0 + 40, h: y1 - y0 + 40 };
})();

function glow(c, x, y, rad, inner) {
  const g = c.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, inner); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
}

export function makeCorridor(canvas) {
  const ctx = canvas.getContext('2d'), shade = document.createElement('canvas'), sctx = shade.getContext('2d');
  let W = 0, H = 0, dpr = 1, view = null, art = null;
  const scene = { dark: 0.8, darkGoal: 0.8, lantern: true, lit: false, badges: false, found: new Set(), trail: new Map() };
  const hero = { r: 1, c: 0, face: 2, col: 0, fall: 0 };

  const place = (s, face = 2, fall = 0) => { [hero.r, hero.c] = rc(s); hero.face = face; hero.col = 0; hero.fall = fall; };
  const tween = (ms, fn) => new Promise(ok => {
    if (still || ms <= 0) { fn(1); return ok(); }
    const t0 = performance.now();
    requestAnimationFrame(function step(now) { const k = Math.min(1, Math.max(0, (now - t0) / ms)); fn(k); if (k < 1) requestAnimationFrame(step); else ok(); });
  });
  const wait = ms => tween(ms, () => {});
  async function walk(steps, ms, each) {
    for (const st of steps) {
      const [r0, c0] = rc(st.from), [r1, c1] = rc(st.s2), [, dr, dc] = MOVES[st.a];
      hero.face = [0, 4, 6, 2][st.a];
      if (st.s2 === st.from) await tween(ms * 0.7, k => { const b = Math.sin(k * Math.PI) * 0.18; hero.r = r0 + dr * b; hero.c = c0 + dc * b; });
      else await tween(ms, k => { hero.r = r0 + (r1 - r0) * k; hero.c = c0 + (c1 - c0) * k; hero.col = 1 + Math.floor(k * 9.99); });
      hero.r = r1; hero.c = c1; hero.col = 0;
      if (st.out === 'pit') { scene.found.add(st.s2); await tween(Math.max(260, ms), k => { hero.fall = k; }); }
      each?.(st);
    }
  }

  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight;
    const w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(H * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = shade.width = w; canvas.height = shade.height = h; }
    if (W) view = fit(WORLD, W / H);
  };
  const tile = (i, [x, y]) => ctx.drawImage(art.tiles, i * TW, 0, TW, TH, x - 64, y - TOP, TW, TH);
  const poly = (pts, fillStyle) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fillStyle; ctx.fill(); };
  function arrow(r, c, a) {
    const dr = MOVES[a][1], dc = MOVES[a][2], pr = -dc, pc = dr;
    ctx.beginPath();
    [[-0.2, 0.06], [0.04, 0.06], [0.04, 0.15], [0.24, 0], [0.04, -0.15], [0.04, -0.06], [-0.2, -0.06]]
      .forEach(([u, v], i) => { const [x, y] = Q(r + 0.5 + dr * u + pr * v, c + 0.5 + dc * u + pc * v); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,12,4,.75)'; ctx.stroke(); ctx.fillStyle = '#fff0d2'; ctx.fill();
  }
  const items = [];
  for (let s = 0; s < NR * NC; s++) {
    const [r, c] = rc(s), p = mid(r, c);
    if (c === 0) items.push([r + c - 0.9, () => tile(CELL.wallE, p)]);
    if (r === 0) items.push([r + c - 0.9, () => tile(CELL.wallS, p)]);
    items.push([r + c, () => {
      if (PITS.includes(s)) return poly([Q(r, c), Q(r, c + 1), Q(r + 1, c + 1), Q(r + 1, c)], '#050304');
      tile(s === DOOR ? CELL.stoneInset : CELL.stone, p);
      if (scene.trail.has(s)) arrow(r, c, scene.trail.get(s));
    }]);
  }
  items.sort((a, b) => a[0] - b[0]);

  function pill(text, wx, wy, bg, fg) {
    const k = W / view.w, x = (wx - view.x) * k, y = Math.max(14, (wy - view.y) * k);
    ctx.font = '700 13px "Schibsted Grotesk", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 17, h = 22;
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.fillStyle = fg; ctx.fillText(text, x, y + 0.5);
  }

  function frame(ts) {
    if (!canvas.isConnected) return;
    requestAnimationFrame(frame);
    if (!W) size();
    if (!W || !art || !onScreen) return;
    const t = still ? 0 : ts / 1000, flick = n => (still ? 1 : 0.93 + 0.07 * Math.sin(t * 7 + n));
    scene.dark += (scene.darkGoal - scene.dark) * (still ? 1 : 0.08);
    const k = W / view.w * dpr, world = c => c.setTransform(k, 0, 0, k, -view.x * k, -view.y * k);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#07080d'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    world(ctx);
    const [hx, hy] = mid(hero.r, hero.c), hd = Math.ceil(hero.r + hero.c - 0.001) + 0.5, seen = hero.fall < 1;
    let drawn = false;
    const drawHero = () => {
      drawn = true;
      if (!seen) return;
      ctx.globalAlpha = 1 - hero.fall;
      ctx.drawImage(art.explorer, hero.col * EW, hero.face / 2 * EH, EW, EH, hx - 32 * EK, hy - 74 * EK + hero.fall * 26, EW * EK, EH * EK);
      ctx.globalAlpha = 1;
    };
    for (const [depth, draw] of items) { if (!drawn && hd < depth) drawHero(); draw(); }
    if (!drawn) drawHero();

    const [dx, dy] = mid(...rc(DOOR)), shown = s => scene.lit || scene.found.has(s);
    sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalCompositeOperation = 'source-over'; sctx.clearRect(0, 0, shade.width, shade.height);
    sctx.fillStyle = `rgba(5,6,14,${scene.dark})`; sctx.fillRect(0, 0, shade.width, shade.height);
    world(sctx); sctx.globalCompositeOperation = 'destination-out';
    glow(sctx, dx + 30, dy - 10, 120, 'rgba(0,0,0,.8)');
    for (const s of PITS) if (shown(s)) { const [x, y] = mid(...rc(s)); glow(sctx, x, y, 80, 'rgba(0,0,0,.7)'); }
    if (seen) glow(sctx, hx, hy - 40, (scene.lantern ? 175 : 70) * flick(9), scene.lantern ? 'rgba(0,0,0,.92)' : 'rgba(0,0,0,.45)');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(shade, 0, 0);

    world(ctx); ctx.globalCompositeOperation = 'lighter';
    for (const s of PITS) if (shown(s)) { const [x, y] = mid(...rc(s)); glow(ctx, x, y + 4, 50 * flick(s), 'rgba(230,60,20,.6)'); }
    glow(ctx, dx + 10, dy - 6, 110 * flick(3), 'rgba(255,190,70,.45)');
    if (seen && scene.lantern) glow(ctx, hx, hy - 40, 100, 'rgba(255,190,110,.2)');
    ctx.globalCompositeOperation = 'source-over';

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (scene.badges) {
      pill('+10', dx + 50, dy + 36, '#ffcf5a', '#2a1a00');
      for (const s of PITS) if (shown(s)) { const [x, y] = mid(...rc(s)); pill('\u221210', x, y - 6, 'rgba(255,120,90,.95)', '#2a0700'); }
    }
  }

  let onScreen = true;
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(canvas);
  new ResizeObserver(size).observe(canvas);
  loadArt(ART_URL).then(a => { art = a; });
  requestAnimationFrame(frame);
  return { scene, place, walk, tween, wait, reset: () => place(START) };
}
