// Lesson 19 on the temple stage: four scenes in the cavern that replay a network trained alone, with a journal and with an older copy. The recorded runs live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { tile } from '../../games/maze/lesson-room.js';
import { greedyWalk, NET, CAVERN, CAVERN_ALT, CFLOOR, CHEST, CLUE_WALKS } from '../../games/maze/cavern.js';
import { D, START } from '../function-approximation/sim.js';
import { RUN, TRAP, STUCK, arrowsOf, runRow, curveSvg } from './sim.js';

const many = n => n.toLocaleString('en');

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn }) => {
  let n;
  const reset = () => { n = 0; };
  const cave = patch => view.set({ at: START, nums: false, ...patch });
  reset();

  const STEPS = [{
    title: 'Let a network find its own clues',
    flat: true,
    task: `A network is a bigger sum. It mixes what the explorer senses on a tile, 10 numbers in all, into ${NET.hidden} clues of its own, and scores the four moves from those. Press Train the network to train it for ${many(NET.walks)} walks. After every step it makes ${NET.per} corrections from that step alone.`,
    controls: () => btn('Train the network', 't', { off: n >= 1 }),
    act: async () => {
      cave({ at: TRAP, lit: D.lost });
      await view.walk(STUCK, { beat: 120 });
      n = 1; STEPS[0].sync();
    },
    done: () => n >= 1,
    tale: () => `The 10 numbers are the row, the column, and a pit or a wall on each of the four sides. Every ${NET.every} walks the explorer counted the tiles from which its arrows reach the chest. The count climbs, and then it keeps falling back.`,
    extra: () => curveSvg([RUN.plain], ['One step at a time']),
    means: 'The network learns and then forgets. Each step changes all its weights at once, so a lesson from one corner of the cavern overwrites a lesson from another.',
    next: 'Press <b>Next</b>, then <b>Train with the journal</b>. Does a journal of past steps stop the network from forgetting?',
    sync() { cave({ arrows: n >= 1 ? arrowsOf(RUN.plain) : [], lit: n >= 1 ? [] : D.lost }); chips(n >= 1 ? 'Network' : '', n >= 1 ? `Worst check: ${RUN.plain.worst}` : ''); },
  }, {
    title: 'Keep a journal',
    flat: true,
    task: `Press Train with the journal to train again. This time the explorer writes every step in a journal and learns from ${NET.per} steps picked at random from its pages.`,
    controls: () => btn('Train with the journal', 't', { off: n >= 2 }),
    act: async () => { n = 2; STEPS[1].sync(); },
    done: () => n >= 2,
    tale: () => `The journal holds the last ${many(NET.book)} steps. A random page can come from any corner of the cavern, so every corner keeps being practised. Both ways make ${NET.per} corrections after every step. Only where the steps come from has changed.`,
    extra: () => curveSvg([RUN.plain, RUN.mem], ['One step at a time', 'With the journal']),
    means: 'The count still wobbles, but it no longer crashes. Learning from a store of past steps is called experience replay.',
    next: 'Press <b>Next</b>, then <b>Train with the older copy</b>. Does an older copy of the network steady the count even more?',
    sync() { const r = n >= 2 ? RUN.mem : RUN.plain; cave({ arrows: arrowsOf(r) }); chips(n >= 2 ? 'Journal' : 'Network', `Worst check: ${r.worst}`); },
  }, {
    title: 'Aim at an older copy',
    flat: true,
    task: `The target of every update comes from the network itself, so the target moves whenever the network learns. Press Train with the older copy to take targets from a copy that is refreshed only every ${NET.copy} steps.`,
    controls: () => btn('Train with the older copy', 't', { off: n >= 3 }),
    act: async () => { n = 3; STEPS[2].sync(); },
    done: () => n >= 3,
    tale: () => 'The table shows each way of training over its last 15 checks: the average, and the worst of the 15.',
    extra: () => sheetTable(['Training', 'Tiles that reach the chest, on average', 'Worst of the 15 checks'], [runRow('One step at a time', RUN.plain), runRow('Journal', RUN.mem), runRow('Older copy', RUN.frz), runRow('Journal and older copy', RUN.both)]),
    means: 'In this small cavern the older copy changes nothing you can measure, and the journal does all the steadying. The copy is kept because on harder problems a target that moves with every correction can send the learning off course.',
    next: 'Press <b>Next</b>, then <b>Walk from the corner</b>. Can the network walk out of the corner where the two clues failed?',
    sync() { const r = n >= 3 ? RUN.both : RUN.mem; cave({ arrows: arrowsOf(r) }); chips(n >= 3 ? 'Journal and older copy' : 'Journal', `Worst check: ${r.worst}`); },
  }, {
    title: 'Walk out of the corner',
    flat: true,
    task: () => `Press Walk from the corner to put the explorer back on ${tile(TRAP)}, where the hand-picked clues failed.`,
    controls: () => btn('Walk from the corner', 'w', { off: n >= 4 }),
    act: async () => {
      cave({ at: TRAP, arrows: arrowsOf(RUN.both), lit: D.lost });
      await view.wait(300);
      await view.walk(greedyWalk(s => RUN.both.act[s], TRAP), { beat: 150 });
      n = 4; STEPS[3].sync();
    },
    done: () => n >= 4,
    tale: () => `The network steps away from the glow first, around the pit, and then down to the chest. Nobody wrote a rule for this corner. The network had the walls and pits beside each tile, and it worked out that this corner needs a step back first. It also needed far more practice: ${many(NET.walks)} walks, where the three weights needed ${CLUE_WALKS}.`,
    extra: () => sheetTable(['', 'Tiles whose arrows reach the chest'], [['Two clues chosen by hand', `${D.ok.length} of ${CFLOOR.length}`], ['The network', `${RUN.both.ok.length} of ${CFLOOR.length}`]], 1),
    means: 'Q-learning with a network, a journal and an older copy is called a deep Q-network, or DQN.',
    sync() { cave({ at: n >= 4 ? CHEST : TRAP, arrows: arrowsOf(RUN.both), lit: n >= 4 ? [] : D.lost, outcome: n >= 4 ? 'big' : null, e: n >= 4 ? 0.4 : 0 }); chips('DQN', n >= 4 ? `${RUN.both.ok.length} of ${CFLOOR.length} tiles` : ''); },
  }];

  return {
    place: 5,
    map: CAVERN,
    STEPS,
    reset,
    OPEN: {
      story: 'The dead end',
      title: 'A corner the clues cannot read',
      body: () => `The explorer is still in the cavern, with the two clues of lesson 18. On ${tile(TRAP)} a pit lies below and the wall is on the right. Walking into the wall leaves the explorer where it is, and its own tile is brighter than either free tile beside it. So the explorer walks into the wall for ever. Somebody chose its two clues by hand, and here they are not enough.`,
      rules: [['alert', 'In one corner the brightest move is a walk into the wall.'], ['eye', 'The explorer senses its place and what lies on each of its four sides.'], ['book', 'It can keep a journal of every step it takes.']],
      sync: () => { cave({ at: TRAP, lit: D.lost }); chips('', ''); },
    },
  };
}, 'cavern', CAVERN_ALT);
