// What a lesson page needs to show the real level in a canvas: sizing, the art, one frame. The sim and renderer stay the game's own.
import * as render from './render.js';

const ART_URL = new URL('./art/', import.meta.url).href;

export const put = (node, text) => { if (node.textContent !== text) node.textContent = text; };
export const putHtml = (node, html) => { if (node.innerHTML !== html) node.innerHTML = html; };

export function fit(canvas, ratio) {
  const dpr = devicePixelRatio || 1, w = canvas.clientWidth, h = ratio ? w * ratio : canvas.clientHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  return { dpr, w, h };
}

// `onChange` fires when the canvas is resized or the art has loaded: the page should redraw.
export function levelView(canvas, onChange) {
  const ctx = canvas.getContext('2d'), view = { art: null, size: null };
  view.draw = (g, fx, dark) => {
    if (!view.art || !view.size) return;
    render.follow(fx, g);
    render.drawLevel(ctx, g, fx, view.art, { width: view.size.w, dpr: view.size.dpr, dark });
  };
  new ResizeObserver(() => { view.size = fit(canvas, 5 / 8); onChange(); }).observe(canvas);
  render.loadArt(ART_URL).then(a => { view.art = a; onChange(); });
  return view;
}
