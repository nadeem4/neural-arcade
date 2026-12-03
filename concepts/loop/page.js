// Lesson 2 stage: one walk of lesson 1's corridor, slowed to one turn at a time. The turn sentences live in ./sim.js.
import { mountStage } from '../../games/maze/stage-view.js';
import { makeCorridor } from '../../games/maze/corridor-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { GOOD, CUT, MOVES, START, DOOR, f1 } from '../learning-by-reward/sim.js';
import { answer } from './sim.js';

const ctx = mountStage(document.querySelector('.maze-stage'), null, makeCorridor);
const { st, chips } = ctx;
const { scene, place, walk, wait } = st;

const turnHtml = (step, part, blind) => `<div class="tc-half"${part === 'agent' ? ' aria-current="true"' : ''}><span>1. The explorer (the agent) picks a move</span>
  <ul class="tc-moves">${MOVES.map((m, a) => `<li${a === step.a ? ' class="tc-sent"' : ''}>${m[0]}</li>`).join('')}</ul></div>
  <div class="tc-half"${part === 'env' ? ' aria-current="true"' : ''}><span>2. The temple (the environment) answers</span>
  <p>${part === 'env' ? answer(step, blind) : 'The temple has not answered yet.'}</p></div>`;

async function playTurns(run, from, slow, blind, live, text) {
  let sc = run.steps.slice(0, from).reduce((t, s) => t + s.r, 0);
  for (let i = from; i < run.steps.length; i++) {
    const step = run.steps[i];
    live(`<p>${text}</p>${turnHtml(step, 'agent', blind)}`);
    await wait(slow ? 1100 : 380);
    await walk([step], slow ? 460 : 240);
    sc += step.r; chips(`Turn ${i + 1}`, 'Score ' + f1(sc));
    live(`<p>${text}</p>${turnHtml(step, 'env', blind)}`);
    await wait(slow ? 1100 : 420);
    if (slow) return;
  }
}

const body = (tale, extra, means) => `<p>${tale}</p>${extra}<p class="ms-sum">${means}</p>`;
const last = run => run.steps.at(-1);

const OPEN = {
  kicker: 'The story begins', title: 'One walk, slowed down',
  body: body('The explorer knows this corridor now. This time one walk is slowed right down, to show what happens on every single move.',
    '<div class="tc-who"><div><b>The agent: the explorer</b>It is the one that decides. On each turn it picks one move: up, down, left or right.</div><div><b>The environment: the temple</b>It is everything around the explorer. After each move it answers with two things: the points that move earned, and where the explorer stands now.</div></div>',
    'Every move is a short exchange between these two.'),
};

const STEPS = [{
  title: 'Turn 1',
  body: () => body(`The explorer picked ${MOVES[GOOD.steps[0].a][0]}. The temple answered with ${f1(GOOD.steps[0].r)} points and a new place to stand.`, turnHtml(GOOD.steps[0], 'env'), 'That was one turn of the loop: the agent acts, then the environment answers.'),
  play: (done, live) => { playTurns(GOOD, 0, true, false, live, 'First the explorer picks a move. Then the temple answers.').then(done); },
}, {
  title: 'The same two beats, again and again',
  body: () => body(`It is the same exchange on every turn, until the last answer says ${f1(last(GOOD).r)} points and the walk is over.`, turnHtml(last(GOOD), 'env'), 'Each answer is what the explorer uses to pick its next move. That is why the loop keeps turning.'),
  play: (done, live) => { playTurns(GOOD, 1, false, false, live, 'Turn after turn, the explorer picks and the temple answers.').then(done); },
}, {
  title: 'The lantern goes out',
  body: () => body(`With no answer to go on, the explorer keeps making the move that was right on the first tile. After ${CUT.steps.length} turns it falls in a pit.`, turnHtml(last(CUT), 'env', true), 'Cut the answer and the loop is broken. The agent needs the answer of the environment to choose its next move.'),
  play: async (done, live) => {
    scene.lantern = false; scene.darkGoal = 0.84; place(START); chips('Turn 0', 'Score 0');
    await wait(900);
    await playTurns(CUT, 0, false, true, live, 'The lantern is out. The temple still answers, but the explorer cannot see the answer.');
    done();
  },
}];

stepper(ctx, STEPS, p => {
  const q = p + 1;
  scene.lit = true; scene.badges = true; scene.found = new Set(); scene.trail = new Map(); scene.lantern = q < 4; scene.darkGoal = q < 4 ? 0.22 : 0.84;
  if (q === 4) { place(last(CUT).s2, 2, 1); chips(`Turn ${CUT.steps.length}`, 'Score ' + f1(CUT.score)); }
  else if (q === 3) { place(DOOR); chips(`Turn ${GOOD.steps.length}`, 'Score ' + f1(GOOD.score)); }
  else if (q === 2) { place(GOOD.steps[0].s2); chips('Turn 1', 'Score ' + f1(GOOD.steps[0].r)); }
  else { place(START); chips('Turn 0', 'Score 0'); }
}, { word: 'Scene', open: OPEN });
