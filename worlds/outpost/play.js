import { mountStage, float, seg } from '../../assets/stage/stage.js';
import { counter } from '../../assets/stage/loader.js';
import { ICON } from '../../assets/stage/icons.js';
import { flatLessons, lessonById } from '../../assets/tracks/model.js';
import { linkLessons } from '../../assets/tracks/links.js';
import { loadMujoco } from './mujoco.js';
import { makeSim, AT_REST, DT } from './robot.js';
import { makeScene } from './scene.js';
import { makeView } from './view.js';
import { FAILED, SAYS } from './says.js';
import { fit, metres, boardPoint, paintMarks, paintGrid, paintFollow, paintTrails, paintWheel, paintCamera, paintTable, paintBars } from './board.js';
import { frame as armFrame, paintArm } from './arm.js';
import { BANK, makeFrame } from './sound.js';

const padHtml = `<span class="st-keys">You can also hold the Left or Right arrow key.</span><div class="st-pad"><button class="st-b" type="button" data-hold="-1" aria-label="Drive left">${ICON.back}</button><button class="st-b" type="button" data-hold="1" aria-label="Drive right">${ICON.next}</button></div>`;

// `make(kit)` is the lesson: it returns { alt, ready(), tick(), chips(), build(api) }. The world runs tick() every DT of the frame clock, scaled by kit.speed, and draws the robot from kit.sim.
// A lesson with `arm()` ({ a, b, bolt: { x, y, tol }, ghost: [up, down] or null, labels: [{ text, x, y, dy }] }) gets the arm's side view while a scene is flat, loaded only for it (arm-view.js); `kit.area()` is the clear area, for a tap read with `unframe(frame(area), point)`.
// A lesson with `yard: [W, H]` and `marks()` ({ route, trail, dots, beacon, ring, note }), `grid()` ({ opened, mine, path, goal, note }, a room of tiles), `follow()` ({ path, band, trace, from, aim, goal }, a path to drive), `trails()` ({ lines: [{ pts, kind }], dots: [{ x, y, kind }], shelf: [x, y], reach, label }, paths and dots in map metres; `shelf` may be left out) or `wheel()` ({ z, note }, one wheel at height `z` metres over a floor line, drawn five times taller) or `table()` ({ objs: [{ x, y, col (0 to 4), kind (0 to 4), name, target }], from, to, say, verdict }, four objects on the floor and a line to the one chosen) or `bars()` ({ title, bars: [{ name, lessons, on, tag }] }, stacked bars, lit when on) or `camera()` ({ side, shelf, path, ok, pic, cells, label }, a square workshop of `side` metres with its shelf and path, and beside it the picture a camera takes of it), gets the top-down board while a scene is flat; `kit.blocks(cells)` puts crates on it at map metres [x, y]. With `{ physics: false }` MuJoCo never loads, there is no kit.makeSim and kit.sim is the robot at rest.
export function play(root, make, { physics = true } = {}) {
  const id = document.body.dataset.lesson, self = lessonById(id);
  const say = root.querySelector('.st-ld-say');
  const mujoco = physics ? loadMujoco() : null;
  const scene = makeScene(self.partIndex, self.n);
  let mj, view, audio, sound, setChips = () => {}, lastChips = '', ready = false, visible = true, looping = false, pending = null;

  const kit = {
    sim: null, F: 0, speed: 1, glow: false, held: 0, onHold: null, padHtml, seg,
    get board() { return scene.onBoard(); },
    cv: null,
    point: pt => boardPoint(pt, scene.area(), L.yard),
    top: (x, y, h, body = 'robot') => scene.top(x, y, h, body),
    blocks: cells => scene.blocks(cells),
    area: () => scene.area(),
    metres: pt => metres(pt, scene.area(), L.yard),
    reset(sim, th = 0, x = 0, rise = true) {
      if (rise && sim === kit.sim) scene.lift();
      sim.reset(th, x); kit.F = 0;
    },
    show(sim) { kit.sim = sim; scene.show(sim); },
    flag: x => scene.flag(x),
    dial: (id, label, min, max, step, value) => `<label class="st-line" for="${id}">${label}</label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">`,
    plot({ lines, x, y, xl, yl }) {
      const w = 420, h = 170, pl = 34, B = 24, px = v => pl + (v - x[0]) / (x[1] - x[0]) * (w - pl - 8), py = v => h - B - (Math.max(y[0], Math.min(y[1], v)) - y[0]) / (y[1] - y[0]) * (h - B - 10);
      return `<svg class="st-curve" viewBox="0 0 ${w} ${h}" role="img" aria-label="${yl} against ${xl}"><path d="M${pl} 8V${h - B}H${w - 8}" fill="none" class="st-line-dim"/>`
        + lines.map(l => `<polyline fill="none" class="${l.gold ? 'st-goldline' : 'st-line-dim'}" points="${l.pts.map(([a, b]) => `${px(a).toFixed(1)},${py(b).toFixed(1)}`).join(' ')}"/>${l.label ? `<text x="${px(l.pts.at(-1)[0]).toFixed(1)}" y="${(py(l.pts.at(-1)[1]) + (l.below ? 14 : -5)).toFixed(1)}" text-anchor="end">${l.label}</text>` : ''}`).join('')
        + `<text x="${pl}" y="${h - 6}">${x[0]}</text><text x="${w - 8}" y="${h - 6}" text-anchor="end">${x[1]} ${xl}</text><text x="4" y="16">${y[1]}</text><text x="4" y="${h - B}">${y[0]}</text><text x="${pl + 6}" y="16">${yl}</text></svg>`;
    },
    float(text) {
      const { W, H, pad } = scene.box();
      float(root, text, 'st-pit', (W - pad.r) / 2, pad.t + (H - pad.t - pad.b) * .3, ';white-space:nowrap');
    },
  };
  if (physics) kit.makeSim = opts => makeSim(mj, opts);
  const L = make(kit);
  const [painterKey, painter, frameOf] = L.arm ? ['arm', paintArm, armFrame] : [L.grid ? 'grid' : L.follow ? 'follow' : L.trails ? 'trails' : L.wheel ? 'wheel' : L.camera ? 'camera' : L.table ? 'table' : L.bars ? 'bars' : 'marks', L.grid ? paintGrid : L.follow ? paintFollow : L.trails ? paintTrails : L.wheel ? paintWheel : L.camera ? paintCamera : L.table ? paintTable : L.bars ? paintBars : paintMarks, a => fit(a, L.yard)];
  const armFile = L.arm ? import('./arm-view.js') : null;
  let rig = null;
  if (L.yard) scene.setYard(L.yard);
  if (!physics) kit.show(AT_REST);

  const fps = new URLSearchParams(location.search).has('fps') && root.querySelector('.st-box').appendChild(Object.assign(document.createElement('p'), { className: 'op-fps' }));
  let last = 0, acc = 0, frames = 0, since = 0;
  const frame = now => {
    if (!visible) { looping = false; return; }
    if (fps && ++frames && (since += now - last) >= 1000) { fps.textContent = `${Math.round(frames * 1000 / since)} frames a second`; frames = since = 0; }
    const el = Math.min(.1, (now - last) / 1000);
    last = now; acc += el * kit.speed;
    while (acc >= DT) { L.tick(); acc -= DT; }
    const pose = rig && L.arm();
    rig?.set(pose);
    scene.draw(kit.sim, { now, el, glow: kit.glow, force: kit.F });
    sound?.({ F: kit.F, th: kit.sim.s.th });
    if (L.yard || L.arm) view.marks(scene.onBoard() ? g => painter(g, frameOf(scene.area()), L.yard, pose || L[painterKey]()) : null);
    const [l, r] = L.chips();
    if (l + r !== lastChips) { lastChips = l + r; setChips(l, r); }
    requestAnimationFrame(frame);
  };

  const resume = () => {
    if (!ready || !visible || looping) return;
    looping = true; last = performance.now(); requestAnimationFrame(frame);
  };
  const hush = () => audio?.hush(!visible || document.hidden);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; hush(); resume(); }).observe(root);
  document.addEventListener('visibilitychange', hush);

  const press = d => {
    if (d && !root.querySelector('[data-hold]')) return;
    if (d === kit.held) return;
    kit.held = d; kit.onHold?.(d);
  };
  root.addEventListener('pointerdown', e => { const b = e.target.closest('[data-hold]'); if (b) { e.preventDefault(); press(+b.dataset.hold); } });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => press(0));
  root.addEventListener('contextmenu', e => { if (e.target.closest('[data-hold]')) e.preventDefault(); });
  addEventListener('keydown', e => {
    const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!d || e.repeat || !root.querySelector('[data-hold]')) return;
    e.preventDefault(); press(d);
  });
  addEventListener('keyup', e => { if ((e.key === 'ArrowLeft' && kit.held < 0) || (e.key === 'ArrowRight' && kit.held > 0)) press(0); });

  // The opening card shows at once; a scene that needs the simulator waits for it.
  const build = api => {
    setChips = api.chips; audio = api.audio; sound = makeFrame(audio);
    root.addEventListener('input', e => { if (e.target.type === 'range') audio.play('dial'); });
    root.addEventListener('click', e => { if (e.target.closest('[data-act]:not(:disabled)')) audio.play('tick'); });
    const b = L.build(api);
    for (const o of [b.OPEN, ...b.STEPS]) { const f = o.sync; o.sync = () => (ready ? f.call(o) : (pending = () => f.call(o))); }
    return b;
  };
  const loaded = paint => {
    const files = [...scene.files, ...(physics ? [mujoco] : []), ...(armFile ? [armFile] : [])], tick = counter(files.length, paint);
    for (const f of files) f.then(tick, () => {});
    return Promise.all(files).then(values => {
      if (armFile) { rig = values.pop().makeArm(); scene.setArm(rig); }
      if (physics) mj = values.pop();
      scene.build(values);
      L.ready();
      ready = true; pending?.();
      resume();
    }).catch(() => {
      say.innerHTML = `${FAILED} <a href="">Reload the page</a> to try again.`;
      return new Promise(() => {}); // the loader stays up: mountStage fades it only when loaded settles
    });
  };

  const inTrack = flatLessons().filter(l => l.trackId === self.trackId);
  const ld = root.querySelector('.st-ld');
  if (!physics && ld) ld.dataset.says = JSON.stringify(SAYS.slice(0, -1));
  mountStage(root, build, {
    makeView: (cv, gl) => { kit.cv = cv; return (view = makeView(cv, gl, scene, L.alt)); },
    loaded,
    sound: BANK,
    link: html => linkLessons(html, inTrack, id, '../'),
  });
}
