import { mount, makeLab, FELL } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import runs from './runs.js';
import { SIZES, SECONDS, SPEED_POLICY, measure, lines, rows, rateWords, WORDS } from './sim.js';
import { act } from '../continuous-actions/sim.js';

const table = list => `<div class="op-scroll">${sheetTable(WORDS.head, rows(list))}</div>`;

mount(document.querySelector('.st-root'), kit => {
  let lab, sc = 0, robots = 100, speed = null, done = 0, tried = [], from = 0, job = null, k = 0, u = 0, view;

  const home = () => { kit.reset(lab, .05); k = 0; };
  const fresh = () => new Set(tried.slice(from));
  const next = () => SIZES.find(n => !fresh().has(n));
  const train = async n => {
    job = n; await view.wait(1200);
    job = null; tried.push(n);
  };
  const run = async () => {
    speed = null; job = 'measure'; done = 0;
    const m = await measure(robots, () => performance.now(), async n => { done = n; await view.wait(0); });
    job = null; speed = m; kit.float(rateWords(m));
  };
  const shown = () => tried.slice(from).filter((n, i, a) => a.indexOf(n) === i).sort((a, b) => a - b).map(n => runs[n]);
  const chart = () => kit.plot({ lines: lines(shown()), x: [0, Math.max(.5, ...shown().map(r => r.wall))], y: [0, SECONDS], xl: WORDS.plotX, yl: WORDS.plotY });
  const open = n => { sc = n; speed = null; from = tried.length; home(); };

  return {
    alt: WORDS.alt,
    ready() { lab = makeLab(); kit.show(lab); home(); },
    tick() {
      kit.glow = job !== null;
      if (job === null) { kit.F = 0; return; }
      if (k === 0) kit.reset(lab, .05);
      if (k % 2 === 0) u = act(SPEED_POLICY, lab.s);
      lab.tick(u); kit.F = u;
      if (Math.abs(lab.s.th) > FELL || ++k > 500) k = 0;
    },
    chips: () => job === 'measure' ? [WORDS.chipRunning(done, robots), ''] : typeof job === 'number' ? [WORDS.chipTraining(job), ''] : ['', sc === 2 ? WORDS.chipRun(fresh().size, SIZES.length) : ''],
    build({ view: v, btn }) {
      view = v;
      const label = () => WORDS.speedLabel(robots);
      return {
        place: 6,
        OPEN: { ...WORDS.open, sync() { sc = 0; speed = null; home(); } },
        STEPS: [
          { title: WORDS.speedTitle, task: WORDS.speedTask,
            live: () => kit.dial('rb', label(), 10, 1000, 10, robots),
            input(el) { robots = +el.value; el.previousElementSibling.textContent = label(); },
            controls: () => btn(WORDS.speedButton, 'go'),
            act: run,
            done: () => speed?.n >= 1000,
            tale: () => WORDS.speedTale(speed),
            means: WORDS.speedMeans,
            next: WORDS.speedNext,
            sync() { open(1); } },
          { title: WORDS.moreTitle, task: WORDS.moreTask,
            controls: () => SIZES.map(n => btn(WORDS.moreButton(n), String(n))).join(''),
            act: a => train(+a),
            done: () => fresh().size === SIZES.length,
            tale: () => WORDS.moreTale(runs),
            extra: () => chart() + table(shown()),
            means: WORDS.moreMeans,
            next: WORDS.moreNext,
            sync() { open(2); } },
          { title: WORDS.costTitle, done: () => true,
            extra: () => table(SIZES.map(n => runs[n])),
            means: () => WORDS.costMeans(runs[1000]),
            sync() { open(3); } },
        ],
        reset() { tried = []; robots = 100; speed = null; },
        auto: {
          1: () => { robots = 1000; return run(); },
          2: () => train(next()),
        },
      };
    },
  };
}, { physics: false });
