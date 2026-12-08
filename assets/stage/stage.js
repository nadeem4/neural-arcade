// The stage: one dark box with a room, two chips, an opening card, scenes with a task, a result sheet,
// Back and Next, "Watch instead", a sound switch and (when the lesson has a map) a room and map switch.
//
// mountStage(root, build, world): `world` is { where, stops, makeView, loaded, link } (`loaded(paint)` calls paint(done, total) as the view's files arrive and settles when the view is ready, and is a promise that has already settled when left out; the generated page puts a `.st-ld` loader inside `root`, which the stage moves over the box until then; `where` ends the trail's spoken label, e.g. "the temple"; `link(html)` turns each mention of another lesson in the opening card's text and a scene's tale and means into a link, and is the identity when left out); `makeView(canvas, glCanvas)` returns the lesson's view (`glCanvas` sits behind `canvas`, for a view that draws in 3D). The stage uses its
// reset(), resize(), wait(ms), setFlat(on), setPad(top, bottom, right), turn(rad) when it has one (a sideways drag of more than 8 px on the canvas sends the angle, 300 px a radian; the view returns the angle it kept; a new scene sends 0) and the hooks onTap(tile) and
// onLand(move, { x, y, gain }) that it sets itself. `build({ view, chips, tape, btn, addLine, said, resync, paint })` (`said(text)` is a line only a screen reader hears; `tape(html)` fills the strip of tries under the chips; `btn(label, value, { off, on, aria })`: `on` true or false makes a pressed or unpressed switch for `seg`, `aria` names an icon-only button; resync re-reads the current scene's sync()) returns the lesson:
// { place, OPEN: { story, rules, title, body, start, sync }, STEPS, reset, map, auto }. A step may carry
// title, task, controls, act, tap, flat (opens the map view while the scene is on screen), keys (a key name to the `data-act` it presses), input (called with a range input in the sheet), live, done, tale, extra, means, sync, during and play.
import { finish } from '../finish.js';
import { ICON } from './icons.js';
import { makeSound } from './sound.js';
import { makeLoader } from './loader.js';

const val = v => (typeof v === 'function' ? v() : v || '');

export const seg = (label, html) => `<div class="st-seg" role="group" aria-label="${label}">${html}</div>`;

export const sheetTable = (head, rows, win = -1) => `<table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr${i === win ? ' class="st-win"' : ''}><th scope="row">${r[0]}</th>${r.slice(1).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

export const bell = cells => `<div class="st-bell">${cells.map(c => (typeof c === 'string' ? `<i>${c}</i>` : `<div><small>${c[0]}</small><b>${c[1]}</b></div>`)).join('')}</div>`;

const markup = where => `<ol class="st-trail" data-st="trail" aria-label="Where this lesson is in ${where}"></ol>
<div class="st-box" data-st="box" aria-label="Play this lesson">
  <canvas data-st="gl" aria-hidden="true"></canvas>
  <canvas data-st="cv" role="img"></canvas>
  <div class="st-floats" data-st="floats" aria-hidden="true"></div>
  <div class="st-top" data-st="top">
    <div class="st-segs" data-st="segs" aria-hidden="true"></div>
    <div class="st-row"><span class="st-chip" data-st="chipL"></span><span class="st-rt"><span class="st-chip" data-st="chipR"></span><span class="st-vs" data-st="viewSeg" role="group" aria-label="View" hidden></span><button class="st-snd" data-st="snd" type="button"></button></span></div>
    <div class="st-tape" data-st="tape"></div>
  </div>
  <div class="st-sheet" data-st="sheet" hidden><button class="st-fold" data-st="fold" type="button"></button><div class="st-res" data-st="res" aria-live="polite"></div><p class="st-sr" data-st="said" aria-live="polite"></p></div>
  <div class="st-bot" data-st="bot" hidden>
    <div class="st-cap" data-st="cap"></div>
    <div class="st-ctl" data-st="ctl"></div>
    <div class="st-nav" data-st="nav"></div>
  </div>
  <div class="st-intro" data-st="intro">
    <p class="st-k" data-st="ik"></p>
    <h2 data-st="ih"></h2>
    <ul class="st-how" data-st="how"></ul>
    <p data-st="ip"></p>
    <div class="st-irow"><button class="st-b st-go" data-st="start" type="button">${ICON.play}Step inside</button><button class="st-b" data-st="watch0" type="button">${ICON.eye}Watch instead</button></div>
  </div>
</div>`;

export function mountStage(root, build, { where, stops, makeView, loaded = () => Promise.resolve(), link = html => html }) {
  const ld = root.querySelector('.st-ld');
  root.innerHTML = markup(where);
  const $ = name => root.querySelector(`[data-st="${name}"]`);
  const [box, sheet, bot, top, intro, nav, ctl] = ['box', 'sheet', 'bot', 'top', 'intro', 'nav', 'ctl'].map($);
  const view = makeView($('cv'), $('gl')), audio = makeSound(), wide = () => matchMedia('(min-width: 861px)').matches;
  let ph = 0, busy = false, folded = false, rang = false, flat = false, picked = false;

  const btn = (label, value, { off = false, on = null, aria = '' } = {}) => `<button class="st-b st-act" type="button" data-act="${value}"${aria ? ` aria-label="${aria}"` : ''}${on === null ? '' : ` aria-pressed="${on}"`}${busy || off ? ' disabled' : ''}>${on !== null || /^<svg/.test(label) ? '' : ICON.play}${label}</button>`;
  const chips = (l, r) => { $('chipL').innerHTML = l; $('chipR').innerHTML = r; };
  const tape = html => { $('tape').innerHTML = html; };
  const addLine = html => $('res').querySelector('[data-st="extra"]').insertAdjacentHTML('beforeend', html);
  const resync = () => S().sync();
  const said = text => { $('said').textContent = text; };
  const L = build({ view, chips, tape, btn, addLine, said, resync, paint });
  const S = () => L.STEPS[ph - 1], ready = () => ph === 0 || !S().task || S().done();

  const paintSound = () => {
    $('snd').setAttribute('aria-label', audio.muted ? 'Turn sound on' : 'Turn sound off');
    $('snd').innerHTML = `${ICON.sound(!audio.muted)}<span class="st-lb">${audio.muted ? 'Sound off' : 'Sound on'}</span>`;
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
    const one = (name, icon, label, on) => `<button type="button" data-view="${name}" aria-label="${label} view" aria-pressed="${on}">${icon}<span class="st-lb">${label}</span></button>`;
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

  const navHtml = ok => {
    const n = L.STEPS.length, off = busy ? ' disabled' : '';
    const back = `<button class="st-b st-sq" type="button" data-go="back" aria-label="Back"${off}>${ICON.back}<span class="st-lb">Back</span></button><span class="st-sp"></span>`;
    if (!ok) return `${back}<button class="st-b" type="button" data-go="watch"${off}>${ICON.eye}Watch instead</button>`;
    if (ph < n) return `${back}<button class="st-b st-go" type="button" data-go="next"${off}>Next${ICON.next}</button>`;
    return `${back}<button class="st-b st-sq" type="button" data-go="again" aria-label="Start again"${off}>${ICON.again}<span class="st-lb">Start again</span></button>`;
  };

  function paint() {
    intro.hidden = !!ph; top.hidden = bot.hidden = !ph;
    box.classList.toggle('st-play', !!ph);
    if (!ph) { sheet.hidden = true; return fit(); }
    const s = S(), ok = ready(), n = L.STEPS.length, was = root.ownerDocument?.activeElement?.dataset?.act;
    $('segs').innerHTML = L.STEPS.map((_, i) => `<i${i < ph ? ' class="st-on"' : ''}></i>`).join('');
    $('cap').innerHTML = `<p class="st-k">Scene ${ph} of ${n}</p><b>${s.title}</b>${ok ? '' : `<p>${val(s.task)}</p>`}`;
    $('res').innerHTML = ok ? `${val(s.tale) ? `<p>${link(val(s.tale))}</p>` : ''}${val(s.extra)}<p class="st-sum">${link(val(s.means))}</p>` : val(s.live);
    sheet.hidden = !$('res').textContent.trim();
    sheet.scrollTop = 0;
    const fold = $('fold');
    fold.hidden = !ok; sheet.classList.toggle('st-folded', folded && ok);
    fold.setAttribute('aria-expanded', String(!(folded && ok))); fold.textContent = folded ? 'Show the working' : 'Hide the working';
    ctl.innerHTML = val(s.controls);
    if (!busy && ok && !ctl.querySelector(':enabled')) ctl.innerHTML = '';
    if (was) root.querySelector(`[data-act="${was}"]:not(:disabled)`)?.focus({ preventScroll: true });
    nav.innerHTML = navHtml(ok);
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

  view.onLand = (c, { x, y, gain }) => {
    audio.play(c.outcome === 'pit' ? 'pit' : c.outcome ? 'coins' : 'step');
    if (!gain && c.outcome !== 'pit') return;
    $('floats').innerHTML = `<span class="st-fl ${gain > 0 ? 'st-win' : 'st-pit'}" style="left:${x}px;top:${y}px">${gain > 0 ? '+' : gain < 0 ? '−' : ''}${Math.abs(gain)}</span>`;
    setTimeout(() => { $('floats').innerHTML = ''; }, 950);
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
  nav.onclick = e => {
    const b = e.target.closest('[data-go]');
    if (!b || b.disabled) return;
    audio.play('tick');
    const how = b.dataset.go;
    if (how === 'back') go(ph - 1, false);
    else if (how === 'next') go(ph + 1, true);
    else if (how === 'watch') watch();
    else { view.reset(); L.reset(); rang = false; go(0, false); }
  };
  $('start').onclick = () => { audio.unlock(); audio.play('stone'); go(1, true); };
  $('watch0').onclick = async () => { audio.unlock(); await go(1, true); if (!ready()) watch(); };
  $('snd').onclick = () => { audio.unlock(); audio.toggle(); paintSound(); };
  $('viewSeg').onclick = e => {
    const b = e.target.closest('[data-view]');
    if (!b) return;
    picked = b.dataset.view === 'map'; show(picked); audio.play('tick');
  };

  new ResizeObserver(() => view.resize()).observe($('cv'));
  for (const el of [sheet, bot, top, intro]) new ResizeObserver(fit).observe(el);

  const { OPEN } = L;
  $('trail').innerHTML = stops.map((s, i) => `<li class="${i < L.place ? 'st-past' : i === L.place ? 'st-here' : ''}"${i === L.place ? ' aria-current="step"' : ''}><span>${s}</span></li>`).join('');
  if (OPEN.start) $('start').innerHTML = ICON.play + OPEN.start;
  $('ik').textContent = OPEN.story;
  $('how').innerHTML = OPEN.rules.map(([i, t]) => `<li>${ICON[i]}${link(t)}</li>`).join('');
  $('ih').textContent = OPEN.title; $('ip').innerHTML = link(val(OPEN.body));
  $('viewSeg').hidden = !L.map && !view.turn;
  paintSound(); paintView();
  go(0, false);
  if (ld) {
    const loader = makeLoader(ld);
    box.append(ld);
    box.classList.add('st-wait');
    loaded(loader.progress).then(() => requestAnimationFrame(() => { loader.done(); box.classList.remove('st-wait'); }));
  }
}
