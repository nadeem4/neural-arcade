// Lesson 16 on the outpost stage, in the lab: the lab's friction matched to the yard's hidden one, then one wheel dropped onto a spring floor of any stiffness.
import { mount, makeLab } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { START, YARD_DRAG, FRICTION, STIFF, STIFF_AUTO, cruise, near, nextDrag, drop, soft, stiff, kN, closingRows, WORDS } from './sim.js';

mount(document.querySelector('.st-root'), kit => {
  let yard, cur, run = null, play = null, sc = 0, fr = FRICTION[3], e = STIFF[3], z = 0, out = { labs: [], drops: [] }, view;

  const drive = async (sim, done) => {
    kit.show(sim); kit.reset(sim, 0, START); cur = sim; run = { tr: cruise(sim), done };
    while (run) await view.wait(50);
    await view.wait(500);
  };
  const runLab = () => drive(makeLab({ drag: fr }), r => out.labs.push(r));
  const runYard = () => drive(yard, r => { out.yard = r; });
  const dropIt = async () => {
    const r = drop(10 ** e);
    play = { r, k: 0 };
    while (play) await view.wait(50);
    out.drops.push(r);
    await view.wait(500);
  };
  const matched = () => out.labs.findLast(r => near(r, out.yard));
  const lastDrop = pred => out.drops.findLast(pred);

  return {
    alt: WORDS.alt,
    yard: [2, 1.4],
    ready() { yard = kit.makeSim({ drag: YARD_DRAG }); cur = yard; kit.show(yard); },
    tick() {
      kit.glow = !!run; kit.speed = sc === 1 ? 2 : 1;
      if (run) {
        const r = run.tr.step();
        kit.F = run.tr.u;
        if (r) { kit.F = r.u; run.done(r); run = null; }
      }
      if (play) {
        const { r } = play;
        z = r.tr[Math.min(play.k, r.tr.length - 1)];
        if (++play.k >= r.tr.length) { if (r.blow) kit.float(WORDS.floatBlown); play = null; }
      }
    },
    chips: () => sc === 2 ? [WORDS.chipSink(z), WORDS.chipStiff(10 ** e)] : sc === 1 ? [WORDS.chipTorque(kit.F), WORDS.chipFriction(cur)] : ['', ''],
    wheel: () => ({ z, note: !play && z && out.drops.at(-1)?.blow ? WORDS.noteBlown : WORDS.note(z) }),
    build({ view: v, btn }) {
      view = v;
      const table = () => `<div class="op-scroll">${sheetTable(WORDS.endHead, closingRows(matched(), lastDrop(r => r.good)), 1)}</div>`;
      return {
        place: 5,
        OPEN: { ...WORDS.open, sync() { sc = 0; run = play = null; kit.show(yard); } },
        STEPS: [
          { title: WORDS.frictionTitle, task: WORDS.frictionTask,
            live: () => kit.dial('fr', WORDS.frictionLabel(fr), ...FRICTION.slice(0, 3), fr),
            input(el) { fr = +el.value; el.previousElementSibling.textContent = WORDS.frictionLabel(fr); },
            controls: () => btn(WORDS.runYard, 'yard', { off: !!out.yard }) + btn(WORDS.runLab, 'lab', { off: !out.yard }),
            act: a => a === 'yard' ? runYard() : runLab(),
            done: () => !!out.yard && !!matched(),
            tale: () => WORDS.frictionTale(out.yard, matched()),
            extra: () => kit.plot({ lines: [{ pts: matched().pts, label: 'Lab', below: true }, { pts: out.yard.pts, gold: true, label: 'Yard' }], x: [0, 6], y: [-1, 2], xl: WORDS.plotX, yl: WORDS.plotTorque }),
            means: WORDS.frictionMeans,
            next: WORDS.frictionNext,
            sync() { sc = 1; run = play = null; cur = yard; kit.show(yard); kit.reset(yard, 0, START); } },
          { flat: true, title: WORDS.dropTitle, task: WORDS.dropTask,
            live: () => kit.dial('e', WORDS.stiffLabel(10 ** e), ...STIFF.slice(0, 3), e),
            input(el) { e = +el.value; el.previousElementSibling.textContent = WORDS.stiffLabel(10 ** e); },
            controls: () => btn(WORDS.dropBtn, 'drop'), act: dropIt,
            done: () => out.drops.some(r => r.good),
            tale: () => WORDS.dropTale(lastDrop(r => r.good), lastDrop(soft), lastDrop(stiff)),
            extra: () => kit.plot({ lines: out.drops.slice(-3).map((r, i, a) => ({ gold: i === a.length - 1, label: i === a.length - 1 ? `${kN(r.k)} kN/m` : '', pts: r.tr.map((h, j) => [j / 100, h * 1000]) })), x: [0, 2], y: [-45, 100], xl: WORDS.plotX, yl: WORDS.plotHeight }),
            means: WORDS.dropMeans,
            next: WORDS.dropNext,
            sync() { sc = 2; run = play = null; z = .1; kit.show(yard); kit.top(); } },
          { title: WORDS.endTitle, done: () => true,
            tale: WORDS.endTale, extra: table, means: WORDS.endMeans,
            sync() { sc = 3; run = play = null; kit.show(yard); } },
        ],
        reset() { out = { labs: [], drops: [] }; fr = FRICTION[3]; e = STIFF[3]; },
        auto: {
          1: () => {
            if (!out.yard) return runYard();
            const last = out.labs.at(-1);
            if (last) fr = nextDrag(last.drag, out.yard, last);
            return runLab();
          },
          2: () => { e = STIFF_AUTO[out.drops.length] ?? STIFF_AUTO.at(-1); return dropIt(); },
        },
      };
    },
  };
});
