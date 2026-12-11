export const cap = w => w[0].toUpperCase() + w.slice(1);
const SPEAKER = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2z"/><path class="tm-x" d="M11 6l4 4M15 6l-4 4"/></svg>';

// The Sound button, in the bar (`bar`, words hidden on a phone) or on the title; `paintSound` sets its words and pressed state.
export const soundHtml = bar => `<button class="tm-btn" type="button" data-snd${bar ? ' aria-label="Sound"' : ''}>${SPEAKER}<span${bar ? ' class="tm-w"' : ''}>Sound: off</span></button>`;
export const paintSound = (el, on) => el.querySelectorAll('[data-snd]').forEach(b => { b.lastChild.textContent = on ? 'Sound: on' : 'Sound: off'; b.setAttribute('aria-pressed', on); });
const LIST = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12"/></svg>';

// The markup both track pages write before any script runs; a world gives its unit word (room, station), canvas words, title screen, count, extra bar buttons, intro film and loader.
export const shellHtml = w => `<a class="tm-skip" href="#lessons" data-drawer>Skip to the list of lessons</a>
<canvas class="tm-cv" role="img" aria-label="${w.alt}"></canvas>
<div class="tm-vig"></div>
<div class="tm-pins" hidden></div>
<section class="tm-title" id="tm-title">${w.title}</section>
<header class="tm-bar" hidden><div class="tm-row"><button class="tm-btn" type="button" data-go="title">Menu</button>${w.barExtra}<button class="tm-btn" type="button" data-drawer>${LIST}Lessons</button></div><p class="tm-count">${w.count}</p></header>
<nav class="tm-strip" hidden aria-label="${cap(w.unit)}s"><button class="tm-btn" type="button" data-step="-1" aria-label="Previous ${w.unit}">&lsaquo;</button><button class="tm-btn tm-name" type="button" data-open></button><button class="tm-btn" type="button" data-step="1" aria-label="Next ${w.unit}">&rsaquo;</button></nav>
<section class="tm-panel" id="tm-panel" hidden tabindex="-1" aria-label="${cap(w.unit)}"></section>
${w.film}
<p class="tm-fps" hidden></p>
${w.loader}`;
