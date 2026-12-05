// The temple corridor of lessons 1 and 2, drawn across the stage box: the door lit, pits hidden in the dark until the explorer falls in one.
// makeCorridor(canvas) is the view mountStage drives: `scene` (light, badges, arrows, path, target, hint), `place`, `walk`, `tween`, `wait`,
// reset(), resize(), setPad(top, bottom, right), and the hooks onTap(action) and onLand(move, { x, y, gain }) that the stage sets.
import { loadArt, CELL, TW, TH, TOP_Y as TOP } from './draw.js';
import { Q, mid, still, glow } from './iso.js';
import { ROOMS } from './rooms.js';

const { nR: NR, nC: NC, start: START, door: DOOR, pits: PITS, steps: MOVES } = ROOMS.corridor;
const rc = s => [Math.floor(s / NC), s % NC];
const ART_URL = new URL('./art/', import.meta.url).href;
const EW = 64, EH = 96, EK = 1.35;
const WORLD = (() => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let s = 0; s < NR * NC; s++) { const [x, y] = mid(...rc(s)); x0 = Math.min(x0, x - 64); x1 = Math.max(x1, x + 64); y0 = Math.min(y0, y - 124); y1 = Math.max(y1, y + 44); }
  return { x: x0 - 8, y: y0, w: x1 - x0 + 16, h: y1 - y0 };
})();

export function makeCorridor(canvas) {
  const ctx = canvas.getContext('2d'), shade = document.createElement('canvas'), sctx = shade.getContext('2d');
  let W = 0, dpr = 1, art = null, K = 1, OX = 0, OY = 0, epoch = 0, onScreen = true;
  const want = { t: 0, b: 0, r: 0 }, pad = { t: 0, b: 0, r: 0 };
  // `you` is the tile whose four neighbours glow and take a tap, or null. `found` holds the pits the explorer has fallen in.
  const scene = { dark: 0.8, darkGoal: 0.8, lit: false, out: false, quiet: false, badges: false, you: null, target: null, path: null, arrows: new Map(), found: new Set() };
  const hero = { r: 1, c: 0, face: 2, col: 0, fall: 0 };
  const shown = s => scene.lit || scene.found.has(s);
  const toScreen = ([x, y]) => [x * K + OX, y * K + OY];

  const place = (s, fall = 0) => { epoch++; [hero.r, hero.c] = rc(s); hero.face = 2; hero.col = 0; hero.fall = fall; };
  const tween = (ms, fn) => new Promise(ok => {
    if (still || ms <= 0) { fn(1); return ok(); }
    const t0 = performance.now();
    requestAnimationFrame(function step(now) { const k = Math.min(1, Math.max(0, (now - t0) / ms)); fn(k); if (k < 1) requestAnimationFrame(step); else ok(); });
  });
  const wait = ms => tween(ms, () => {});
  // A walk stops at once when the lesson places the explorer elsewhere while it is under way.
  async function walk(steps, ms, each) {
    const mine = epoch;
    for (const st of steps) {
      const [r0, c0] = rc(st.from), [r1, c1] = rc(st.s2), [, dr, dc] = MOVES[st.a];
      hero.face = [0, 4, 6, 2][st.a];
      if (st.s2 === st.from) await tween(ms * 0.7, k => { const b = Math.sin(k * Math.PI) * 0.18; hero.r = r0 + dr * b; hero.c = c0 + dc * b; });
      else await tween(ms, k => { hero.r = r0 + (r1 - r0) * k; hero.c = c0 + (c1 - c0) * k; hero.col = 1 + Math.floor(k * 9.99); });
      if (mine !== epoch) return;
      hero.r = r1; hero.c = c1; hero.col = 0;
      const gain = st.out === 'door' ? 10 : st.out === 'pit' ? -10 : 0, [x, y] = toScreen(mid(r1, c1));
      if (!scene.quiet) view.onLand?.({ outcome: st.out }, { x, y: y - 86 * K, gain });
      each?.(st);
      if (st.out === 'pit') { scene.found.add(st.s2); await tween(Math.max(260, ms), k => { if (mine === epoch) hero.fall = k; }); if (mine !== epoch) return; }
    }
  }

  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth;
    const w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = shade.width = w; canvas.height = shade.height = h; }
  };
  const tile = (i, [x, y]) => ctx.drawImage(art.tiles, i * TW, 0, TW, TH, x - 64, y - TOP, TW, TH);
  const diamond = (r, c, d) => { ctx.beginPath(); [Q(r + d, c + d), Q(r + d, c + 1 - d), Q(r + 1 - d, c + 1 - d), Q(r + 1 - d, c + d)].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
  function arrow(r, c, a, alpha) {
    const dr = MOVES[a][1], dc = MOVES[a][2], pr = -dc, pc = dr;
    ctx.beginPath();
    [[-0.2, 0.06], [0.04, 0.06], [0.04, 0.15], [0.24, 0], [0.04, -0.15], [0.04, -0.06], [-0.2, -0.06]]
      .forEach(([u, v], i) => { const [x, y] = Q(r + 0.5 + dr * u + pr * v, c + 0.5 + dc * u + pc * v); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.closePath(); ctx.globalAlpha = alpha; ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,12,4,.75)'; ctx.stroke(); ctx.fillStyle = '#fff0d2'; ctx.fill(); ctx.globalAlpha = 1;
  }
  const items = [];
  for (let s = 0; s < NR * NC; s++) {
    const [r, c] = rc(s), p = mid(r, c);
    if (c === 0) items.push([r + c - 0.9, () => tile(CELL.wallE, p)]);
    if (r === 0) items.push([r + c - 0.9, () => tile(CELL.wallS, p)]);
    items.push([r + c, () => {
      if (PITS.includes(s) && shown(s)) { diamond(r, c, 0); ctx.fillStyle = '#050304'; ctx.fill(); } else tile(s === DOOR ? CELL.stoneInset : CELL.stone, p);
      const a = scene.arrows.get(s);
      if (a) arrow(r, c, a[0], a[1]);
      if (scene.target === s) { diamond(r, c, 0.1); ctx.fillStyle = 'rgba(255,207,90,.2)'; ctx.fill(); ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = '#ffcf5a'; ctx.stroke(); }
    }]);
  }
  items.sort((a, b) => a[0] - b[0]);

  const neighbours = s => {
    const [r, c] = rc(s);
    return MOVES.map(([, dr, dc], a) => [a, r + dr, c + dc]).filter(([, r2, c2]) => r2 >= 0 && r2 < NR && c2 >= 0 && c2 < NC);
  };

  function pill(text, wx, wy, bg, fg) {
    const [x, y] = toScreen([wx, wy]);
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
    for (const k in pad) pad[k] = still || Math.abs(want[k] - pad[k]) < 0.5 ? want[k] : pad[k] + (want[k] - pad[k]) * 0.2;
    const aw = W - pad.r, ah = Math.max(120, canvas.clientHeight - pad.t - pad.b);
    K = Math.min(aw / WORLD.w, ah / WORLD.h, 1.25); OX = (aw - WORLD.w * K) / 2 - WORLD.x * K; OY = pad.t + (ah - WORLD.h * K) / 2 - WORLD.y * K;
    const t = still ? 0 : ts / 1000, flick = n => (still ? 1 : 0.93 + 0.07 * Math.sin(t * 7 + n));
    scene.dark += (scene.darkGoal - scene.dark) * (still ? 1 : 0.08);
    const world = c => c.setTransform(K * dpr, 0, 0, K * dpr, OX * dpr, OY * dpr);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#07080d'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    world(ctx);
    const [hx, hy] = mid(hero.r, hero.c), hd = Math.ceil(hero.r + hero.c - 0.001) + 0.5, seen = hero.fall < 1;
    let drawn = false;
    const drawHero = () => {
      drawn = true;
      if (scene.path?.length) {
        ctx.beginPath(); ctx.moveTo(...mid(...rc(START)));
        scene.path.forEach(st => ctx.lineTo(...mid(...rc(st.s2))));
        ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,207,90,.5)'; ctx.stroke();
      }
      if (!seen) return;
      ctx.globalAlpha = 1 - hero.fall;
      ctx.drawImage(art.explorer, hero.col * EW, hero.face / 2 * EH, EW, EH, hx - 32 * EK, hy - 74 * EK + hero.fall * 26, EW * EK, EH * EK);
      ctx.globalAlpha = 1;
    };
    for (const [depth, draw] of items) { if (!drawn && hd < depth) drawHero(); draw(); }
    if (!drawn) drawHero();

    const [dx, dy] = mid(...rc(DOOR));
    sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.globalCompositeOperation = 'source-over'; sctx.clearRect(0, 0, shade.width, shade.height);
    sctx.fillStyle = `rgba(5,6,14,${scene.dark})`; sctx.fillRect(0, 0, shade.width, shade.height);
    world(sctx); sctx.globalCompositeOperation = 'destination-out';
    glow(sctx, dx + 30, dy - 10, 120, 'rgba(0,0,0,.8)');
    for (const s of PITS) if (shown(s)) { const [x, y] = mid(...rc(s)); glow(sctx, x, y, 80, 'rgba(0,0,0,.7)'); }
    if (seen) glow(sctx, hx, hy - 40, (scene.out ? 95 : 175) * flick(9), scene.out ? 'rgba(0,0,0,.6)' : 'rgba(0,0,0,.92)');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(shade, 0, 0);

    world(ctx); ctx.globalCompositeOperation = 'lighter';
    for (const s of PITS) if (shown(s)) { const [x, y] = mid(...rc(s)); glow(ctx, x, y + 4, 50 * flick(s), 'rgba(230,60,20,.6)'); }
    glow(ctx, dx + 10, dy - 6, 110 * flick(3), 'rgba(255,190,70,.45)');
    if (seen && !scene.out) glow(ctx, hx, hy - 40, 100, 'rgba(255,190,110,.2)');
    ctx.globalCompositeOperation = 'source-over';
    if (scene.you !== null) {
      const p = 0.78 + 0.22 * Math.sin(t * 3);
      for (const [, r2, c2] of neighbours(scene.you)) {
        diamond(r2, c2, 0.1); ctx.fillStyle = `rgba(255,207,90,${(p * 0.3).toFixed(3)})`; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,207,90,${p.toFixed(3)})`; ctx.stroke();
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (scene.badges) {
      pill('+10', dx + 50, dy + 36, '#ffcf5a', '#2a1a00');
      for (const s of PITS) if (shown(s)) { const [x, y] = mid(...rc(s)); pill('−10', x, y - 6, 'rgba(255,120,90,.95)', '#2a0700'); }
    }
  }

  canvas.addEventListener('click', e => {
    if (scene.you === null) return;
    const bb = canvas.getBoundingClientRect(), mx = e.clientX - bb.left, my = e.clientY - bb.top;
    const [d, a] = neighbours(scene.you).map(([a2, r2, c2]) => { const [x, y] = toScreen(mid(r2, c2)); return [Math.hypot(x - mx, y - my), a2]; }).sort((p, q) => p[0] - q[0])[0];
    if (d < 46 * K + 14) view.onTap?.(a);
  });
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(canvas);
  loadArt(ART_URL).then(a => { art = a; });
  requestAnimationFrame(frame);
  const view = { scene, place, walk, tween, wait, onTap: null, onLand: null, reset: () => place(START), resize: size, setPad(t, b, r) { want.t = t; want.b = b; want.r = r; } };
  return view;
}
