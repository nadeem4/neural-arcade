// Lesson 18 on the outpost stage, in the lab: one force learned live, then four weights learned live. It never steps MuJoCo.
import { mount, makeLab, clamp, FELL } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { START, LEAN, DEMO_LEAN, SHARP, round1, trainSpread, demoTick, WORDS } from './sim.js';

mount(document.querySelector('.st-root'), kit => {
  let lab, sc = 0, rounds = [], sigma = 3, runs = [], k = 0, u = 0;

  const pol = () => rounds.at(-1) ?? START;
  const home = th => { kit.reset(lab, th); k = 0; };
  const round = () => { rounds.push(round1(pol(), rounds.length)); };
  const train = () => { runs = [...runs.filter(r => r.sigma !== sigma), trainSpread(sigma)]; home(DEMO_LEAN); };

  const plotRounds = () => {
    const shown = rounds.length > 1 ? [rounds[0], rounds.at(-1)] : rounds;
    return kit.plot({ lines: shown.map((r, i) => ({ pts: r.pts, gold: i === shown.length - 1, label: WORDS.plotRound(i ? rounds.length : 1) })), x: [-4, 8], y: [-4, 0], xl: WORDS.plotForce, yl: WORDS.plotScore });
  };
  const plotRuns = () => {
    const shown = runs.slice(-2), ends = shown.map(r => r.curve.at(-1)[1]);
    return kit.plot({ lines: shown.map((r, i) => ({ pts: r.curve, gold: i === shown.length - 1, label: WORDS.plotRun(r.sigma), below: shown.length > 1 && (i ? ends[1] < ends[0] : ends[0] <= ends[1]) })), x: [0, 50], y: [0, 6], xl: WORDS.plotTries, yl: WORDS.plotSeconds });
  };

  return {
    alt: WORDS.alt,
    ready() { lab = makeLab(); kit.show(lab); home(0); },
    tick() {
      kit.glow = sc === 2 && runs.length > 0;
      if (sc === 1) {
        const c = k % 90;
        if (c === 0) kit.reset(lab, LEAN);
        if (c < 30) { u = clamp(pol().mu); lab.tick(u); kit.F = u; } else kit.F = 0;
        k++;
      } else if (sc === 2 && runs.length) {
        if (k === 0) kit.reset(lab, DEMO_LEAN);
        u = demoTick(lab, runs.at(-1).w, k++, u);
        kit.F = u;
        const fell = Math.abs(lab.s.th) > FELL;
        if (fell) kit.float(WORDS.fell);
        if (fell || k > 450) k = 0;
      }
    },
    chips: () => sc === 1 ? [WORDS.chipForce(pol().mu), WORDS.chipSpread(pol().sd)] : sc === 2 ? [WORDS.chipRuns(runs.length), WORDS.chipStart(sigma)] : ['', ''],
    build({ btn }) {
      const label = () => WORDS.allLabel(sigma);
      return {
        place: 6,
        OPEN: { ...WORDS.open, sync() { sc = 0; home(0); } },
        STEPS: [
          { title: WORDS.oneTitle, task: WORDS.oneTask,
            controls: () => btn(WORDS.oneButton, 'go'),
            act: round,
            done: () => pol().sd < SHARP,
            tale: () => WORDS.oneTale(rounds),
            extra: plotRounds,
            means: WORDS.oneMeans,
            sync() { sc = 1; rounds = []; home(LEAN); } },
          { title: WORDS.allTitle, task: WORDS.allTask,
            live: () => kit.dial('sg', label(), .5, 40, .5, sigma),
            input(el) { sigma = +el.value; el.previousElementSibling.textContent = label(); },
            controls: () => btn(WORDS.allButton, 'go'),
            act: train,
            done: () => runs.some(r => r.ok),
            tale: () => WORDS.allTale(runs),
            extra: plotRuns,
            means: WORDS.allMeans,
            sync() { sc = 2; runs = []; home(0); } },
          { title: WORDS.endTitle, done: () => true,
            extra: () => `<div class="op-scroll">${sheetTable(WORDS.endHead, WORDS.endRows(rounds, runs))}</div>`,
            means: WORDS.endMeans,
            sync() { sc = 3; home(0); } },
        ],
        reset() { sigma = 3; runs = []; rounds = []; },
        auto: {
          1: round,
          2: () => { sigma = runs.some(r => r.sigma === .5) ? 3 : .5; train(); },
        },
      };
    },
  };
}, { physics: false });
