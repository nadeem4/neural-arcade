// Lesson 17 on the outpost stage, in the lab: the lab wrapped in five cards, a random learner and then the balance controller put through the same five calls. It never steps MuJoCo; the page replays the lab's recorded ticks.
import { mount, makeLab } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { CARDS, ALL, STRENGTHS, SHORT, TRIES, rollout, control, randomPolicy, full, scores, byStrength, WORDS } from './sim.js';

const table = (head, body) => `<div class="op-scroll">${sheetTable(head, body)}</div>`;
const lowest = (rs, r) => scores(r).at(-1) < Math.max(...rs.map(x => scores(x).at(-1)));
const label = c => c[0].toUpperCase() + c.slice(1);

mount(document.querySelector('.st-root'), kit => {
  let lab, sc = 0, frames = [], at = 0, stride = 3, on = {}, strength = STRENGTHS[0], out = { runs: [], rand: [], ctl: [] }, view;

  const home = () => { kit.show(lab); kit.reset(lab); frames = []; at = 0; };
  const play = async r => {
    frames = r.rec; at = 0; stride = Math.max(3, Math.ceil(frames.length / 900));
    while (at < frames.length) await view.wait(50);
    await view.wait(500);
  };
  const run = async (cards, policy, tries, key) => {
    const r = rollout(cards, policy, tries);
    out[key].push(r);
    await play(r);
    return r;
  };
  const runRandom = async () => { const r = await run(ALL, randomPolicy(strength), TRIES, 'rand'); r.strength = strength; };

  return {
    alt: WORDS.alt,
    ready() { lab = makeLab(); kit.show(lab); },
    tick() {
      kit.speed = 3; kit.glow = at < frames.length;
      for (let i = 0; i < stride && at < frames.length; i++) Object.assign(lab.s, frames[at++]);
    },
    chips: () => [sc === 1 ? WORDS.chipCards(CARDS.filter(c => on[c]).length) : '', WORDS.chipLean(lab.s.th)],
    build({ view: v, btn }) {
      view = v;
      return {
        place: 5,
        OPEN: { ...WORDS.open, sync() { sc = 0; home(); } },
        STEPS: [
          { title: WORDS.cardsTitle, task: WORDS.cardsTask,
            live: () => WORDS.cardsLive(out.runs),
            controls: () => CARDS.map(c => btn(label(c), c, { on: !!on[c] })).join('') + btn(WORDS.run3, 'run'),
            act: a => a === 'run' ? run(on, control, SHORT, 'runs') : (on[a] = !on[a]),
            done: () => out.runs.length > 0 && full(out.runs.at(-1)),
            tale: () => WORDS.cardsTale(out.runs),
            extra: () => table(WORDS.cardsHead, WORDS.cardsRows),
            means: WORDS.cardsMeans,
            next: WORDS.cardsNext,
            sync() { sc = 1; on = {}; out.runs = []; home(); } },
          { title: WORDS.randTitle, task: WORDS.randTask,
            live: () => kit.dial('st', WORDS.randLabel(strength), 1, 8, 1, strength),
            input(el) { strength = +el.value; el.previousElementSibling.textContent = WORDS.randLabel(strength); },
            controls: () => btn(WORDS.run20, 'go'), act: runRandom,
            done: () => new Set(out.rand.map(r => r.strength)).size >= 2,
            tale: () => WORDS.randTale(out.rand),
            extra: () => kit.plot({ lines: byStrength(out.rand).map((r, i, a) => ({ gold: i === a.length - 1, pts: scores(r).map((s, j) => [j + 1, s]), label: WORDS.randLine(r.strength), below: lowest(a, r) })), x: [1, TRIES], y: [0, 250], xl: WORDS.plotX, yl: WORDS.plotY }),
            means: WORDS.randMeans,
            next: WORDS.randNext,
            sync() { sc = 2; out.rand = []; home(); } },
          { title: WORDS.ctlTitle, task: WORDS.ctlTask,
            controls: () => btn(WORDS.run20, 'go'), act: () => run(ALL, control, TRIES, 'ctl'),
            done: () => out.ctl.length > 0,
            tale: () => WORDS.ctlTale(out.ctl.at(-1), out.rand),
            extra: () => kit.plot({ lines: [out.rand.at(-1), out.ctl.at(-1)].map((r, i, a) => ({ gold: i, pts: scores(r).map((s, j) => [j + 1, s]), label: i ? WORDS.ctlLine : WORDS.randLine(r.strength), below: lowest(a, r) })), x: [1, TRIES], y: [0, 250], xl: WORDS.plotX, yl: WORDS.plotY }),
            means: WORDS.ctlMeans,
            next: WORDS.ctlNext,
            sync() { sc = 3; out.ctl = []; home(); } },
          { title: WORDS.endTitle, done: () => true,
            tale: WORDS.endTale, extra: () => table(WORDS.endHead, WORDS.endRows), means: WORDS.endMeans,
            sync() { sc = 4; home(); } },
        ],
        reset() { out = { runs: [], rand: [], ctl: [] }; on = {}; strength = STRENGTHS[0]; },
        auto: {
          1: () => {
            const c = CARDS.find(x => !on[x]);
            if (c && out.runs.length) on[c] = true;
            return run(on, control, SHORT, 'runs');
          },
          2: () => { strength = STRENGTHS[out.rand.length % STRENGTHS.length]; return runRandom(); },
          3: () => run(ALL, control, TRIES, 'ctl'),
        },
      };
    },
  };
}, { physics: false });
