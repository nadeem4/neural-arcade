import { esc } from '../tracks/shell.js';

const SAYS = ['Lighting the torches.', 'Laying the floor.', 'Waking the explorer.'];

export const percent = (done, total) => Math.round(done / total * 100);
export const sayAt = (done, total, says = SAYS) => says[Math.min(says.length - 1, Math.floor(done / total * says.length))];

// A tick for each file that finishes loading: paint(done, total) runs once per file, so the bar is full only when the last one is in.
export const counter = (total, paint) => { let done = 0; return () => paint(Math.min(++done, total), total); };

export const loaderHtml = ({ label, name, sub, link, says }) => `<div class="st-ld"${says ? ` data-says="${esc(JSON.stringify(says))}"` : ''} role="status" aria-live="polite"><p class="st-ld-k">${esc(label)}</p><h2>${esc(name)}</h2><p class="st-ld-sub">${esc(sub)}</p><div class="st-ld-track" aria-hidden="true"><i></i></div><p class="st-ld-say">${(says ?? SAYS)[0]}</p>${link ? `<a href="${esc(link.href)}" data-drawer>${esc(link.text)}</a>` : ''}</div>`;

export function makeLoader(el) {
  const says = el.dataset.says ? JSON.parse(el.dataset.says) : SAYS;
  const bar = el.querySelector('.st-ld-track i'), say = el.querySelector('.st-ld-say');
  return {
    progress(done, total) { bar.style.width = `${percent(done, total)}%`; say.textContent = sayAt(done, total, says); },
    done() { el.classList.add('st-out'); setTimeout(() => el.remove(), 700); },
  };
}
