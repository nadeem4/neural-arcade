// Lesson page runtime. The generator bakes in everything from config; this runs Mark as done.
// Importing video.js wires the click-to-play facade already on the page.
import './video.js';
import { mountSite } from './site.js';
import { lessonById } from './tracks/model.js';
import { loadProgress, saveProgress, toggleDone } from './tracks/progress.js';
import { markDoneLabel } from './tracks/lesson-view.js';

export function mountLessonPage({ id, doc = document, storage = globalThis.localStorage }) {
  const lesson = lessonById(id);
  if (!lesson || lesson.status !== 'live') return;

  let done = loadProgress(storage).includes(lesson.id);
  const button = doc.getElementById('markDone');
  const render = () => {
    button.setAttribute('aria-pressed', String(done));
    button.innerHTML = markDoneLabel(done);
  };
  if (button) {
    render();
    button.addEventListener('click', () => {
      done = !done;
      saveProgress(toggleDone(loadProgress(storage), lesson.id, done), storage); // blocked storage: the visit still toggles
      render();
    });
  }
}

if (typeof document !== 'undefined') {
  mountSite('../../', () => document.dispatchEvent(new Event('na-theme')));
  mountLessonPage({ id: document.body.dataset.lesson });
}
