// The stage's view of the outpost: the five functions and two hooks mountStage drives, over a scene (scene.js) that draws on the canvas behind.
export const makeView = (cv, gl, scene, alt) => {
  cv.setAttribute('aria-label', alt);
  scene.attach(gl);
  const view = {
    onTap: null,
    onLand: null,
    reset() {},
    setFlat() {},
    wait: ms => new Promise(r => setTimeout(r, ms)),
    setPad: scene.setPad,
    resize: () => scene.resize(gl),
  };
  view.resize();
  return view;
};
