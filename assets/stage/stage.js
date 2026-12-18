// The stage: one dark box with a room, two chips, an opening card, scenes with a task, a result sheet,
// Back and Next, "Watch instead", a sound switch and (when the lesson has a map) a room and map switch.
//
// mountStage(root, build, world): the generated page already holds the stage (`stageHtml` in skeleton.js: the trail, the box and a `.st-ld` loader inside it, the box marked `st-wait`) and mountStage wires it. `world` is { makeView, loaded, link, sound } (the loader's lines come from the markup, `data-says` on `.st-ld`, the temple's when it has none; `loaded(paint)` calls paint(done, total) as the view's files arrive and settles when the view is ready, and is a promise that has already settled when left out; the loader fades and `st-wait` goes then; `link(html)` turns each mention of another lesson in the opening card's text and a scene's tale and means into a link, and is the identity when left out; `sound` is the world's bank, `{ base, cues, bed, voice }`, for the sample player in sound.js, which fetches those files on the first tap and plays them, and with no bank the stage is silent); `makeView(canvas, glCanvas)` returns the lesson's view (`glCanvas` sits behind `canvas`, for a view that draws in 3D). The stage uses its
// reset(), resize(), wait(ms), setFlat(on), setPad(top, bottom, right), turn(rad) when it has one (a sideways drag of more than 8 px on the canvas sends the angle, 300 px a radian; the view returns the angle it kept; a new scene sends 0) and the hooks onTap(tile),
// onLand(move, { x, y, gain }) and onOpen() (a chest's lid starts to open) that it sets itself. `build({ view, chips, tape, btn, addLine, said, resync, paint, audio })` (`audio` is the player: `play(cue)`, `follow(level)`, `muted`; `said(text)` is a line only a screen reader hears; `tape(html)` fills the strip of tries under the chips; `btn(label, value, { off, on, aria })`: `on` true or false makes a pressed or unpressed switch for `seg`, `aria` names an icon-only button; resync re-reads the current scene's sync()) returns the lesson:
// { place, OPEN: { story, rules, title, body, start, sync }, STEPS, reset, map, auto }. A step may carry
// title, task, controls, act, tap, flat (opens the map view while the scene is on screen), keys (a key name to the `data-act` it presses), input (called with a range input in the sheet), live, done, tale, extra, means, next (the line after means: the question the scene leaves open), sync, during and play.
import { finish } from '../finish.js';
import { esc } from '../tracks/shell.js';
import { ICON } from './icons.js';
import { makeSound } from './sound.js';
import { makeLoader } from './loader.js';

const val = v => (typeof v === 'function' ? v() : v || '');

export const seg = (label, html) => `<div class="st-seg" role="group" aria-label="${label}">${html}</div>`;

export const sheetTable = (head, rows, win = -1) => `<table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr${i === win ? ' class="st-win"' : ''}><th scope="row">${r[0]}</th>${r.slice(1).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

// One floating word over the box, gone after 950 ms. `style` adds to the inline position.
export const float = (root, html, cls, x, y, style = '') => {
  const el = root.querySelector('[data-st="floats"]');
  el.innerHTML = `<span class="st-fl ${cls}" style="left:${x}px;top:${y}px${style}">${html}</span>`;
  setTimeout(() => { el.innerHTML = ''; }, 950);
};

export const bell = cells => `<div class="st-bell">${cells.map(c => (typeof c === 'string' ? `<i>${c}</i>` : `<div><small>${c[0]}</small><b>${c[1]}</b></div>`)).join('')}</div>`;

export function mountStage(root, build, { makeView, loaded = () => Promise.resolve(), link = html => html, sound }) {
  const ld = root.querySelector('.st-ld');
  const $ = name => root.querySelector(`[data-st="${name}"]`);
  const [box, sheet, bot, top, intro, nav, ctl] = ['box', 'sheet', 'bot', 'top', 'intro', 'nav', 'ctl'].map($);
  const view = makeView($('cv'), $('gl')), audio = makeSound(sound), wide = () => matchMedia('(min-width: 861px)').matches;
  let ph = 0, busy = false, folded = false, rang = false, flat = false, picked = false;

  const btn = (label, value, { off = false, on = null, aria = '' } = {}) => `<button class="st-b st-act" type="button" data-act="${value}"${aria ? ` aria-label="${aria}"` : ''}${on === null ? '' : ` aria-pressed="${on}"`}${busy || off ? ' disabled' : ''}>${on !== null || /^<svg/.test(label) ? '' : ICON.play}${label}</button>`;
  const chips = (l, r) => { $('chipL').innerHTML = l; $('chipR').innerHTML = r; };
  const tape = html => { const el = $('tape'); el.innerHTML = html; el.scrollLeft = el.scrollWidth; };
  const addLine = html => $('res').querySelector('[data-st="extra"]').insertAdjacentHTML('beforeend', html);
  const resync = () => S().sync();
  const said = text => { $('said').textContent = text; };
  const L = build({ view, chips, tape, btn, addLine, said, resync, paint, audio });
  const S = () => L.STEPS[ph - 1], ready = () => ph === 0 || !S().task || S().done();

  const paintSound = () => {
    $('snd').setAttribute('aria-label', 'Sound');
    $('snd').setAttribute('aria-pressed', !audio.muted);
    $('snd').dataset.tip = audio.muted ? 'Sound is off' : 'Sound is on';
    $('snd').innerHTML = ICON.sound(!audio.muted);
  };
  let angle = 0;
  const cv = $('cv');
  let swallow = false;
  cv.addEventListener('click', e => { if (swallow) e.stopImmediatePropagation(); }, { capture: true });
  cv.addEventListener('pointerdown', down => {
    const from = angle;
    swallow = false;
    let turning = false;
    const move = e => {
      const dx = e.clientX - down.clientX;
      if (!turning && (!view.turn || Math.abs(dx) <= 8 || Math.abs(dx) < Math.abs(e.clientY - down.clientY))) return;
      if (!turning) { turning = true; cv.setPointerCapture(down.pointerId); }
      angle = view.turn(from + dx / 300) ?? 0;
    };
    const up = () => {
      cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up);
      swallow = turning;
    };
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  });
  const paintView = () => {
    const one = (name, icon, label, on) => `<button type="button" data-view="${name}" aria-label="${label} view" aria-pressed="${on}" data-tip="${label} view">${icon}</button>`;
    $('viewSeg').innerHTML = one('room', ICON.room, 'Room', !flat) + one('map', ICON.grid, 'Map', flat);
  };

  const show = on => { if (on === flat) return; flat = on; view.setFlat(on); paintView(); };

  let q = 0, lastHt, lastHb;
  const fit = () => q ||= requestAnimationFrame(() => {
    q = 0;
    if (!ph) return view.setPad(12, intro.offsetHeight - 100, 0);
    const on = sheet.offsetHeight > 0, ht = top.offsetHeight, hb = bot.offsetHeight - 34;
    if (ht !== lastHt) box.style.setProperty('--ht', (lastHt = ht) + 'px');
    if (hb !== lastHb) box.style.setProperty('--hb', (lastHb = hb) + 'px');
    view.setPad(ht + 6, hb + (!wide() && on ? sheet.offsetHeight + 8 : 0), wide() && on ? sheet.offsetWidth + 20 : 0);
  });

  // A scene whose only control is one button gets no Watch instead: watching would press that same button.
  // A button in the sheet that cannot be pressed, such as a chest card on show, is not a choice.
  const alive = html => html.replace(/<button[^>]*\bdisabled\b[^>]*>/g, '');
  const asks = () => !!(L.auto?.[ph] || S().tap || S().keys || (ctl.innerHTML + alive($('res').innerHTML)).split('data-act=').length > 2);
  const read = html => {
    const m = html.split('data-act=').length === 2 && !html.includes('<input') && /<button([^>]*?)data-act="([^"]*)"([^>]*)>([\s\S]*?)<\/button>/.exec(html);
    return m ? { act: m[2], off: /\bdisabled\b/.test(m[1] + m[3]), label: m[4] } : null;
  };
  const lone = i => { const s = L.STEPS[i - 1]; return !s || s.tap || s.keys || s.play || L.auto?.[i] ? null : read(val(s.controls) + alive(val(s.live))); };
  const text = html => html.replace(/<[^>]*>/g, '').trim();
  const sq = (attr, label, icon, off) => `<button class="st-b st-sq" type="button" ${attr} aria-label="${label}" data-tip="${label}"${off}>${icon}</button>`;
  const navHtml = ok => {
    const n = L.STEPS.length, off = busy ? ' disabled' : '';
    const back = `<button class="st-b st-sq" type="button" data-go="back" aria-label="Back"${off}>${ICON.back}<span class="st-lb">Back</span></button>`;
    const act = ok ? null : lone(ph);
    if (act) { ctl.innerHTML = ''; return `${back}<button class="st-b st-go" type="button" data-act="${act.act}"${busy || act.off ? ' disabled' : ''}>${act.label}</button>`; }
    if (!ok) return asks() ? `${back}<span class="st-sp"></span><button class="st-b" type="button" data-go="watch"${off}>${ICON.eye}Watch instead</button>` : `${back}<span class="st-sp"></span>`;
    const left = read(ctl.innerHTML);
    let replay = '';
    if (left && ph === n) ctl.innerHTML = '';
    else if (left && !left.off) { replay = sq(`data-act="${left.act}"`, text(left.label), ICON.again, off); ctl.innerHTML = ''; }
    if (ph < n) {
      const nx = lone(ph + 1), s = L.STEPS[ph], needs = s.task && !s.done();
      const label = nx && !nx.off && needs ? nx.label : `Next${ICON.next}`;
      return `${back}${replay}<button class="st-b st-go" type="button" data-go="next"${off}>${label}</button>`;
    }
    const foot = root.ownerDocument?.querySelector?.('.fnext');
    const again = sq('data-go="again"', 'Start again', ICON.again, off);
    if (!foot) return `${back}<span class="st-sp"></span>${replay}${again}`;
    const words = foot.querySelector('.n-l')?.textContent.replace(/^Next: /, '') ?? foot.textContent.trim();
    return `${back}${replay}${again}<a class="st-b st-go" href="${foot.getAttribute('href')}">${esc(words)}${ICON.next}</a>`;
  };

  function paint() {
    intro.hidden = !!ph; top.hidden = bot.hidden = !ph;
    box.classList.toggle('st-play', !!ph);
    if (!ph) { sheet.hidden = true; return fit(); }
    const s = S(), ok = ready(), n = L.STEPS.length, was = root.ownerDocument?.activeElement?.dataset?.act;
    $('segs').innerHTML = L.STEPS.map((_, i) => `<i${i < ph ? ' class="st-on"' : ''}></i>`).join('');
    $('cap').innerHTML = `<p class="st-k">Scene ${ph} of ${n}</p><b>${s.title}</b>${ok ? '' : `<p>${val(s.task)}</p>`}`;
    $('res').innerHTML = ok ? `${val(s.tale) ? `<p>${link(val(s.tale))}</p>` : ''}${val(s.extra)}<p class="st-sum">${link(val(s.means))}</p>${s.next ? `<p class="st-next">${s.next}</p>` : ''}` : val(s.live);
    sheet.hidden = !$('res').textContent.trim();
    sheet.scrollTop = 0;
    const fold = $('fold');
    fold.hidden = !ok; sheet.classList.toggle('st-folded', folded && ok);
    fold.setAttribute('aria-expanded', String(!(folded && ok))); fold.textContent = folded ? 'Show the working' : 'Hide the working';
    ctl.innerHTML = val(s.controls);
    nav.innerHTML = navHtml(ok);
    if (!busy && ok && !ctl.querySelector(':enabled')) ctl.innerHTML = '';
    if (was) root.querySelector(`[data-act="${was}"]:not(:disabled)`)?.focus({ preventScroll: true });
    if (ph === n && ok && !busy && !rang) { rang = true; audio.play('chime'); finish(root); }
    fit();
  }

  async function guarded(fn) {
    if (busy) return;
    busy = true; paint();
    try { await fn(); } finally { busy = false; paint(); }
  }

  function go(n, forward) {
    ph = n; folded = false; angle = view.turn?.(0) ?? 0;
    show(!!(n && S().flat) || picked);
    if (!n) { L.OPEN.sync(); return paint(); }
    const s = S();
    if (!(s.play && forward && !s.seen)) { s.sync(); return paint(); }
    s.seen = true; paint();
    return guarded(async () => {
      $('cap').innerHTML = `<p class="st-k">Scene ${ph} of ${L.STEPS.length}</p><b>${s.title}</b><p>${s.during}</p>`;
      $('res').innerHTML = '<div data-st="extra"></div>'; sheet.hidden = false; ctl.innerHTML = '';
      fit();
      await s.play();
    });
  }

  // "Watch instead": the stage presses what the scene asks for, or runs the lesson's own routine for that scene.
  const watch = () => guarded(async () => {
    for (let i = 0; i < 40 && !ready(); i++) {
      const auto = L.auto?.[ph];
      if (auto) await auto();
      else {
        busy = false; paint();
        const b = ctl.querySelector('[data-act]:enabled');
        busy = true; paint();
        if (!b) break;
        await S().act(b.dataset.act);
      }
      paint();
      await view.wait(420);
    }
  });

  view.onOpen = () => audio.play('creak');
  view.onLand = (c, { x, y, gain }) => {
    audio.play(c.outcome === 'pit' ? 'pit' : c.outcome ? 'coins' : 'step');
    if (!gain && c.outcome !== 'pit') return;
    float(root, `${gain > 0 ? '+' : gain < 0 ? '−' : ''}${Math.abs(gain)}`, gain > 0 ? 'st-win' : 'st-pit', x, y);
    if (gain < 0) { box.classList.add('st-shake'); setTimeout(() => box.classList.remove('st-shake'), 360); }
  };
  view.onTap = t => { if (ph && S()?.tap) guarded(() => S().tap(t)); };

  $('fold').onclick = () => { folded = !folded; audio.play('tick'); paint(); };
  const press = v => { if (S()?.act) guarded(() => S().act(v)); };
  ctl.onclick = sheet.onclick = e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) press(b.dataset.act); };
  $('res').oninput = e => S()?.input?.(e.target);
  root.ownerDocument?.addEventListener('keydown', e => {
    const v = ph && !busy && S().keys?.[e.key];
    if (!v || e.target.closest?.('input, textarea, select') || (!root.contains(e.target) && e.target !== root.ownerDocument.body) || !ctl.querySelector(`[data-act="${v}"]:enabled`)) return;
    e.preventDefault(); press(v);
  });
  let hold = 0;
  nav.onclick = e => {
    const b = e.target.closest('[data-go],[data-act]');
    if (!b || b.disabled) return;
    const how = b.dataset.go;
    if ((how === 'next' || !how) && Date.now() < hold) return;
    if (!how) return press(b.dataset.act);
    audio.play('tick');
    if (how === 'back') go(ph - 1, false);
    else if (how === 'next') {
      hold = Date.now() + 400;
      go(ph + 1, true);
      const run = lone(ph);
      if (run && !run.off && !ready()) press(run.act);
    }
    else if (how === 'watch') watch();
    else { view.reset(); L.reset(); rang = false; go(0, false); }
    if (!ph) box.scrollIntoView?.({ block: 'center' });
  };
  $('start').onclick = () => { audio.unlock(); audio.play('stone'); go(1, true); box.scrollIntoView?.({ block: 'center' }); };
  root.addEventListener('keydown', e => { if (e.key === 'Escape') e.target.closest('[data-tip]')?.classList.add('st-notip'); });
  root.addEventListener('focusout', e => e.target.classList.remove('st-notip'));
  if (sound) root.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  $('snd').onclick = () => { audio.unlock(); audio.toggle(); paintSound(); };
  $('viewSeg').onclick = e => {
    const b = e.target.closest('[data-view]');
    if (!b) return;
    picked = b.dataset.view === 'map'; show(picked); audio.play('tick');
  };

  new ResizeObserver(() => view.resize()).observe($('cv'));
  for (const el of [sheet, bot, top, intro]) new ResizeObserver(fit).observe(el);

  const { OPEN } = L;
  if (OPEN.start) $('start').innerHTML = ICON.play + OPEN.start;
  $('ik').textContent = OPEN.story;
  $('how').innerHTML = OPEN.rules.map(([i, t]) => `<li>${ICON[i]}${link(t)}</li>`).join('');
  $('ih').textContent = OPEN.title; $('ip').innerHTML = link(val(OPEN.body));
  $('viewSeg').hidden = !L.map && !view.turn;
  paintSound(); paintView();
  go(0, false);
  if (ld) {
    const loader = makeLoader(ld);
    loaded(loader.progress).then(() => requestAnimationFrame(() => { loader.done(); box.classList.remove('st-wait'); }));
  }
}
