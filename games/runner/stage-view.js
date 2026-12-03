// What a Coin Runner lesson page needs: text that only changes when it differs, and a canvas sized to its box.
export const put = (node, text) => { if (node.textContent !== text) node.textContent = text; };
export const putHtml = (node, html) => { if (node.innerHTML !== html) node.innerHTML = html; };

export function fit(canvas, ratio) {
  const dpr = devicePixelRatio || 1, w = canvas.clientWidth, h = ratio ? w * ratio : canvas.clientHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  return { dpr, w, h };
}
