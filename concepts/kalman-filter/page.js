// Lesson 7 on the outpost stage: predict, measure and blend by hand for three rounds, then run the filter along the strip with a quiet and a noisy range sensor.
import { mount } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { START, MIN, MAX, DEFAULT, ROUND_TICKS, ROUNDS, AUTO_QUIET, AUTO_NOISY, WORDS, drive, quiet, noisy } from './sim.js';

mount(document.querySelector('.st-root'), kit => {
  let sim, sc = 0, d, left = 0, running = false, phase = 0, rows = [], tries = [], cm = DEFAULT, view;
  const begin = noise => { kit.reset(sim, 0, START); d = drive(sim, noise); phase = 0; };
  const done = () => rows.filter(r => r.b != null);
  const table = (head, body, win) => `<div class="op-scroll">${sheetTable(head, body, win)}</div>`;
  const rounds = async a => {
    if (a === 'p') {
      left = ROUND_TICKS;
      while (left) await view.wait(50);
      phase = 1; rows.push({ p: d.est });
    } else if (a === 'm') {
      d.measure(); phase = 2; Object.assign(rows.at(-1), { z: d.z }); kit.float(WORDS.floatSensor(d.z));
    } else {
      d.blend(); phase = 0; Object.assign(rows.at(-1), { K: d.K, b: d.est, t: sim.s.x, u: Math.sqrt(d.P) });
    }
  };
  const run = async () => {
    begin(cm); running = true;
    while (running) await view.wait(50);
    await view.wait(600);
  };

  return {
    alt: WORDS.alt,
    ready() { sim = kit.makeSim(); kit.show(sim); begin(DEFAULT); },
    tick() {
      kit.glow = left > 0 || running; kit.speed = sc === 2 ? 2 : 1;
      kit.flag(d.est);
      if (left > 0) { d.tick(); left--; kit.F = d.u; return; }
      if (!running) { kit.F = 0; return; }
      const r = d.step();
      kit.F = d.u;
      if (r) { tries.push(r); running = false; }
    },
    chips: () => [WORDS.chips.at(sim.s.x), WORDS.chips.says(d.est, d.P)],
    build({ view: v, btn }) {
      view = v;
      const byNoise = () => [...tries].sort((a, b) => a.cm - b.cm);
      return {
        place: 2,
        OPEN: { ...WORDS.open, sync() { sc = 0; left = 0; running = false; begin(DEFAULT); } },
        STEPS: [
          { title: WORDS.roundsTitle, task: WORDS.roundsTask,
            controls: () => btn('Predict', 'p', { off: phase !== 0 }) + btn('Measure', 'm', { off: phase !== 1 }) + btn('Blend', 'b', { off: phase !== 2 }),
            act: rounds,
            done: () => done().length >= ROUNDS,
            tale: () => WORDS.roundsTale(done().at(-1)),
            extra: () => table(WORDS.roundsHead, done().map(WORDS.roundsRow), done().length - 1),
            means: WORDS.roundsMeans,
            next: WORDS.roundsNext,
            sync() { sc = 1; begin(DEFAULT); } },
          { title: WORDS.noiseTitle, task: WORDS.noiseTask,
            live: () => kit.dial('cm', WORDS.dial(cm), MIN, MAX, 1, cm),
            input(el) { cm = +el.value; el.previousElementSibling.textContent = WORDS.dial(cm); },
            controls: () => btn(WORDS.noiseBtn, 'go'),
            act: run,
            done: () => tries.some(quiet) && tries.some(noisy),
            tale: () => WORDS.noiseTale(tries.find(quiet), tries.find(noisy)),
            extra: () => table(WORDS.tableHead, tries.map(WORDS.tableRow), -1),
            means: WORDS.noiseMeans,
            next: WORDS.noiseNext,
            sync() { sc = 2; left = 0; running = false; } },
          { title: WORDS.endTitle, task: WORDS.endTask, done: () => true,
            tale: () => WORDS.endTale(tries),
            extra: () => table(WORDS.tableHead, byNoise().map(WORDS.tableRow), byNoise().findIndex(t => t.f === Math.min(...tries.map(r => r.f)))),
            means: WORDS.endMeans,
            sync() { sc = 3; } },
        ],
        reset() { rows = []; tries = []; cm = DEFAULT; },
        auto: { 1: () => rounds('pmb'[phase]), 2: () => { cm = tries.some(quiet) ? AUTO_NOISY : AUTO_QUIET; return run(); } },
      };
    },
  };
});
