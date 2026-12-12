// Lesson 24 on the temple stage: four scenes in the wet hall drawn as a stone map, where ghosts walk ahead on the explorer's rulebook before a real step. The look and the lines the scenes print live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { f1 } from '../../games/maze/lesson-room.js';
import { ROOM, ALT } from '../mdp/sim.js';
import { numberOf } from '../model-based/sim.js';
import * as S from './sim.js';
import runs from './runs.js';

const tiles = f => Array.from({ length: ROOM.nStates }, (_, s) => f(s));

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn }) => {
  const L = S.trainedLearner(), labels = tiles(s => (numberOf(L, s) == null ? null : f1(numberOf(L, s)))), tint = tiles(s => Math.min(1, (numberOf(L, s) ?? 0) / 10));
  let sent, short, depth, leaf, read, tested;
  const reset = () => { sent = short = read = tested = false; depth = S.SHORT; leaf = 0; };
  reset();
  const map = (rows, nums) => view.set({
    at: S.AT, nums: false, dots: rows ? S.dotsOf(rows) : [],
    ...(nums ? { labels, tint } : {}),
  });
  const dial = () => {
    const rows = S.lookAt(L, depth, leaf);
    return { label: `Steps each ghost looks ahead: ${depth}`, tale: S.readTale(depth, leaf, rows), table: S.rowsTable(rows) };
  };
  const slider = () => {
    const d = dial();
    return `<label class="st-line" for="sr-depth" data-sr="label">${d.label}</label><input id="sr-depth" type="range" min="1" max="${S.MOST}" step="1" value="${depth}"><p data-sr="tale">${d.tale}</p><div data-sr="table">${d.table}</div>${S.keyHtml()}`;
  };

  const STEPS = [{
    title: 'Send ghosts ahead',
    flat: true,
    task: `The explorer stands on tile ${S.AT + 1}, above a pit. Send ${4 * S.GHOSTS} ghosts, ${S.GHOSTS} for each first move, and let each walk up to ${S.LONG} steps on the map.`,
    controls: () => btn(`Send ${4 * S.GHOSTS} ghosts`, 'send', { off: sent }),
    act: async () => { sent = true; STEPS[0].sync(); await view.wait(300); },
    live: () => '<p class="st-line">No ghost has left yet. The explorer has not moved.</p>',
    done: () => sent,
    tale: () => S.oneTale(S.lookAt(L, S.LONG, 0)),
    extra: () => `${S.rowsTable(S.lookAt(L, S.LONG, 0))}${S.keyHtml()}`,
    means: 'The ghosts are grouped by their first move, because the first move is the only thing the explorer must choose now. No real step was spent. A dot is where the ghosts of one first move stopped, and a bigger dot is more ghosts.',
    next: `Press <b>Next</b>, then <b>Look only ${S.SHORT} steps</b>. Can a ghost see the pit without walking all ${S.LONG} steps?`,
    sync() { map(sent ? S.lookAt(L, S.LONG, 0) : null); chips(sent ? `${4 * S.GHOSTS} ghosts` : '', ''); },
  }, {
    title: `Let each ghost look only ${S.SHORT} steps`,
    flat: true,
    task: `Press Look only ${S.SHORT} steps. Walking ${S.LONG} steps for every ghost is slow, so each ghost now walks only ${S.SHORT} steps.`,
    controls: () => btn(`Look only ${S.SHORT} steps`, 'short', { off: short }),
    act: async () => { short = true; STEPS[1].sync(); await view.wait(300); },
    live: () => `<p class="st-line">The ghosts wait on tile ${S.AT + 1}.</p>`,
    done: () => short,
    tale: () => S.shortTale(S.lookAt(L, S.SHORT, 0)),
    extra: () => `${S.rowsTable(S.lookAt(L, S.SHORT, 0))}${S.keyHtml()}`,
    means: 'A short look sees the pit next door and nothing else.',
    next: 'Press <b>Next</b>, then <b>Read the number at the last tile</b>. Can a short look choose well if the ghosts also read a number?',
    sync() { map(short ? S.lookAt(L, S.SHORT, 0) : null); chips(short ? `${S.SHORT} steps` : '', ''); },
  }, {
    title: 'Read the number at the last tile',
    flat: true,
    task: 'The explorer already keeps a number on every tile: the gold it expects from there. Press Read the number at the last tile, so that a ghost that stops early adds the number of its last tile. Then drag the Steps each ghost looks ahead slider to change how far the ghosts look.',
    controls: () => btn('Read the number at the last tile', 'read', { on: !!leaf }),
    act: async () => { leaf = 1 - leaf; read = true; STEPS[2].sync(); await view.wait(300); },
    input: el => {
      depth = +el.value;
      const r = el.closest('.st-res'), d = dial();
      r.querySelector('[data-sr="label"]').textContent = d.label;
      r.querySelector('[data-sr="tale"]').textContent = d.tale;
      r.querySelector('[data-sr="table"]').innerHTML = d.table;
      STEPS[2].sync();
    },
    live: slider,
    done: () => read,
    tale: () => '',
    extra: slider,
    means: `The number of the last tile stands in for the rest of the walk. So a look of ${S.SHORT} steps can use what ${S.WALKS} walks already learned. A gold number on the map is the gold the explorer expects from that tile.`,
    next: `Press <b>Next</b>, then <b>Test ${runs.explorers} explorers</b>. Does choosing by looking ahead win more gold than following the stored arrows?`,
    sync() { map(S.lookAt(L, depth, leaf), true); chips(`${depth} ${depth === 1 ? 'step' : 'steps'}`, leaf ? 'Number read' : ''); },
  }, {
    title: 'Does it win more gold?',
    flat: true,
    task: `One tile proves little. Test ${runs.explorers} explorers: each walks ${runs.learn} times to learn, then plays ${runs.plays} walks for each way of choosing a move. Press Test ${runs.explorers} explorers to see the recorded result.`,
    controls: () => btn(`Test ${runs.explorers} explorers`, 'test', { off: tested }),
    act: async () => { tested = true; STEPS[3].sync(); await view.wait(300); },
    live: () => '<p class="st-line">The test has not run yet.</p>',
    done: () => tested,
    tale: () => S.testTale(runs),
    extra: () => `${S.barsHtml(runs)}${sheetTable(['Way of choosing', 'Gold a walk'], S.testRows(runs), S.WAYS.length - 1)}`,
    means: () => `Thinking longer helps when the ghosts have no number to read. With the number, a short look is already enough: the look checks the next steps, and the number stands in for the rest of the walk. ${S.settledTale(runs)} The look helps most while the numbers are still rough.`,
    sync() { map(null); chips('', tested ? `${runs.explorers} explorers` : ''); },
  }];

  return {
    place: 7,
    map: ROOM,
    STEPS,
    reset,
    OPEN: {
      story: 'The map room',
      title: 'Ghosts on the map',
      body: `The explorer is still in the map room, with the rulebook of lesson 23. It has walked the hall ${S.WALKS} times. Its rulebook and its numbers are rough. Before a real step it can send ghosts ahead on the stone map.`,
      rules: [['coin', `Each first move gets ${S.GHOSTS} ghosts.`], ['arrow', 'After its first move a ghost follows the arrows the explorer already has. It stops where the rulebook has no line.'], ['percent', 'The explorer takes the first move whose ghosts earned the most gold.']],
      sync: () => { map(null); chips('', ''); },
    },
  };
}, 'hall', ALT);
