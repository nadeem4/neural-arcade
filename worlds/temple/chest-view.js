// The chest room of lessons 3 and 4, drawn across the temple stage's box: three chests against the back wall, the explorer in front.
// makeChestRoom(canvas, glCanvas, stop) is the view mountStage drives (the interface is in index.js). The lessons add lit([...]) (the chests that may be opened wear a gold label),
// walkTo(i), open(i, payout), flick(i, coins) (a quick lid and coins) and at(i) (stand in front of a chest).
// Where WebGL 2 works the room is the temple's own chest room `stop`, drawn by the scene behind the canvas (lens.js): the chests' lids open there, the explorer walks the floor, and this canvas draws only the labels, glows and coins. The map view and a browser without WebGL 2 draw the whole room here.
import { loadArt, CELL, TW, TH, TOP_Y as TOP } from './draw.js';
import { Q, still, glow } from './iso.js';
import { ROOMS } from './rooms.js';
import { makeLens, chestCols } from './lens.js';

const ART_URL = new URL('./art/', import.meta.url).href;
const EW = 64, EH = 96, EK = 1.35, { nR: NR, nC: NC, names: NAMES } = ROOMS['chest-room'];
const CR = 0.62, CC = [0.95, 2.5, 4.05], STAND = 1.72;
const WORLD = { x: -NR * 64 - 8, y: -124, w: (NR + NC) * 64 + 16, h: (NR + NC) * 32 + 168 };

const LID_OPEN = 1.9;

export function makeChestRoom(canvas, gl, stop) {
  const ctx = canvas.getContext('2d'), shade = document.createElement('canvas'), sctx = shade.getContext('2d');
  const canTurn = stop !== undefined && !!gl.getContext('webgl2');
  // While the 3D room loads the box stays dark, so the 2D room never shows first and swaps.
  let waiting = canTurn;
  let W = 0, dpr = 1, art = null, K = 1, OX = 0, OY = 0, onScreen = true, lit = [false, false, false], lens = null, flat = false, putAt = '', lidAt3 = null, stats = ['', '', ''], paid = null;
  const want = { t: 0, b: 0, r: 0 }, pad = { t: 0, b: 0, r: 0 };
  const hero = { r: STAND, c: CC[1], face: 0, col: 0 };
  const lids = [0, 1, 2].map(() => ({ t0: -1e9, dur: 1 })), coins = [];
  const toScreen = ([x, y]) => [x * K + OX, y * K + OY];
  const three = () => lens && !flat;
  const cols = canTurn ? chestCols(stop) : [];
  // The 3D explorer's column: the 2D stand points CC map linearly onto the chest cells' columns.
  const col3 = () => cols[0] + (hero.c - CC[0]) / (CC[1] - CC[0]) * (cols[1] - cols[0]);
  const chestAt = i => lens.corner(0.5, cols[i] + 0.5);
  const tileW = () => lens.tileAt(0, cols[0])[0];

  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth;
    const w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = shade.width = w; canvas.height = shade.height = h; }
    lens?.resize();
  };
  const tween = (ms, fn) => new Promise(ok => {
    if (still || ms <= 0) { fn(1); return ok(); }
    const t0 = performance.now();
    requestAnimationFrame(function step(now) { const k = Math.min(1, Math.max(0, (now - t0) / ms)); fn(k); if (k < 1) requestAnimationFrame(step); else ok(); });
  });
  const wait = ms => tween(ms, () => {});
  const burst = (i, n) => {
    if (still) return;
    const [x, y] = three() ? chestAt(i) : Q(CR, CC[i], 30), now = performance.now(), s = three() ? tileW() / 128 : 1;
    for (let k = 0; k < n; k++) coins.push({ s, x, y, vx: (Math.random() - 0.5) * 150, vy: -260 - Math.random() * 130, t0: now + k * 18, spin: Math.random() * 6 });
  };
  const view = {
    onTap: null, onLand: null, onOpen: null, wait, resize: size,
    setFlat(on) { flat = on; lens?.show(onScreen && !on); putAt = ''; lidAt3 = null; },
    setPad(t, b, r) { want.t = t; want.b = b; want.r = r; lens?.setPad(t, b, r); },
    lit(a) { lit = a; },
    stats(a) { stats = a; },
    at(i) { hero.c = CC[i]; hero.col = 0; hero.face = 0; },
    reset() { Object.assign(hero, { c: CC[1], face: 0, col: 0 }); lids.forEach((_, i) => { lids[i] = { t0: -1e9, dur: 1 }; }); coins.length = 0; lit = [false, false, false]; stats = ['', '', '']; paid = null; },
    async walkTo(i) {
      const c0 = hero.c, d = Math.abs(CC[i] - c0);
      if (d > 0.01) {
        hero.face = CC[i] > c0 ? 2 : 6;
        await tween(150 * d, k => { hero.c = c0 + (CC[i] - c0) * k; hero.col = 1 + Math.floor(k * d * 9.99) % 10; });
      }
      hero.c = CC[i]; hero.col = 0; hero.face = 0;
    },
    async open(i, p, fast) {
      lids[i] = { t0: performance.now(), dur: fast ? 420 : 900 };
      if (!fast) view.onOpen?.();
      paid = { i, p, t0: performance.now() };
      await wait(fast ? 80 : 170);
      burst(i, p);
      const [x, y] = three() ? [chestAt(i)[0], chestAt(i)[1] - tileW() * 0.6] : toScreen(Q(CR, CC[i], 60));
      view.onLand?.({ outcome: p ? 'coins' : 'pit' }, { x, y, gain: p });
    },
    flick(i, n) { lids[i] = { t0: performance.now(), dur: 240 }; burst(i, n); },
  };

  const tile = (i, [x, y]) => ctx.drawImage(art.tiles, i * TW, 0, TW, TH, x - 64, y - TOP, TW, TH);
  const poly = (pts, fill) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
  const lidAt = (l, now) => { const u = (now - l.t0) / l.dur; return u < 0 || u >= 1 ? 0 : still ? 1 : u < 0.2 ? u / 0.2 : u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25; };
  function drawChest(i, lid) {
    const hr = 0.27, hc = 0.4, h = 28, lh = 11, P = (dr, dc, z) => Q(CR + dr, CC[i] + dc, z), shut = lid < 0.03, band = h + (shut ? lh : 0);
    poly([P(hr + 0.08, -hc - 0.06, 0), P(hr + 0.08, hc + 0.08, 0), P(-hr, hc + 0.08, 0), P(-hr, -hc - 0.06, 0)], 'rgba(0,0,0,.35)');
    poly([P(hr, -hc, 0), P(hr, hc, 0), P(hr, hc, h), P(hr, -hc, h)], '#8a5a2b');
    poly([P(-hr, hc, 0), P(hr, hc, 0), P(hr, hc, h), P(-hr, hc, h)], '#6a4220');
    if (shut) {
      poly([P(hr, -hc, h), P(hr, hc, h), P(hr, hc, h + lh), P(hr, -hc, h + lh)], '#9a6630');
      poly([P(-hr, hc, h), P(hr, hc, h), P(hr, hc, h + lh), P(-hr, hc, h + lh)], '#7a4f26');
      poly([P(-hr, -hc, h + lh), P(hr, -hc, h + lh), P(hr, hc, h + lh), P(-hr, hc, h + lh)], '#b88445');
    } else {
      poly([P(-hr, -hc, h), P(hr, -hc, h), P(hr, hc, h), P(-hr, hc, h)], '#2a1a0c');
      const a = lid * 1.85, fr = -hr + 2 * hr * Math.cos(a), fz = h + 56 * Math.sin(a);
      poly([P(-hr, -hc, h), P(-hr, hc, h), P(fr, hc, fz), P(fr, -hc, fz)], '#7a4f26');
    }
    for (const dc of [-hc + 0.08, hc - 0.14]) poly([P(hr, dc, 0), P(hr, dc + 0.06, 0), P(hr, dc + 0.06, band), P(hr, dc, band)], '#4a3418');
    poly([P(hr, -0.05, h - 9), P(hr, 0.05, h - 9), P(hr, 0.05, h + 3), P(hr, -0.05, h + 3)], '#e0b04a');
  }
  const items = [];
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
    const p = Q(r + 0.5, c + 0.5);
    if (c === 0) items.push([r + c - 0.9, () => tile(CELL.wallE, p)]);
    if (r === 0) items.push([r + c - 0.9, () => tile(CELL.wallS, p)]);
    items.push([r + c, () => tile(CELL.stone, p)]);
  }
  for (let i = 0; i < 3; i++) items.push([CR + CC[i] + 0.3, now => drawChest(i, lidAt(lids[i], now))]);
  items.sort((a, b) => a[0] - b[0]);

  function pill(text, wx, wy, bg, fg, screen) {
    const [x, y] = screen ? [wx, wy] : toScreen([wx, wy]);
    ctx.font = '700 13px "Schibsted Grotesk", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 17, h = 22;
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.fillStyle = fg; ctx.fillText(text, x, y + 0.5);
  }

  function drawCoins(now) {
    for (let j = coins.length - 1; j >= 0; j--) {
      const o = coins[j], u = (now - o.t0) / 1000;
      if (u > 0.85) { coins.splice(j, 1); continue; }
      if (u < 0) continue;
      const x = o.x + o.vx * u * o.s, y = o.y + (o.vy * u + 620 * u * u) * o.s;
      ctx.globalAlpha = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.25;
      ctx.beginPath(); ctx.ellipse(x, y, 5 * o.s, (5 * Math.abs(Math.cos(u * 14 + o.spin)) + 1.2) * o.s, 0, 0, 7); ctx.fillStyle = '#ffcf5a'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#8a5a10'; ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function frame3(ts) {
    const now = performance.now(), t = still ? 0 : ts / 1000, tw = tileW(), open = lids.map(l => lidAt(l, now)), c3 = col3();
    // put faces the warrior along his last step, so a short step toward the chest turns him to it
    const at = `${c3}|${hero.face}`;
    if (putAt !== at) { putAt = at; if (hero.face === 0) lens.putTile(1.02, c3); lens.putTile(1, c3); }
    open.forEach((u, i) => { if (!lidAt3 || lidAt3[i] !== u) lens.lid(i, u * LID_OPEN); });
    lidAt3 = open;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const [x, y] = chestAt(i);
      if (open[i] > 0.03) glow(ctx, x, y - tw * 0.2, tw * 0.9 * open[i], 'rgba(255,200,80,.7)');
      if (lit[i]) glow(ctx, x, y - tw * 0.2, tw * 0.5, `rgba(255,200,80,${(0.24 + 0.14 * Math.sin(t * 3 + i)).toFixed(3)})`);
    }
    ctx.globalCompositeOperation = 'source-over';
    drawCoins(now);
    stats.forEach((text, i) => { if (text) { const [x, y] = chestAt(i); pill(text, x, y + tw * 0.4, 'rgba(16,16,24,.82)', '#f4ecdc', true); } });
    if (paid && now - paid.t0 < 1800) { const [x, y] = chestAt(paid.i); pill(paid.p ? `+${paid.p}` : '0', x, y - tw * 1.15, paid.p ? '#ffcf5a' : 'rgba(255,120,90,.95)', '#2a1a00', true); }
    NAMES.forEach((n, i) => { const [x, y] = chestAt(i); pill(lit[i] && tw > 70 ? `Open ${n}` : n, x, y - tw * 0.8 - (lit[i] ? 3 * Math.sin(t * 3 + i) : 0), lit[i] ? '#ffcf5a' : 'rgba(244,236,220,.92)', '#14110b', true); });
  }

  function frame(ts) {
    if (!canvas.isConnected) return;
    requestAnimationFrame(frame);
    if (!W) size();
    if (!W || !onScreen) return;
    if (three()) return frame3(ts);
    if (!art || (waiting && !flat)) return;
    for (const k in pad) pad[k] = still || Math.abs(want[k] - pad[k]) < 0.5 ? want[k] : pad[k] + (want[k] - pad[k]) * 0.2;
    const aw = W - pad.r, ah = Math.max(120, canvas.clientHeight - pad.t - pad.b);
    K = Math.min(aw / WORLD.w, ah / WORLD.h, 1.25); OX = (aw - WORLD.w * K) / 2 - WORLD.x * K; OY = pad.t + (ah - WORLD.h * K) / 2 - WORLD.y * K;
    const now = performance.now(), t = still ? 0 : ts / 1000, flick = n => (still ? 1 : 0.93 + 0.07 * Math.sin(t * 7 + n));
    const world = c => c.setTransform(K * dpr, 0, 0, K * dpr, OX * dpr, OY * dpr);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#07080d'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    world(ctx);
    const [hx, hy] = Q(hero.r, hero.c), hd = hero.r + hero.c + 0.5;
    let drawn = false;
    const drawHero = () => { drawn = true; ctx.drawImage(art.explorer, hero.col * EW, hero.face / 2 * EH, EW, EH, hx - 32 * EK, hy - 74 * EK, EW * EK, EH * EK); };
    for (const [depth, draw] of items) { if (!drawn && hd < depth) drawHero(); draw(now); }
    if (!drawn) drawHero();

    const open = lids.map(l => lidAt(l, now)), top = i => Q(CR, CC[i], 34);
    sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalCompositeOperation = 'source-over'; sctx.clearRect(0, 0, shade.width, shade.height);
    sctx.fillStyle = 'rgba(5,6,14,.5)'; sctx.fillRect(0, 0, shade.width, shade.height);
    world(sctx); sctx.globalCompositeOperation = 'destination-out';
    glow(sctx, hx, hy - 40, 230 * flick(9), 'rgba(0,0,0,.95)');
    for (let i = 0; i < 3; i++) { const [x, y] = top(i); glow(sctx, x, y, 70 + 60 * open[i], `rgba(0,0,0,${0.35 + 0.5 * open[i]})`); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(shade, 0, 0);

    world(ctx); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, hx, hy - 40, 110, 'rgba(255,190,110,.2)');
    for (let i = 0; i < 3; i++) if (open[i] > 0.03) { const [x, y] = top(i); glow(ctx, x, y, 90 * open[i] * flick(i), 'rgba(255,200,80,.7)'); }
    for (let i = 0; i < 3; i++) if (lit[i]) { const [x, y] = top(i); glow(ctx, x, y, 64, `rgba(255,200,80,${(0.24 + 0.14 * Math.sin(t * 3 + i)).toFixed(3)})`); }
    ctx.globalCompositeOperation = 'source-over';
    drawCoins(now);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // A chest that may be opened wears a gold label that bobs; on a narrow stage the label keeps the bare name so the three do not collide.
    stats.forEach((text, i) => { if (text) { const [x, y] = Q(CR + 0.45, CC[i], 0); pill(text, x, y, 'rgba(16,16,24,.82)', '#f4ecdc'); } });
    NAMES.forEach((n, i) => { const [x, y] = Q(CR, CC[i], 74 + (lit[i] ? 3 * Math.sin(t * 3 + i) : 0)); pill(lit[i] && K > 0.6 ? `Open ${n}` : n, x, y, lit[i] ? '#ffcf5a' : 'rgba(244,236,220,.92)', '#14110b'); });
  }

  canvas.addEventListener('click', e => {
    const b = canvas.getBoundingClientRect();
    if (three()) {
      const d = cols.map((_, i) => Math.hypot(chestAt(i)[0] - (e.clientX - b.left), chestAt(i)[1] - (e.clientY - b.top))), near = Math.min(...d);
      if (near < tileW() * 0.6) view.onTap?.(d.indexOf(near));
      return;
    }
    const x = (e.clientX - b.left - OX) / K, y = (e.clientY - b.top - OY) / K;
    const d = [0, 1, 2].map(i => { const [cx, cy] = Q(CR, CC[i], 18); return Math.hypot(cx - x, cy - y); }), near = Math.min(...d);
    if (near < 52) view.onTap?.(d.indexOf(near));
  });
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; lens?.show(onScreen && !flat); }).observe(canvas);
  loadArt(ART_URL).then(a => { art = a; });
  if (canTurn) makeLens(gl, stop, { nCols: NC, nRows: NR }).then(l => {
    waiting = false;
    if (!l) return;
    lens = l;
    l.setPad(want.t, want.b, want.r);
    l.show(onScreen && !flat);
    size();
  });
  requestAnimationFrame(frame);
  if (canTurn) view.turn = rad => lens?.turn(rad) ?? 0;
  return view;
}
