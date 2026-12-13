// The real temple stage (worlds/temple/map/scene.js) on a canvas, put in a pose frame by frame with no clock: the temple intro's own seek for room-intro, and seekLesson for a lesson's room.
import { createScene } from '../worlds/temple/map/scene.js';

export async function makeStage(canvas) {
  const scene = await createScene(canvas, { calm: false, onFrame() {}, onFps() {} });
  await scene.addHero();
  scene.setState({ here: 0, at: 0, lit: [] });
  scene.resize();
  let mode = '';
  return async (pose, pad) => {
    if (pose.kind === 'intro') {
      if (mode !== 'intro') { scene.setMode('title'); scene.startIntro({ frame() {}, end() {} }); mode = 'intro'; }
      scene.seek(pose.ms);
    } else {
      if (mode !== 'lesson') { scene.lesson(0); mode = 'lesson'; }
      scene.setPad(...pad);
      scene.seekLesson(pose);
    }
    await new Promise(done => requestAnimationFrame(() => done()));
  };
}
