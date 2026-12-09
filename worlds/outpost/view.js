// The stage's view of the outpost: the five functions and two hooks mountStage drives, over a scene (scene.js) that draws on the canvas behind. The 2D canvas on top carries the board's marks and its taps.
export const makeView = (cv, gl, scene, alt) => {
  cv.setAttribute('aria-label', alt);
  scene.attach(gl);
  const g = cv.getContext('2d');
  let dpr = 1;
  const view = {
    onTap: null,
    onLand: null,
    reset() {},
    setFlat: scene.setBoard,
    wait: ms => new Promise(r => setTimeout(r, ms)),
    setPad: scene.setPad,
    resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(cv.clientWidth * dpr)); cv.height = Math.max(1, Math.round(cv.clientHeight * dpr));
      return scene.resize(gl);
    },
    marks(draw) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
      draw?.(g);
    },
  };
  cv.addEventListener('click', e => { const b = cv.getBoundingClientRect(); view.onTap?.({ x: e.clientX - b.left, y: e.clientY - b.top }); });
  view.resize();
  return view;
};
