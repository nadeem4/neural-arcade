// Lesson 9 on the temple stage: four scenes in the wet hall. The rules, the seeded tries and every printed row live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { f2, tile as tileName } from '../../games/maze/lesson-room.js';
import { ROOM, ALT, PATHS, PATH_IDS, ROUTES, ROUTE_IDS, LANDS, TRY, TRIES, SHOWN, STRAIGHT, HALL_RUNS, X, RULES, batch, cap, dry, arrowsFor, arrowAtX, oddsLabels, routeSteps, routeRows, tryRows, pathRows, manyRows, count } from './sim.js';

const RUNS = HALL_RUNS.toLocaleString('en');
const label = id => PATHS[id].name;
const ruleCards = n => `<div class="st-rules">${RULES.slice(0, n).map(([h, t]) => `<p><b>${h}</b> ${t}</p>`).join('')}</div>`;
const times = n => `${n} ${n === 1 ? 'move' : 'moves'}`;

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn, paint }) => {
  let dryRun, shown, tried, came, many;
  const reset = () => { dryRun = {}; shown = 0; tried = false; came = {}; many = {}; };
  const hall = patch => view.set({ at: ROOM.start, nums: false, ...patch });
  const atX = lit => hall({ at: X, arrows: arrowAtX(), labels: lit ? oddsLabels() : [], lit: lit ? LANDS.map(o => o.s2) : [] });
  const pathTable = () => sheetTable(['Path', 'Moves', 'Return'], pathRows(dryRun));
  const manyTable = () => sheetTable(['Path', `Falls in ${RUNS}`, 'Average return'], manyRows(many));
  const tryTable = list => sheetTable(['Right lands on', 'Count', 'Odds by the rule'], tryRows(list));
  const allCame = () => ROUTE_IDS.every(id => came[id]);
  reset();

  const STEPS = [{
    title: 'Three rules you already know',
    task: 'The floor is dry for now. Run the short path and the safe path once each.',
    controls: () => PATH_IDS.map(id => btn(`Run the ${label(id)}`, id, { off: dryRun[id] })).join(''),
    act: async id => { const r = dry(id); hall({ arrows: arrowsFor(r.steps) }); await view.walk(r.steps); dryRun[id] = r; },
    live: () => (Object.keys(dryRun).length ? pathTable() : ''),
    done: () => PATH_IDS.every(id => dryRun[id]),
    tale: () => `The short path takes ${times(dryRun.short.steps.length)} and returns ${f2(dryRun.short.ret)}. The safe path takes ${times(dryRun.safe.steps.length)} and returns ${f2(dryRun.safe.ret)}. To work those numbers out, the explorer needed three rules: which tiles there are, which moves it can make, and what each step pays.`,
    extra: () => pathTable() + ruleCards(3),
    means: 'States, actions and rewards were enough in every room so far, because a move always went where it was sent.',
    next: `Press <b>Next</b>, then <b>Send Right ${TRIES} times</b>. On a wet floor, does the same move always land on the same tile?`,
    sync() { hall({ arrows: arrowsFor(dry('short').steps) }); chips(dryRun.short ? '3 rules' : '', ''); },
  }, {
    title: 'The fourth rule: the odds',
    task: `Now the floor is wet. The explorer stands on ${tileName(X)}, beside a pit. Send it Right ${TRIES} times from that tile and count where it lands.`,
    controls: () => btn(`Send Right ${TRIES} times`, 'try', { off: tried }),
    act: async () => {
      for (let k = 0; k < SHOWN; k++) {
        hall({ at: X, arrows: arrowAtX() });
        await view.walk([TRY[k]], { beat: 520 });
        chips(`Try ${k + 1}`, TRY[k].a === TRY[k].want ? '' : 'Slid');
        shown = k + 1; paint();
        await view.wait(420);
      }
      for (let k = SHOWN + 5; k <= TRIES; k += 5) { chips(`Try ${k}`, ''); shown = k; paint(); await view.wait(60); }
      tried = true;
    },
    live: () => (shown ? tryTable(TRY.slice(0, shown)) : ''),
    done: () => tried,
    tale: () => `The explorer chose Right every time. It went Right to ${tileName(LANDS[0].s2)} ${count(TRY, LANDS[0])} times, slid Up to ${tileName(LANDS[1].s2)} ${count(TRY, LANDS[1])} times, and slid Down into the pit ${count(TRY, LANDS[2])} times. The same move from the same tile now has three possible landings, and each has its own odds.`,
    extra: () => tryTable(TRY) + ruleCards(4),
    means: 'The odds are the fourth rule. States, actions, rewards and odds together are called a Markov decision process, or MDP.',
    next: 'Press <b>Next</b>, then <b>Arrive along the row</b> and <b>Arrive from above</b>. Do the odds of Right change with the way the explorer arrived?',
    sync() { atX(tried); chips(tried ? '4 rules' : '', tried ? 'MDP' : ''); },
  }, {
    title: 'Only the tile the explorer stands on matters',
    task: `Bring the explorer to ${tileName(X)} two ways: along the row, and from above. Look at the odds of Right each time.`,
    controls: () => ROUTE_IDS.map(id => btn(`Arrive ${ROUTES[id].name}`, id, { off: came[id] })).join(''),
    act: async id => {
      const steps = routeSteps(id);
      hall({ arrows: arrowsFor(steps) });
      await view.walk(steps, { beat: 420 });
      atX(true);
      came[id] = true; chips(`Arrived ${ROUTES[id].name}`, `${STRAIGHT} in 10 go Right`);
      await view.wait(900);
    },
    done: allCame,
    tale: () => `The explorer reached ${tileName(X)} in ${times(routeSteps('row').length)} one way and in ${times(routeSteps('above').length)} the other way. The odds of Right from there were the same both times.`,
    extra: () => sheetTable(['Arrived', 'Goes Right', 'Slides up', 'Slides into the pit'], routeRows()),
    means: 'What happens next depends on the tile the explorer stands on and the move it makes, and not on how it got there. That is what the word Markov says.',
    next: `Press <b>Next</b>, then <b>Run the short path ${RUNS} times</b> and <b>Run the safe path ${RUNS} times</b>. Is the short path still the best path on a wet floor?`,
    sync() { atX(allCame()); chips(allCame() ? cap(tileName(X)) : '', allCame() ? 'Same odds' : ''); },
  }, {
    title: 'Change one rule, and the best path changes',
    task: `One walk on a wet floor is luck. Run each path ${RUNS} times and compare the averages.`,
    controls: () => PATH_IDS.map(id => btn(`Run the ${label(id)} ${RUNS} times`, id, { off: many[id] })).join(''),
    act: async id => { hall({ arrows: arrowsFor(dry(id).steps) }); await view.wait(700); many[id] = batch(id, true); chips(cap(label(id)), `${many[id].falls} falls`); },
    live: () => (Object.keys(many).length ? manyTable() : ''),
    done: () => PATH_IDS.every(id => many[id]),
    tale: () => `On the dry floor the short path won, ${f2(dry('short').ret)} against ${f2(dry('safe').ret)}. On the wet floor it fell into a pit ${many.short.falls} times in ${RUNS} and averaged ${f2(many.short.avg)}. The safe path fell ${many.safe.falls} times and averaged ${f2(many.safe.avg)}.`,
    extra: () => manyTable() + ruleCards(4),
    means: () => `The tiles, the moves and the rewards stayed the same. Only the odds changed, and ${many.safe.avg > many.short.avg ? 'the safe path' : 'the short path'} became the better one. The four rules of the MDP decide which path is best, so an explorer that knows them can plan without walking.`,
    sync() {
      const both = PATH_IDS.every(id => many[id]), best = both && many.safe.avg > many.short.avg ? 'safe' : 'short';
      hall({ arrows: arrowsFor(dry(best).steps) });
      chips(both ? 'MDP' : '', both ? `${cap(label(best))} wins` : '');
    },
  }];

  return {
    place: 3,
    map: ROOM,
    STEPS,
    reset,
    auto: null,
    OPEN: {
      story: 'Down the stairs',
      title: 'The rules of the hall',
      body: 'The explorer takes the stairs down into the great hall, carrying the tile numbers of lesson 8. The big chest is at the far end, and a row of pits runs beside the straight way to it. Before it plans a path, the explorer writes down the rules of the hall.',
      rules: [['coin', 'The hall has one chest that pays 10 gold and four pits that each take 10 gold.'], ['drop', 'On the wet floor, 8 moves in 10 go where they were sent, and 1 in 10 slides to each side.'], ['flame', 'Each step costs 0.1 gold, and later gold counts for 0.9 of its worth per step.']],
      sync: () => { hall({}); chips('', ''); },
    },
  };
}, 'hall', ALT);
