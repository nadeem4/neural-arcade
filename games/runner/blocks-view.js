// The three coin blocks of lessons 3 and 4, drawn in Coin Runner's art. No camera, so it paints its own backdrop with the sprites `paint` uses.
import { TILE, VIEW_W, VIEW_H, CH, BG, T, HERO, sprite, skyFor, loadArt } from './render.js';
import { GROUND, BLOCK } from './sim.js';
import { fit } from './stage-view.js';

const ART_URL = new URL('./art/', import.meta.url).href;
export const BLOCK_X = [2.5, 7.5, 12.5];
const HOP_PX = 30;

const sy = ty => (VIEW_H - 1 - ty) * TILE;

function paint(ctx, art, s, look) {
  const W = VIEW_W * TILE, H = VIEW_H * TILE;
  if (look.night) {
    ctx.fillStyle = look.sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff6d8';
    for (const st of look.stars) ctx.fillRect(st.x, st.y, 2, 2);
  }
  for (let x = 0; x < W; x += BG) {
    if (!look.night) for (let y = 0; y < H; y += BG) sprite(ctx, art.bg, BG, 8, 6, x, y);
    sprite(ctx, art.bg, BG, 8, (x / BG) % 2 ? 15 : 14, x, sy(GROUND) - BG);
    sprite(ctx, art.bg, BG, 8, 22, x, sy(GROUND));
  }
  if (look.night) { ctx.fillStyle = look.hillTint; ctx.fillRect(0, sy(GROUND) - BG, W, BG + (H - sy(GROUND))); }
  for (let tx = 0; tx < VIEW_W; tx++) {
    const k = tx === 0 ? 0 : tx === VIEW_W - 1 ? 2 : 1;
    sprite(ctx, art.tiles, TILE, 20, T.grassL + k,tx * TILE, sy(GROUND - 1));
    sprite(ctx, art.tiles, TILE, 20, T.dirtL + k, tx * TILE, sy(0));
  }
  BLOCK_X.forEach((bx, i) => {
    const lift = s.pop && s.pop.i === i && s.pop.t < 0.2 ? 3 : 0;
    sprite(ctx, art.tiles, TILE, 20, T.block, bx * TILE, sy(BLOCK.y) - lift);
  });
  if (s.pop) sprite(ctx, art.tiles, TILE, 20, T.coin, BLOCK_X[s.pop.i] * TILE, sy(BLOCK.y) - 4 - 26 * Math.sin(Math.PI * Math.min(1, s.pop.t) * 0.5));
  const hop = HOP_PX * Math.sin(Math.PI * s.hop), frame = s.walk ? HERO[Math.floor(s.frame / 6) % 2] : HERO[0];
  sprite(ctx, art.chars, CH, 9, frame, s.at * TILE - CH / 2, (VIEW_H - GROUND) * TILE - CH - hop);
}

// `onChange` fires when the canvas is resized or the art has loaded: the page should redraw.
export function blocksView(canvas, onChange) {
  const ctx = canvas.getContext('2d'), view = { art: null, size: null };
  const small = Object.assign(document.createElement('canvas'), { width: VIEW_W * TILE, height: VIEW_H * TILE });
  view.draw = (scene, dark) => {
    if (!view.art || !view.size) return;
    const sctx = small.getContext('2d');
    sctx.imageSmoothingEnabled = false;
    paint(sctx, view.art, scene, skyFor(dark));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
  };
  new ResizeObserver(() => { view.size = fit(canvas, 5 / 8); onChange(); }).observe(canvas);
  loadArt(ART_URL).then(a => { view.art = a; onChange(); });
  return view;
}
