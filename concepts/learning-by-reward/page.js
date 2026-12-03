// Lesson 1 stage: five story scenes on the temple corridor. The run and its numbers live in ./sim.js.
import { mountStage } from '../../games/maze/stage-view.js';
import { makeCorridor } from '../../games/maze/corridor-view.js';
import { stepper } from '../../games/maze/step-cards.js';
import { TRIES, GOOD, MEANS, TRAIN, START, DOOR, WHAT, f1 } from './sim.js';

const ctx = mountStage(document.querySelector('.maze-stage'), null, makeCorridor);
const { st, chips } = ctx;
const { scene, place, walk, tween, wait } = st;

const num = v => `<td${v < 0 ? ' class="tc-neg"' : ''}><b>${f1(v)}</b></td>`;
const logHtml = n => `<table class="ms-table"><tbody>${TRIES.slice(0, n).map((x, i) => `<tr><th scope="row">Try ${i + 1}: the explorer ${WHAT[x.out]}.</th>${num(x.score)}</tr>`).join('')}</tbody></table>`;
const paysHtml = `<table class="ms-table"><tbody><tr><th scope="row">Reaching the door gives</th><td><b>+10 points</b></td></tr><tr><th scope="row">Falling in a pit costs</th><td class="tc-neg"><b>10 points</b></td></tr><tr><th scope="row">Each step costs</th><td class="tc-neg"><b>0.1 points</b></td></tr></tbody></table>`;

function chartSvg(n) {
  const lo = Math.min(...MEANS, 0), hi = Math.max(...MEANS), y = v => 8 + (hi - v) / (hi - lo) * 74, x = i => 46 + i * (248 / (MEANS.length - 1));
  return `<svg class="tc-chart" viewBox="0 0 300 106" role="img" aria-label="Mean score of each 10 tries, rising from ${f1(MEANS[0])} to ${f1(MEANS.at(-1))}">
    <line x1="46" x2="294" y1="${y(0)}" y2="${y(0)}"/><text x="40" y="${y(0) + 4}" text-anchor="end">0</text>
    <text x="40" y="${y(hi) + 4}" text-anchor="end">${f1(hi)}</text><text x="40" y="${y(lo) + 4}" text-anchor="end">${f1(lo)}</text>
    <polyline points="${MEANS.slice(0, n).map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/>
    <text x="46" y="102">Try 1</text><text x="294" y="102" text-anchor="end">Try ${TRAIN}</text></svg><p>Each point is the mean score of 10 tries.</p>`;
}

async function playTry(i, ms) {
  let sc = 0;
  place(START); chips(`Try ${i + 1}`, 'Score 0');
  await walk(TRIES[i].steps, ms, s => { sc += s.r; chips(`Try ${i + 1}`, 'Score ' + f1(sc)); });
  await wait(450);
}

const body = (tale, extra, means) => `<p>${tale}</p>${extra}<p class="ms-sum">${means}</p>`;
const during = (text, extra = '') => `<p>${text}</p>${extra}`;

const OPEN = {
  kicker: 'The story begins', title: 'Nobody left a map',
  body: body('The corridor is dark. A light at the far end shows the door to the next room, and nobody has said what lies between.', '', 'Every reinforcement learning story starts like this: a learner, a place it does not know, and no instructions.'),
};

const STEPS = [{
  title: 'The first try',
  body: () => body(`The floor drops away under the explorer. It is back at the start, and the try scored ${f1(TRIES[0].score)}.`, logHtml(1), 'Nobody said a pit was there. The only thing the temple gave back was a number.'),
  play: (done, live) => {
    live(during('The explorer sets off into the dark.'));
    playTry(0, 300).then(done);
  },
}, {
  title: 'Three more tries',
  body: () => body('The explorer tries three more times. Each try ends, and each time the temple hands back a score.', logHtml(4), 'A try that ends badly is not wasted. Each one tells the explorer a little more about this corridor.'),
  play: async (done, live) => {
    live(during('The explorer tries again.'));
    for (let i = 1; i < 4; i++) { await playTry(i, 120); live(during('The explorer tries again.', logHtml(i + 1))); }
    done();
  },
}, {
  title: 'What the temple pays',
  body: () => body('The temple never explains anything. It only pays, and these are its prices.', paysHtml, 'These numbers are called rewards. The explorer wants the biggest total it can get, so it wants the door, in as few steps as it can.'),
}, {
  title: `${TRAIN} tries`,
  body: () => body(`The explorer keeps going for ${TRAIN} tries. After each step it does a little more of what paid well, and a little less of what cost points.`, chartSvg(MEANS.length), `The mean score climbs from ${f1(MEANS[0])} to ${f1(MEANS.at(-1))}. Nothing was explained along the way.`),
  play: (done, live) => {
    const text = 'The explorer keeps trying, and the torches along the wall catch light.';
    scene.darkGoal = 0.22; scene.lit = true;
    let shown = 0;
    tween(3200, k => {
      const i = Math.min(TRAIN - 1, 4 + Math.floor(k * (TRAIN - 4))), steps = TRIES[i].steps, n = Math.ceil((i + 1) / 10);
      place(steps[Math.floor(k * 900) % steps.length].s2);
      chips(`Try ${i + 1}`, 'Fast forward');
      if (n !== shown) { shown = n; live(during(text, chartSvg(n))); }
    }).then(done);
  },
}, {
  title: 'The walk it learned',
  body: () => body(`The explorer walks around both pits and out through the door, for a score of ${f1(GOOD.score)}. The arrows on the floor are the moves it now makes.`, '', 'Nobody told the explorer where the pits were. It worked that out from the points alone.'),
  play: (done, live) => {
    let sc = 0;
    live(during('Now the explorer walks without trying anything new.'));
    place(START); chips(`Try ${TRAIN + 1}`, 'Score 0');
    walk(GOOD.steps, 320, s => { sc += s.r; scene.trail.set(s.from, s.a); chips(`Try ${TRAIN + 1}`, 'Score ' + f1(sc)); }).then(done);
  },
}];

stepper(ctx, STEPS, p => {
  const q = p + 1;
  scene.lantern = true; scene.lit = q >= 5; scene.darkGoal = q >= 5 ? 0.22 : 0.8; scene.badges = q >= 4;
  scene.found = new Set(TRIES.slice(0, q >= 3 ? 4 : q >= 2 ? 1 : 0).filter(x => x.out === 'pit').map(x => x.steps.at(-1).s2));
  scene.trail = new Map(q >= 6 ? GOOD.steps.map(s => [s.from, s.a]) : []);
  place(q >= 6 ? DOOR : START);
  const n = q >= 6 ? TRAIN + 1 : q >= 5 ? TRAIN : q >= 3 ? 4 : 1;
  chips(`Try ${n}`, 'Score ' + (q >= 6 ? f1(GOOD.score) : q >= 5 ? f1(TRIES.at(-1).score) : q >= 2 ? f1(TRIES[n - 1].score) : '0'));
}, { word: 'Scene', open: OPEN });
