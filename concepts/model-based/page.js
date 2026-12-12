// Lesson 23 on the temple stage: four scenes in the wet hall drawn as a stone map, where the explorer writes a rulebook from its steps and practises on it. The learner and the lines the scenes print live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { f1, tile } from '../../games/maze/lesson-room.js';
import { ROOM, X, ALT } from '../mdp/sim.js';
import * as M from './sim.js';
import runs from './runs.js';

const S = ROOM.start, tiles = f => Array.from({ length: ROOM.nStates }, (_, s) => f(s));
const floor = s => ROOM.cells[s] === '.';

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn }) => {
  let x, t, prac, before, raced;
  const reset = () => { x = M.makeExplorer(); t = 0; prac = 0; before = null; raced = false; };
  reset();
  const tried = M.tries();
  const map = patch => view.set({ at: S, nums: false, ...patch });
  const seen = () => ({ labels: tiles(s => M.visits(x.L, s) || null), dim: tiles(s => (floor(s) && !M.visits(x.L, s) ? 0.55 : 0)) });
  const number = s => M.numberOf(x.L, s);

  const STEPS = [{
    title: 'Write what happened in the rulebook',
    flat: true,
    task: `Press Walk once three times to send the explorer on three walks. After every step it writes one line in its rulebook: this tile, this move, where it landed and the gold it got.`,
    controls: () => btn('Walk once', 'walk', { off: x.walks.length >= 3 }),
    act: async () => { const w = M.goWalk(x); map(seen()); await view.walk(w.steps, { beat: 70 }); STEPS[0].sync(); },
    live: () => `<p class="st-line">${M.oneLive(x.L, x.walks)}</p>`,
    done: () => x.walks.length >= 3,
    tale: () => M.oneTale(x.L, x.walks),
    extra: () => (x.walks.length ? sheetTable(['Tile and move', 'Where it landed and what it got'], M.oneRows(x.L, x.walks)) : ''),
    means: 'These lines are the explorer\u2019s own rulebook, and it holds only what the explorer has seen. Books call such a rulebook a model, and a method that learns one is model-based.',
    next: 'Press <b>Next</b>, then <b>Try Right once</b>. Is one visit enough for the rulebook to know the odds of a move?',
    sync() { map(seen()); chips(x.walks.length ? `Walk ${x.walks.length}` : '', x.walks.length ? `${x.L.keys.length} lines` : ''); },
  }, {
    title: 'One visit is not a rule',
    flat: true,
    task: `Press Try Right once to try Right from ${tile(X)} and read the line. Then press Try ${M.TRIES - 1} more times.`,
    controls: () => btn('Try Right once', 'once', { off: t >= 1 }) + btn(`Try ${M.TRIES - 1} more times`, 'more', { off: t !== 1 }),
    act: async (a) => { t = a === 'once' ? 1 : M.TRIES; STEPS[1].sync(); await view.wait(300); },
    live: () => `<p class="st-line">${M.triesLive(tried.slice(0, t))}</p>`,
    done: () => t >= M.TRIES,
    tale: () => M.triesTale(tried),
    means: 'A line with one visit is a guess, and practice on a wrong line teaches a wrong number. The counts come close to the real floor, 8 in 10 straight and 1 in 10 to each side, only after many tries.',
    next: 'Press <b>Next</b>, then <b>Walk once more</b> until the explorer finds the chest. Can it keep learning without taking a single real step?',
    sync() { const so = tried.slice(0, t); map({ at: X, labels: tiles(s => M.countAt(so, s) || null), tint: tiles(s => (s === X + 1 ? 1 : 0)) }); chips(t ? `${t} ${t === 1 ? 'try' : 'tries'}` : '', ''); },
  }, {
    title: 'Practise on the rulebook',
    flat: true,
    task: `Press Walk once more until the explorer finds the chest. Then press Practise ${M.PRACTICE} steps on the rulebook ${M.PRACTICES} times, so the explorer practises without moving.`,
    controls: () => (M.found(x) ? btn(`Practise ${M.PRACTICE} steps on the rulebook`, 'prac', { off: prac >= M.PRACTICE * M.PRACTICES }) : btn('Walk once more', 'walk')),
    act: async (a) => {
      if (a === 'walk') { const w = M.goWalk(x); STEPS[2].sync(); await view.walk(w.steps, { beat: 70 }); }
      else { before ??= M.numbered(x.L); for (let i = 0; i < M.PRACTICE; i++) M.practise(x.L, x.rnd); prac += M.PRACTICE; await view.wait(300); }
      STEPS[2].sync();
    },
    live: () => `<p class="st-line">${M.practiceLive(x, prac)}</p>`,
    done: () => prac >= M.PRACTICE * M.PRACTICES,
    tale: () => M.practiceTale(before, x.L),
    means: 'A practice step picks a line from the rulebook, imagines the landing and applies the update of lesson 16, Q-learning, as if the step were real. It costs no falls. A gold number is the gold the explorer expects from that tile.',
    next: 'Press <b>Next</b>, then <b>Show the race</b>. Do explorers that practise earn more gold than explorers that do not?',
    sync() { map({ labels: tiles(s => (number(s) == null ? null : f1(number(s)))), tint: tiles(s => Math.min(1, (number(s) ?? 0) / 10)) }); chips(`${x.walks.length} walks`, prac ? `${prac} practice steps` : ''); },
  }, {
    title: 'The race between practice and no practice',
    flat: true,
    task: `${runs.explorers} explorers learn the hall twice, for ${runs.walks} walks each: once with no practice, once with ${runs.plan} practice steps after every real step. Press Show the race to see the recorded result.`,
    controls: () => btn('Show the race', 'race', { off: raced }),
    act: async () => { raced = true; STEPS[3].sync(); await view.wait(300); },
    live: () => '<p class="st-line">Both sets of explorers start with an empty rulebook.</p>',
    done: () => raced,
    tale: () => M.raceTale(runs),
    extra: () => `${M.curveSvg(runs)}${sheetTable(['Walks', 'No practice', `${runs.plan} practice steps`], M.raceRows(runs))}`,
    means: () => `Practice helps most at the start, when real steps are few. After ${runs.walks} walks both sets of explorers earn nearly the same.`,
    sync() { map({}); chips('', raced ? `${runs.explorers} explorers` : ''); },
  }];

  return {
    place: 7,
    map: ROOM,
    STEPS,
    reset,
    OPEN: {
      story: 'The map room',
      title: 'A stone map of the hall',
      body: 'This is the map room, where the wet hall is drawn as a stone map. From lesson 22 the explorer carries one idea: a walk can teach more than once. Nobody gives it the rules of the wet floor. It writes down what happens to it, and those notes become its own rulebook.',
      rules: [['percent', 'The floor is wet: 8 moves in 10 go straight and 2 in 10 slip to a side.'], ['coin', 'The chest is worth 10 gold, a pit costs 10 gold and every step costs 0.1 gold.'], ['percent', 'The explorer makes 2 random moves in 10 while it learns.']],
      sync: () => { map({}); chips('', ''); },
    },
  };
}, 'hall', ALT);
