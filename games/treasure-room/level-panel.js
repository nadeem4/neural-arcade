// One Treasure Room level (room, readouts, panel, (i) buttons) mounted into any element: the game page mounts it.
// The (i) icon is an SVG <symbol id="i"> that the host page must define once.
import { createRoomHost } from './room-host.js';
import { createLoader } from './room-loader.js';
import { OVERLAYS_FOR_LEVEL } from './room-overlays.js';
import { roomForLevel } from './sim.js';
import { levelById, assumesHtml } from './levels.js';
import { INFO } from './words.js';
import { lessonOfLevel, flatLessons } from '../../assets/tracks/model.js';
import * as levelValue from './level-value.js';
import * as levelMdp from './level-mdp.js';

const views = { value: levelValue, mdp: levelMdp };
// The built levels in track order: the game's level order is the lessons' order.
export const BUILT_LEVELS = flatLessons().filter(l => l.game === 'treasure-room' && l.level in views).map(l => l.level);

export function levelPanelHtml({ showTitle = true } = {}) {
  return `
    <div class="stage">
      <div class="stage-head"><span class="live"><i></i><b>The room</b></span>
        <span class="stage-tools"><button class="info" type="button" aria-expanded="false" aria-controls="info-room" aria-label="Explain the room" title="What is this?"><svg aria-hidden="true"><use href="#i"/></svg></button></span></div>
      <p class="info-text" id="info-room" data-info="room" hidden></p>
      <div class="stage-body">
        <div class="room" id="roomBox" data-label="A five by five room. The robot starts on the left, the treasure is at the bottom right, there is a pit in the middle and two walls.">
          <div class="tilegrid" id="tiles" hidden></div>
        </div>
      </div>
      <p class="say" id="say" aria-live="off"></p>
      <dl class="readouts">
        <div><dt>Steps</dt><dd class="num" id="steps">0</dd></div>
        <div><dt>Score</dt><dd class="num" id="score">0</dd></div>
      </dl>
    </div>

    <aside class="panel" id="levelPanel" aria-label="Controls">
      <section>
        ${showTitle ? '<h2><span id="levelTitle"></span></h2>' : ''}
        <p id="levelBrief"></p>
        <div id="levelAssumes"></div>
        <p class="lesson-line" id="status"></p>
      </section>
      <section class="controls" data-levels="value" aria-labelledby="vh" hidden>
        <h2><span id="vh">Sweep the values</span> <button class="info" type="button" aria-expanded="false" aria-controls="info-sweep" aria-label="Explain sweeping" title="What is this?"><svg aria-hidden="true"><use href="#i"/></svg></button></h2>
        <p class="info-text" id="info-sweep" data-info="sweep" hidden></p>
        <div class="row-btns">
          <button class="btn primary" type="button" id="sweep">Sweep</button>
          <button class="btn" type="button" id="sweep10">Sweep x10</button>
          <button class="btn" type="button" id="walkUp">Walk uphill</button>
          <button class="btn" type="button" id="resetSweeps">Reset</button>
        </div>
        <p class="why" id="walkUpWhy"></p>
        <output class="sweep-info" id="sweepInfo">Sweep 0</output>
        <label class="gamma-row" for="valueGamma">Discount <output id="valueGammaOut">0.90</output>
          <button class="info" type="button" aria-expanded="false" aria-controls="info-vgamma" aria-label="Explain the discount" title="What is this?"><svg aria-hidden="true"><use href="#i"/></svg></button></label>
        <p class="info-text" id="info-vgamma" data-info="gamma" hidden></p>
        <input class="gamma" type="range" id="valueGamma" min="0.1" max="1" step="0.05" value="0.9">
        <p id="valueGammaHint"></p>
        <p class="heat-legend"><i class="heat-bar" aria-hidden="true"></i> faint = worse, bright = better</p>
      </section>
      <section class="controls" data-levels="mdp" aria-labelledby="mh" hidden>
        <h2><span id="mh">The floor</span> <button class="info" type="button" aria-expanded="false" aria-controls="info-ice" aria-label="Explain the icy floor" title="What is this?"><svg aria-hidden="true"><use href="#i"/></svg></button></h2>
        <p class="info-text" id="info-ice" data-info="ice" hidden></p>
        <div class="row-btns">
          <button class="btn" type="button" id="dry" aria-pressed="true">Dry floor</button>
          <button class="btn" type="button" id="icy" aria-pressed="false">Icy floor</button>
          <button class="btn primary" type="button" id="walkPlan">Walk the plan</button>
        </div>
        <p id="floorNote"></p>
        <div class="row-btns">
          <button class="btn" type="button" id="trips">Run 20 trips</button>
          <button class="btn" type="button" id="showMdp">Show the MDP</button>
          <button class="info" type="button" aria-expanded="false" aria-controls="info-tags" aria-label="Explain the five parts" title="What is this?"><svg aria-hidden="true"><use href="#i"/></svg></button>
        </div>
        <p class="info-text" id="info-tags" data-info="tags" hidden></p>
        <output class="sum" id="tripsOut"></output>
        <ul class="tags" id="tags"></ul>
      </section>
    </aside>
`;
}

export const tileSelector = (x, y) => `[data-x="${x}"][data-y="${y}"]`;

// A tile's own click (or Enter on it) bubbles up to the room box; it must not be forwarded again.
export function forwardTap({ e, box, tiles, host }) {
  if (box.dataset.room !== '3d' || tiles.hidden || tiles.contains(e.target)) return;
  const c = host.cellAt(e);
  if (c) tiles.querySelector(tileSelector(c.x, c.y))?.click();
}

// Keyboard focus on a tile shows the ring on that cell in the room; leaving the grid clears it.
export function wireTileFocus({ tiles, host }) {
  tiles.addEventListener('focusin', e => {
    const { x, y } = e.target.dataset ?? {};
    if (x !== undefined) host.setFocus({ x: Number(x), y: Number(y) });
  });
  tiles.addEventListener('focusout', () => host.setFocus(null));
}

// The level's lesson name; an unbuilt id reads as the first level, like the mount.
export const levelName = id => lessonOfLevel('treasure-room', BUILT_LEVELS.includes(id) ? id : BUILT_LEVELS[0]).title;

// Mounts level id into root and returns { id, redraw(), destroy(), host }. An unbuilt id falls back to the first level.
// The room is drawn by a room host in 3D; a loader panel shows progress, or a failure with Try again (see room-host.js, room-loader.js).
// The caller redraws on a theme change (handle.redraw).
export function mountLevelPlay(root, { id, title = '', showTitle = true } = {}) {
  root.innerHTML = levelPanelHtml({ showTitle });
  const $ = id => root.querySelector(`#${id}`);
  const box = $('roomBox'), tiles = $('tiles');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let view = null;

  id = BUILT_LEVELS.includes(id) ? id : BUILT_LEVELS[0];
  const room = roomForLevel(id);
  // The loader comes first: the host reports its first state synchronously inside createRoomHost.
  let host;
  const loader = createLoader(box, { title: title || levelName(id), onRetry: () => host.retry(), reduceMotion: reduceMotion.matches });
  host = createRoomHost({
    box, room, reduceMotion: reduceMotion.matches,
    onState: (state, reason) => { if (state === 'loading') loader.loading(); else if (state === '3d') loader.done(); else loader.fail(reason); },
    onProgress: loader.progress,
  });
  host.setOverlays(OVERLAYS_FOR_LEVEL[id]);

  // ui.canvas is the room box, so a click on the 3D canvas reaches the level.
  const ui = {
    canvas: box, room, panel: $('levelPanel'), tiles,
    draw: host.draw,
    cellAt: host.cellAt,
    say: t => { $('say').textContent = t; },
    readout(steps, score) { $('steps').textContent = steps; $('score').textContent = score; },
  };

  const level = levelById(id);
  root.querySelectorAll('[data-levels]').forEach(el => { el.hidden = !el.dataset.levels.split(' ').includes(id); });
  if (showTitle) $('levelTitle').textContent = title;
  $('levelBrief').textContent = level.brief;
  $('levelAssumes').innerHTML = assumesHtml(level);
  $('status').textContent = level.lesson;
  root.querySelectorAll('.info-text[data-info]').forEach(p => { p.textContent = INFO[p.dataset.info]; });
  root.querySelectorAll('.info').forEach(btn => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    $(btn.getAttribute('aria-controls')).hidden = !open;
  }));

  const redraw = () => view?.redraw();
  // Watch the room box, not root: the game page lays root out with display: contents, which has no box to observe.
  const resize = new ResizeObserver(() => { host.resize(); redraw(); });
  resize.observe(box);

  // In 3D the tile buttons sit under the picture and take no pointer, so a tap on the room clicks the tile it lands on.
  box.addEventListener('click', e => forwardTap({ e, box, tiles, host }));
  wireTileFocus({ tiles, host });

  host.resize();
  view = views[id].mount(ui);

  return {
    id, redraw, host,
    destroy() {
      view?.destroy();
      view = null;
      host.destroy();
      loader.destroy();
      resize.disconnect();
      root.innerHTML = '';
    },
  };
}
