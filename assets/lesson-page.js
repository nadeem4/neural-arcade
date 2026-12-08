// Lesson page runtime. The generator bakes in everything from config; this runs Share, Done, the way line and the finish block.
// Importing video.js wires the click-to-play facade already on the page.
import './video.js';
import { mountSite } from './site.js';
import { lessonById } from './tracks/model.js';
import { trackById } from './tracks/index.js';
import { loadProgress, saveProgress, toggleDone } from './tracks/progress.js';
import { markDoneLabel } from './tracks/lesson-view.js';

function wireShare(doc) {
  const said = doc.getElementById('shareSaid');
  doc.getElementById('share')?.addEventListener('click', async () => {
    try {
      if (navigator.share) { await navigator.share({ title: doc.title, url: location.href }); return; }
      await navigator.clipboard.writeText(location.href);
      said.textContent = 'Link copied.';
      setTimeout(() => { said.textContent = ''; }, 2000);
    } catch { /* the learner closed the share menu, or the browser blocked the clipboard */ }
  });
}

function wireDrawer(doc, lesson, storage) {
  const open = doc.getElementById('openLessons');
  if (!open) return;
  const modules = Promise.all([import('../worlds/temple/map/drawer.js'), import('../worlds/temple/map/state.js')]);
  open.addEventListener('click', async () => {
    const [{ drawerHtml, openDrawer }, { mapState }] = await modules;
    const done = loadProgress(storage);
    openDrawer(doc.body, drawerHtml(mapState(done, trackById(lesson.trackId)), done, '../../', lesson.id), open);
  });
}

export function mountLessonPage({ id, doc = document, storage = globalThis.localStorage }) {
  wireShare(doc);
  const lesson = lessonById(id);
  if (!lesson || lesson.status !== 'live') return;
  wireDrawer(doc, lesson, storage);

  let progress = loadProgress(storage);
  const button = doc.getElementById('markDone');
  const foot = doc.getElementById('foot');
  const save = on => { progress = toggleDone(progress, lesson.id, on); saveProgress(progress, storage); }; // blocked storage: the visit still toggles
  const render = () => {
    const done = progress.includes(lesson.id);
    button.setAttribute('aria-pressed', String(done));
    button.innerHTML = markDoneLabel(done);
    foot?.classList.toggle('is-done', done);
    for (const seg of doc.querySelectorAll('.segs i')) seg.classList.toggle('done', progress.includes(seg.dataset.id));
  };
  if (!button) return;
  render();
  button.addEventListener('click', () => { save(!progress.includes(lesson.id)); render(); });
  doc.getElementById('play')?.addEventListener('lesson-finish', () => {
    save(true);
    render();
    const fin = doc.getElementById('finish');
    if (fin) fin.hidden = false;
  });
}

if (typeof document !== 'undefined') {
  mountSite('../../', () => document.dispatchEvent(new Event('na-theme')));
  mountLessonPage({ id: document.body.dataset.lesson });
}
