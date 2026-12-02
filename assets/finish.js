// A stage calls finish(el) when the learner has done what the lesson asked; lesson-page.js listens on #play.
export function finish(el) {
  if (el.dataset.finished) return;
  el.dataset.finished = '1';
  el.dispatchEvent(new CustomEvent('lesson-finish', { bubbles: true }));
}
