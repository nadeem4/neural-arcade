// The temple's room on a canvas: tiles and walls in a three-quarter view (or a flat map), the explorer, chests, pit,
// arrows, four weighted arrows per tile (`odds`, each as thick as its odds; `hot` lists the steps `{ s, a }` drawn in gold), tile numbers, text under a tile (`labels`, below its arrow when it has one, at the left corner when it has four), a gold tint per tile (`tint`, 0 to 1), ghost dots (`dots`, a list of `{ s, g, share }`: on tile `s`, in the colour `--ghost-<g>` of first move `g`, as big as `share`, 0 to 1) and price badges (`gains`, the gold of each chest and the pit, REWARD unless a lesson says otherwise). A `#` tile is a pillar and a `g` tile painted floor, coloured by `--mosaic` and `--mosaic-2`. `makeRoomView(map, label, stop)` returns a `makeView(canvas, glCanvas)` for mountStage. Where WebGL 2 works the room is the temple's own room `stop`, drawn by the scene behind the canvas (lens.js), and this canvas draws only the marks over it; the flat map view and a browser without WebGL 2 draw the whole room here.
import { REWARD } from '../../games/maze/sim.js';
import { screenDir, turnCell, loadArt, CELL, TW, TH, TOP_Y } from './draw.js';
import { glow, still } from './iso.js';
import { oddsArrow, place, arrowFill } from './arrow-shape.js';
import { makeLens } from './lens.js';

const EW = 64, EH = 96;
const ART = new URL('./art/', import.meta.url).href;
const KIND = { T: 'big', N: 'small', P: 'pit' };
const BADGE = { big: ['#ffcf5a', '#2a1a00'], small: ['#ffe3a3', '#2a1a00'], pit: ['rgba(255,120,90,.92)', '#2a0700'] };
const signed = g => (g > 0 ? '+' : g < 0 ? '−' : '') + Math.abs(g);
const BLANK = { move: null, outcome: null, e: 0, face: null, arrows: [], odds: [], hot: [], labels: [], dim: [], tint: [], dots: [], lit: [], nums: true, dark: false, badges: true, gains: REWARD };
const GHOST_AT = [[-.22, -.2], [.22, -.2], [-.22, .2], [.22, .2]];
const ARROW = [[-.2, .06], [.04, .06], [.04, .15], [.24, 0], [.04, -.15], [.04, -.06], [-.2, -.06]];

export const arrowSvg = a => {
  const [dr, dc] = screenDir(a), pr = -dc, pc = dr;
  const pts = ARROW.map(([u, v]) => `${(((dc * u + pc * v) - (dr * u + pr * v)) * 40).toFixed(1)},${(((dc * u + pc * v) + (dr * u + pr * v)) * 20).toFixed(1)}`);
  return `<svg class="st-arw" viewBox="-14 -9 28 18" width="28" height="18" aria-hidden="true"><polygon points="${pts.join(' ')}" fill="currentColor"/></svg>`;
};

export function makeRoomView(MAP, label, stop) {
  return function makeView(cv, gl) {
    const ctx = cv.getContext('2d'), lightCv = document.createElement('canvas'), lc = lightCv.getContext('2d');
    const canTurn = stop !== undefined && !!gl.getContext('webgl2');
    // While the 3D room loads the box stays dark, so the 2D room never shows first and swaps.
    let waiting = canTurn;
    let W = 0, H = 0, dpr = 1, art = null, flat = false, lens = null, putAt = '', goal = [0, 0, 0], pad = [0, 0, 0], visible = true, raf = 0;
    const mark = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
    const state = new Proxy({ at: MAP.start, ...BLANK }, { set(t, k, v) { t[k] = v; mark(); return true; } });
    cv.setAttribute('aria-label', label);

    const three = () => lens && !flat;
    function layout() {
      const w = Math.max(120, cv.clientWidth - pad[2]), h = Math.max(120, cv.clientHeight - pad[0] - pad[1]), T = pad[0];
      if (flat) {
        const tw = Math.min(w / (MAP.nCols + .6), h / (MAP.nRows + .6)), x0 = (w - MAP.nCols * tw) / 2, y0 = T + (h - MAP.nRows * tw) / 2;
        const P = (r, c) => [x0 + (MAP.nCols - r) * tw, y0 + c * tw];
        return { tw, th: tw / 2, P, centre: s => { const { r, c } = turnCell(MAP, s); return P(r + .5, c + .5); } };
      }
      if (three()) {
        const [tw, th] = lens.tile(), P = lens.P;
        return { tw, th, P, centre: s => { const { r, c } = turnCell(MAP, s); return P(r + .5, c + .5); } };
      }
      const R = MAP.nCols, C = MAP.nRows, n = (R + C) / 2, tw = Math.min(w / (n + .8), h / (n / 2 + 1.25)), th = tw / 2;
      const ox = w / 2 - ((C - R) * tw) / 4, oy = T + (h - n * th - tw) / 2 + tw * .9;
      const P = (r, c) => [ox + ((c - r) * tw) / 2, oy + ((c + r) * th) / 2];
      return { tw, th, P, centre: s => { const { r, c } = turnCell(MAP, s); return P(r + .5, c + .5); } };
    }
    const facingRow = a => { const [dr, dc] = screenDir(a), dx = dc - dr, dy = dc + dr; return (dy < 0 ? (dx > 0 ? 0 : 6) : (dx > 0 ? 2 : 4)) / 2; };
    const outline = pts => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
    const badge = (x, y, t, bg, fg, size) => {
      ctx.font = `800 ${size}px "Schibsted Grotesk", system-ui, sans-serif`;
      const bw = ctx.measureText(t).width + size * .9, bh = size * 1.45;
      ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, bh / 2); ctx.fill();
      ctx.fillStyle = fg; ctx.fillText(t, x, y + 1);
    };

    function explorerPose() {
      const b = turnCell(MAP, state.at), pose = { r: b.r, c: b.c, row: state.face === null ? 0 : facingRow(state.face), col: 0, alpha: 1, sink: 0 };
      if (state.move) {
        const a = turnCell(MAP, state.move.from), t = turnCell(MAP, state.move.to), k = state.move.k, f = k * k * (3 - 2 * k);
        return { ...pose, r: a.r + (t.r - a.r) * f, c: a.c + (t.c - a.c) * f, col: 1 + (Math.floor(k * 10) % 10) };
      }
      if (state.outcome === 'big' || state.outcome === 'small') pose.col = 11 + Math.min(9, Math.floor(state.e * 14));
      else if (state.outcome === 'pit') { pose.sink = Math.min(1, state.e * 1.6); pose.alpha = 1 - pose.sink; }
      return pose;
    }

    function drawRoom() {
      const { tw, th, P, centre } = layout(), s = tw / TW, at = (r, c) => P(r + .5, c + .5);
      const solid = !three();
      if (solid) { ctx.fillStyle = '#07080f'; ctx.fillRect(0, 0, W, H); } else ctx.clearRect(0, 0, W, H);
      if (!flat && solid) glow(ctx, W / 2, P(0, 0)[1] + (MAP.nCols * th) / 2, W * .55, 'rgba(60,48,40,.35)');
      const tile = (i, [x, y], k = 1, anchor = TOP_Y) => ctx.drawImage(art.tiles, i * TW, 0, TW, TH, x - (TW / 2) * s * k, y - anchor * s * k, TW * s * k, TH * s * k);
      const pose = explorerPose(), pos = at(pose.r, pose.c);
      if (!solid && putAt !== `${pose.r},${pose.c}`) { putAt = `${pose.r},${pose.c}`; lens.put(pose.r, pose.c); }
      const paint = getComputedStyle(cv);
      const inlay = ([x, y], hw, hh) => {
        ctx.beginPath(); ctx.moveTo(x, y - hh); ctx.lineTo(x + hw, y); ctx.lineTo(x, y + hh); ctx.lineTo(x - hw, y); ctx.closePath();
        ctx.lineWidth = 2; ctx.strokeStyle = paint.getPropertyValue('--mosaic-2'); ctx.stroke();
      };
      if (flat) {
        for (let st = 0; st < MAP.nStates; st++) {
          const { r, c } = turnCell(MAP, st), ch = MAP.cells[st];
          outline([P(r, c), P(r, c + 1), P(r + 1, c + 1), P(r + 1, c)]);
          ctx.fillStyle = ch === 'P' ? '#050304' : ch === 'g' ? paint.getPropertyValue('--mosaic') : st === MAP.start ? '#4d463c' : '#3a3530'; ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = '#07080f'; ctx.stroke();
          if (ch === 'g') inlay(centre(st), tw * .3, tw * .3);
          if (ch === '#') { const [x, y] = centre(st); ctx.beginPath(); ctx.arc(x, y, tw * .32, 0, Math.PI * 2); ctx.fillStyle = '#6b6258'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#07080f'; ctx.stroke(); }
          if (ch === 'P') { const [x, y] = centre(st); glow(ctx, x, y, tw * .45, 'rgba(230,60,20,.5)'); }
          if (ch === 'T') tile(CELL.chestOpen, centre(st), .75, 84);
          if (ch === 'N') tile(CELL.chestClosed, centre(st), .65, 84);
        }
        const k = s * .8;
        ctx.globalAlpha = pose.alpha;
        ctx.drawImage(art.explorer, pose.col * EW, pose.row * EH, EW, EH, pos[0] - 32 * k, pos[1] + pose.sink * tw * .2 - 50 * k, EW * k, EH * k);
        ctx.globalAlpha = 1;
      } else if (solid) {
        const items = [];
        for (let r = 0; r < MAP.nCols; r++) items.push([r - .9, () => tile(CELL.wallE, at(r, 0))]);
        for (let c = 0; c < MAP.nRows; c++) items.push([c - .9, () => tile(CELL.wallS, at(0, c))]);
        items.push([-.8, () => { const [x, y] = at(0, 0); tile(CELL.column, [x - tw * .5, y]); }]);
        for (let st = 0; st < MAP.nStates; st++) {
          const { r, c } = turnCell(MAP, st), ch = MAP.cells[st], p = centre(st);
          items.push([r + c, () => {
            if (ch === 'P') { outline([P(r, c), P(r, c + 1), P(r + 1, c + 1), P(r + 1, c)]); ctx.fillStyle = '#050304'; ctx.fill(); return; }
            tile(st === MAP.start ? CELL.stoneInset : CELL.stone, p);
            if (ch === 'g') { outline([P(r, c), P(r, c + 1), P(r + 1, c + 1), P(r + 1, c)]); ctx.fillStyle = paint.getPropertyValue('--mosaic'); ctx.fill(); inlay(p, tw * .3, th * .3); }
            if (ch === '#') tile(CELL.column, p, 1.3, 128);
            if (ch === 'T') tile(CELL.chestOpen, p, 1.5, 110);
            if (ch === 'N') tile(CELL.chestClosed, p, 1.3, 108);
          }]);
        }
        items.push([Math.ceil(pose.r + pose.c) + .5, () => {
          const k = s * 1.35;
          ctx.globalAlpha = pose.alpha;
          ctx.drawImage(art.explorer, pose.col * EW, pose.row * EH, EW, EH, pos[0] - 32 * k, pos[1] + pose.sink * tw * .3 - 74 * k, EW * k, EH * k);
          ctx.globalAlpha = 1;
        }]);
        items.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
        ctx.globalCompositeOperation = 'lighter';
        for (let st = 0; st < MAP.nStates; st++) {
          const ch = MAP.cells[st], [x, y] = centre(st);
          if (ch === 'T') glow(ctx, x, y - th * .3, tw, 'rgba(255,170,60,.45)');
          else if (ch === 'N') glow(ctx, x, y - th * .3, tw * .7, 'rgba(255,170,60,.3)');
          else if (ch === 'P') glow(ctx, x, y + th * .1, tw * .6, 'rgba(230,60,20,.55)');
        }
        ctx.globalCompositeOperation = 'source-over';
      }

      const quad = st => { const { r, c } = turnCell(MAP, st); outline([P(r, c), P(r, c + 1), P(r + 1, c + 1), P(r + 1, c)]); };
      for (let st = 0; st < MAP.nStates; st++) if (state.dim[st] > 0) { quad(st); ctx.fillStyle = `rgba(7,8,15,${state.dim[st]})`; ctx.fill(); }
      for (let st = 0; st < MAP.nStates; st++) if (state.tint[st] > 0) { quad(st); ctx.fillStyle = `rgba(255,207,90,${(0.45 * state.tint[st]).toFixed(3)})`; ctx.fill(); }
      const ghost = state.dots.length && getComputedStyle(cv);
      for (const { s: st, g, share } of state.dots) {
        const [x, y] = centre(st);
        ctx.beginPath(); ctx.arc(x + GHOST_AT[g][0] * tw, y + GHOST_AT[g][1] * tw, tw * (.05 + .35 * share), 0, Math.PI * 2);
        ctx.fillStyle = ghost.getPropertyValue(`--ghost-${g}`); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(20,12,4,.85)'; ctx.stroke();
      }
      ctx.lineJoin = 'round';
      for (const st of state.lit) { quad(st); ctx.fillStyle = 'rgba(255,207,90,.2)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,207,90,.95)'; ctx.stroke(); }
      ctx.lineWidth = 3;
      const arrowPts = (shape, st, a) => { const { r, c } = turnCell(MAP, st); return place(shape, screenDir(a)).map(([dR, dC]) => P(r + .5 + dR, c + .5 + dC)); };
      state.arrows.forEach((a, st) => {
        if (a == null) return;
        const both = state.labels[st] != null && st !== state.at, { r, c } = turnCell(MAP, st), [ax, ay] = P(r + .5, c + .5);
        outline(arrowPts(ARROW, st, a).map(([px, py]) => (both ? [ax + (px - ax) * .55, ay + (py - ay) * .55 - th * (flat ? .46 : .3)] : [px, py])));
        ctx.strokeStyle = 'rgba(20,12,4,.75)'; ctx.stroke(); ctx.fillStyle = '#fff0d2'; ctx.fill();
      });
      state.odds.forEach((odds, st) => {
        if (!odds) return;
        odds.forEach((p, a) => {
          outline(arrowPts(oddsArrow(p), st, a));
          ctx.strokeStyle = 'rgba(20,12,4,.75)'; ctx.stroke(); ctx.fillStyle = state.hot.some(h => h.s === st && h.a === a) ? '#ffcf5a' : arrowFill(p); ctx.fill();
        });
      });

      const fs = Math.max(11, tw * .15), text = (t, x, y, size, alpha = 1) => {
        ctx.font = `700 ${size}px "JetBrains Mono", monospace`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,12,4,.9)'; ctx.fillStyle = '#fff0d2';
        ctx.globalAlpha = alpha; ctx.strokeText(t, x, y); ctx.fillText(t, x, y); ctx.globalAlpha = 1;
      };
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let st = 0; st < MAP.nStates; st++) {
        if (MAP.cells[st] === '#') continue;
        const [x, y] = centre(st), ch = MAP.cells[st], { r, c } = turnCell(MAP, st);
        if (state.nums) text(String(st + 1), x, y + th * (ch === '.' ? .3 : .46), Math.max(10, tw * .1), .8);
        const odds = state.odds[st];
        if (state.labels[st] != null && (st !== state.at || odds)) {
          const under = state.arrows[st] != null || odds;
          let dy = flat ? .42 : .24;
          if (odds) dy = 0;
          else if (state.arrows[st] == null) dy = -.02;
          text(state.labels[st], odds ? (solid ? x - tw * .46 : x + (P(r + 1, c)[0] - x) * .92) : x, y + th * dy, flat && under ? Math.min(Math.max(12, tw * .14), Math.max(10, tw * .3)) : Math.max(12, tw * .14));
        }
      }
      if (state.badges) for (let st = 0; st < MAP.nStates; st++) {
        const [x, y] = centre(st), ch = MAP.cells[st], kind = KIND[ch], b = BADGE[kind];
        if (b) badge(x, y - (flat ? (ch === 'P' ? 0 : tw * .34) : ch === 'T' ? tw * .62 : ch === 'N' ? tw * .5 : th * .05), signed(state.gains[kind]), b[0], b[1], ch === 'P' ? fs * .9 : fs);
        if (st === MAP.start) badge(x, y + th * (flat ? -.66 : .62), 'Start', 'rgba(255,255,255,.88)', '#11141a', fs * .85);
      }
      if (state.dark) {
        lc.globalCompositeOperation = 'source-over'; lc.setTransform(dpr, 0, 0, dpr, 0, 0); lc.clearRect(0, 0, W, H); lc.fillStyle = 'rgba(5,6,14,.97)'; lc.fillRect(0, 0, W, H);
        lc.globalCompositeOperation = 'destination-out'; glow(lc, pos[0], pos[1] - th * .4, tw * .62, 'rgba(0,0,0,.95)');
        ctx.drawImage(lightCv, 0, 0, W, H);
      }
    }

    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 3); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = lightCv.width = Math.max(1, Math.round(W * dpr)); cv.height = lightCv.height = Math.max(1, Math.round(H * dpr));
      lens?.resize();
      mark();
    };
    function frame() {
      raf = 0;
      if (!visible || !W || !art || (waiting && !flat)) return;
      pad = goal.map((t, i) => (Math.abs(t - pad[i]) < .5 ? t : pad[i] + (t - pad[i]) * .22));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawRoom();
      if (pad.some((p, i) => p !== goal[i])) mark();
    }
    const tween = (ms, fn) => new Promise(ok => {
      if (still || ms <= 0) { fn(1); return ok(); }
      const t0 = performance.now();
      requestAnimationFrame(function stepFrame(now) { const k = Math.min(1, (now - t0) / ms); fn(k); if (k < 1) requestAnimationFrame(stepFrame); else ok(); });
    });

    const view = {
      state,
      onTap: null,
      onLand: null,
      resize: size,
      setFlat(on) { flat = on; lens?.show(visible && !on); putAt = ''; mark(); },
      setPad(top, bottom, right) { goal = [top, bottom, right]; lens?.setPad(top, bottom, right); mark(); },
      set(patch) { Object.assign(state, BLANK, patch); },
      reset() { view.set({ at: MAP.start }); },
      wait: ms => tween(ms, () => {}),
      async walk(steps, { beat = 260 } = {}) {
        for (const c of steps) {
          state.face = c.a;
          if (c.s2 !== c.s) await tween(beat, k => { state.move = { from: c.s, to: c.s2, k }; });
          state.move = null; state.at = c.s2;
          const [x, y] = layout().centre(c.s2);
          view.onLand?.(c, { x, y: y - layout().th, gain: c.outcome ? state.gains[c.outcome] : 0 });
          if (c.outcome) { state.outcome = c.outcome; if (c.outcome === 'pit') lens?.fall(500); await tween(500, k => { state.e = k * .4; }); }
        }
      },
    };
    if (canTurn) view.turn = rad => lens?.turn(rad) ?? 0;
    cv.addEventListener('click', e => {
      const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, { tw, centre } = layout();
      let best = -1, bd = tw * .55;
      for (let s = 0; s < MAP.nStates; s++) { if (MAP.cells[s] === '#') continue; const [cx, cy] = centre(s), d = Math.hypot(cx - x, cy - y); if (d < bd) { bd = d; best = s; } }
      if (best >= 0) view.onTap?.(best);
    });
    loadArt(ART).then(a => { art = a; mark(); });
    if (canTurn) makeLens(gl, stop, MAP).then(l => {
      waiting = false;
      if (!l) return cv.isConnected && mark();
      lens = l;
      l.onFrame(() => { if (visible && !flat) { cancelAnimationFrame(raf); raf = 0; frame(); } });
      l.setPad(...goal);
      l.show(visible && !flat);
      size();
    });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; lens?.show(visible && !flat); if (visible) mark(); }).observe(cv);
    return view;
  };
}
