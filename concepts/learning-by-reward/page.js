// Lesson 1 on the temple stage: four scenes in the corridor. The seeded learner, its snapshots and every number live in ./sim.js.
import { mount, PAY_ICONS, chartInner, VB } from '../../worlds/temple/index.js';
import { ICON } from '../../assets/stage/icons.js';
import { START, DOOR, CAP, TRAIN, TRIES, GOOD, MEANS, AUTO, WHAT, env, arrowsAt, foundIn, f1 } from './sim.js';

const PAYS = [
  [PAY_ICONS[0], 'Reaching the door gives points.', '+10', 'st-gain'],
  [PAY_ICONS[1], 'Falling in a pit costs points.', '−10', 'st-loss'],
  [PAY_ICONS[2], 'Each step costs a little.', '−0.1', 'st-loss'],
];
const PAD = [[2, 'up and left', -153.4], [0, 'up and right', -26.6], [1, 'down and left', 153.4], [3, 'down and right', 26.6]];
const dirSvg = deg => `<svg viewBox="-12 -12 24 24" aria-hidden="true"><path transform="rotate(${deg})" d="M-9-3h8v-5l10 8-10 8v-5h-8z" fill="currentColor"/></svg>`;
const readLine = i => `Try ${i + 1}: the explorer ${WHAT[TRIES[i].out]} and scored ${f1(TRIES[i].score)}.`;
const timeline = (n, cur, on) => `<div class="st-tlw"><div class="st-tlh"><b>The score of every try</b><span class="st-lg"><span><i class="st-door"></i>Reached the door</span><span><i class="st-pit"></i>Fell in a pit</span><span><i class="st-mean"></i>Average of 10 tries</span></span></div>
  <div class="st-tl"><svg viewBox="0 0 ${VB.w} ${VB.h}" role="img" aria-label="Score of each try, with the average of every 10 tries rising from ${f1(MEANS[0])} to ${f1(MEANS.at(-1))}">${chartInner(TRIES, MEANS, n, cur)}</svg><input type="range" min="1" max="${TRAIN}" value="${cur + 1}" aria-label="Try to show"${on ? '' : ' disabled'}></div>
  <p class="st-read">${n ? readLine(cur) : ''}</p></div>`;
const tapeHtml = (label, list) => {
  const show = list.slice(-5), more = list.length - show.length;
  return list.length ? `<em>${label}${more ? ` (${more} earlier)` : ''}</em>${show.map(t => `<span class="${t.out}">${f1(t.score)}</span>`).join('')}` : '';
};

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, tape, btn, resync, paint }) => {
  const sc = view.scene;
  let you, d1, d2, d3, d4, cursor, running;
  const reset = () => {
    you = { tries: [], found: new Set(), s: START, score: 0, moves: 0, best: 0, auto: false };
    d1 = d2 = d3 = d4 = running = false; cursor = TRAIN - 1;
  };
  reset();
  const chip = (n, score) => chips(`${ICON.flag}Try ${n}`, `${ICON.star}Score <span class="${score < -0.05 ? 'st-neg' : score > 0.05 ? 'st-pos' : ''}">${f1(score)}</span>`);
  const base = () => { Object.assign(sc, { path: null, arrows: new Map(), badges: false, lit: false, darkGoal: 0.8, found: new Set(), you: null, target: null }); tape(''); };
  const again = () => btn(`${ICON.again}Again`, 'again');
  const paintChart = (n, cur) => {
    const wrap = document.querySelector('.st-tlw');
    if (!wrap) return;
    wrap.querySelector('svg').innerHTML = chartInner(TRIES, MEANS, n, cur); wrap.querySelector('.st-read').textContent = readLine(cur); wrap.querySelector('input').value = cur + 1;
  };
  const falls = () => you.tries.filter(t => t.out === 'pit').length;

  async function move(a) {
    if (d1) return;
    sc.you = null;
    const res = env(you.s, a);
    await view.walk([{ from: you.s, a, ...res }], 150);
    you.score += res.r; you.moves++; you.s = res.s2; chip(you.tries.length + 1, you.score);
    const out = res.out || (you.moves >= CAP ? 'cap' : null);
    if (!out) { sc.you = you.auto ? null : you.s; return; }
    you.tries.push({ out, score: you.score });
    if (out === 'door') { d1 = true; you.best = you.score; } else await view.wait(500);
    resync();
  }
  async function playTry(i, ms) {
    let score = 0;
    view.place(START); chip(i + 1, 0);
    await view.walk(TRIES[i].steps, ms, st => { score += st.r; chip(i + 1, score); });
    await view.wait(450);
    tape(tapeHtml('Its tries', TRIES.slice(0, i + 1)));
  }
  function showTry(i) {
    const t = TRIES[i];
    Object.assign(sc, { arrows: arrowsAt(i), path: t.steps, lit: false, found: foundIn(i + 1), darkGoal: 0.8 - 0.58 * Math.min(1, (i + 1) / 60) });
    view.place(t.steps.at(-1).s2, t.out === 'pit' ? 0.6 : 0);
    chip(i + 1, t.score);
  }

  const STEPS = [{
    title: 'You go first',
    task: () => (you.auto ? 'Watch this walk. Nobody told it where the pits are.' : you.tries.length ? 'The pit you fell into now stays lit. Try to reach the door another way.' : 'Walk the explorer to the lit door. Tap a glowing tile or press an arrow, or press Watch instead.'),
    controls: () => (d1 ? again() : `<span class="st-keys">The arrow keys work too.</span><div class="st-pad">${PAD.map(([a, word, deg]) => btn(dirSvg(deg), 'm' + a, { aria: `Move ${word}` })).join('')}</div>`),
    keys: { ArrowUp: 'm0', ArrowDown: 'm1', ArrowLeft: 'm2', ArrowRight: 'm3' },
    act: v => (v === 'again' ? (Object.assign(you, { tries: [], found: new Set(), auto: false, best: 0 }), d1 = false, resync()) : move(+v.slice(1))),
    tap: move,
    done: () => d1,
    tale: () => (you.auto ? `This walk reached the door on try ${you.tries.length}, after ${falls()} falls. Nobody said where the pits were. It found them by falling in, and the lost points showed which way was safe.`
      : falls() ? `You reached the door on try ${you.tries.length}, after ${falls()} fall${falls() > 1 ? 's' : ''}. Nobody told you where the pits were. You found them by falling in, and the lost points told you which way was safe.`
      : 'You reached the door on your first try. That was luck: two pits lie in the dark, and you never fell into one, so you still do not know where they are.'),
    means: () => (you.auto || falls() ? 'That is learning from points alone: nobody explained the corridor, and the points were enough.'
      : 'Luck is not learning. To learn the corridor, you have to find out where the pits are.'),
    next: 'Press <b>Next</b>, then <b>Play 4 tries</b>. Can the explorer find the door when nobody shows it the way?',
    sync() {
      base(); sc.found = you.found; you.s = START; you.score = you.moves = 0;
      view.place(d1 ? DOOR : START); sc.you = d1 || you.auto ? null : START;
      tape(tapeHtml(you.auto ? 'First tries' : 'Your tries', you.tries));
      chip(you.tries.length + (d1 ? 0 : 1), d1 ? you.best : 0);
    },
  }, {
    title: 'The explorer plays without you',
    task: 'From now on, the explorer chooses every move itself, and you only watch. It did not see your walk, so it knows nothing about the corridor yet. Press Play 4 tries to watch its first four tries.',
    controls: () => (d2 ? again() : btn('Play 4 tries', 'play')),
    act: async v => {
      if (v === 'again') { d2 = false; return resync(); } for (let i = 0; i < 4; i++) await playTry(i, i ? 100 : 280); d2 = true; resync(); },
    done: () => d2,
    tale: 'The explorer made four tries and got a score for each one. The temple never explains what went right or wrong. It only gives or takes away points, and these are its prices.',
    extra: () => `<ul class="st-pay">${PAYS.map(([icon, text, n, tone]) => `<li>${icon}<span>${text}</span><b class="${tone}">${n}</b></li>`).join('')}</ul>`,
    means: 'These points are called rewards. The explorer wants the biggest total, so it tries to reach the door in as few steps as it can.',
    next: `Press <b>Next</b>, then <b>Play ${TRAIN} tries</b>. Will the explorer stop falling into the pits?`,
    sync() {
      base(); const n = d2 ? 4 : 0;
      sc.found = foundIn(n); sc.badges = d2; view.place(START);
      tape(tapeHtml('Its tries', TRIES.slice(0, n))); chip(n || 1, n ? TRIES[3].score : 0);
    },
  }, {
    title: `The explorer tries ${TRAIN} times`,
    task: `Press Play ${TRAIN} tries. After each step, the explorer does a little more of the moves that earned points and a little less of the moves that cost points.`,
    controls: () => (d3 ? again() : btn(`Play ${TRAIN} tries`, 'play')),
    act: async v => {
      if (v === 'again') { d3 = false; cursor = TRAIN - 1; return resync(); }
      running = true; tape(''); paint();
      let last = -1;
      await view.tween(5200, k => { const i = Math.min(TRAIN - 1, Math.floor(k ** 1.4 * TRAIN)); if (i !== last) { last = i; cursor = i; showTry(i); paintChart(i + 1, i); } });
      running = false; d3 = true; cursor = TRAIN - 1; resync();
    },
    live: () => (running ? timeline(cursor + 1, cursor, false) : ''),
    input: el => { cursor = el.value - 1; showTry(cursor); paintChart(TRAIN, cursor); },
    done: () => d3,
    tale: '',
    extra: () => timeline(TRAIN, cursor, true),
    means: () => `The average score of every 10 tries climbs from ${f1(MEANS[0])} to ${f1(MEANS.at(-1))}, and nobody explained anything to the explorer. Drag along the chart to see any try.`,
    next: "Press <b>Next</b>, then <b>Walk</b>. Will the explorer's walk score better than the first walk in scene 1?",
    sync() {
      base(); sc.badges = true;
      if (!d3) { sc.found = foundIn(4); view.place(START); tape(tapeHtml('Its tries', TRIES.slice(0, 4))); chip(4, TRIES[3].score); } else showTry(cursor);
    },
  }, {
    title: 'The walk the explorer learned',
    task: 'Press Walk. Now the explorer uses only what it learned: on each tile, it takes the move that paid best.',
    controls: () => (d4 ? again() : btn('Walk', 'walk')),
    act: async v => {
      if (v === 'again') { d4 = false; return resync(); }
      let score = 0;
      await view.walk(GOOD.steps, 320, st => { score += st.r; sc.arrows.set(st.from, [st.a, 1]); chip(TRAIN + 1, score); });
      d4 = true; resync();
    },
    done: () => d4,
    tale: 'The explorer walks around both pits and out through the door.',
    extra: () => `<div class="st-versus"><div><span>${you.auto ? 'The walk you watched' : 'Your best walk'}</span><b class="${you.best > 0 ? 'st-gain' : 'st-loss'}">${f1(you.best)}</b><span>on try ${you.tries.length}</span></div><div><span>The explorer's walk</span><b class="st-gain">${f1(GOOD.score)}</b><span>after ${TRAIN} tries</span></div></div>
      <div class="st-name"><p class="st-k">Reinforcement learning</p><p>${you.auto ? 'That first walk and the explorer' : 'You and the explorer'} learned the same way: try a move, see the points, and do more of what paid.</p></div>`,
    means: '',
    sync() {
      base(); Object.assign(sc, { lit: true, badges: true, darkGoal: 0.22 });
      if (d4) sc.arrows = new Map(GOOD.steps.map(s => [s.from, [s.a, 1]]));
      view.place(d4 ? DOOR : START); chip(TRAIN + 1, d4 ? GOOD.score : 0);
    },
  }];

  return {
    place: 0,
    STEPS,
    reset,
    auto: { 1: async () => { Object.assign(you, { auto: true, tries: [], found: new Set() }); resync(); for (const a of AUTO) { if (d1) break; await move(a); } } },
    OPEN: {
      story: 'The story begins',
      title: 'Nobody left a map',
      start: 'Step into the corridor',
      body: 'An explorer walks into an old temple, and the door shuts behind it. This is the corridor, the first of the temple\'s ten rooms. First you guide the explorer out yourself. Then you watch the explorer learn the way out on its own.',
      rules: [['arrow', 'You move the explorer one tile at a time, with the arrow buttons or by tapping a tile next to it.'], ['door', 'The lit door at the far end of the corridor is the only way out.'], ['ask', 'Nobody tells you what is on the tiles in between. The only way to find out is to walk on them.']],
      sync() { base(); view.place(START); chips('', ''); },
    },
  };
}, 'corridor');
