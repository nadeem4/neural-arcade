// A stage calls finish(el) when the learner has done what the lesson asked; lesson-page.js listens on #play.
export const finish = el => el.dispatchEvent(new CustomEvent('lesson-finish', { bubbles: true }));
