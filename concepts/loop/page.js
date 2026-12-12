// Lesson 2 on the temple stage: one learned walk slowed to a turn at a time, in the corridor of lesson 1. The turns and the cut walk live in ./sim.js.
import { mount, still } from '../../worlds/temple/index.js';
import { ICON } from '../../assets/stage/icons.js';
import { START, MOVES, GOOD, f1 } from '../learning-by-reward/sim.js';
import { LEN, ansOf, cutWalk } from './sim.js';

const DEG = [-26.6, 153.4, -153.4, 26.6];
const glyph = a => `<path transform="rotate(${DEG[a]})" d="M-9-3h8v-5l10 8-10 8v-5h-8z" fill="currentColor"/>`;
const dirSvg = a => `<svg viewBox="-12 -12 24 24" aria-hidden="true">${glyph(a)}</svg>`;
const UP = 'M118 44 C152 18 188 18 222 44', DN = 'M222 76 C188 102 152 102 118 76';

const ringHtml = (r, named, last) => {
  const pickHot = r.hot === 'pick', ans = r.hot === 'answer', cut = r.cut;
  const node = (x, name, sub, hot) => `<rect x="${x + 1}" y="38" width="114" height="44" rx="12" class="st-nd${hot ? ' st-hot' : ''}"/><text x="${x + 58}" y="57" class="st-nm">${name}</text><text x="${x + 58}" y="73" class="st-sb">${sub}</text>`;
  const dot = still ? '' : pickHot ? `<circle r="4" class="st-dot"><animateMotion dur=".5s" fill="freeze" path="${UP}"/></circle>`
    : ans ? `<circle r="4" class="st-dot${cut ? ' st-cut' : ''}"><animateMotion dur=".5s" fill="freeze" path="${cut ? 'M222 76 C208 87 196 93 184 96' : DN}"/></circle>` : '';
  const word = r.move === null ? '' : MOVES[r.move][0], wx = 170 + (r.move === null ? 0 : 9);
  const upLabel = r.move === null ? (last ? 'an action' : '') : last ? `action: ${word}` : `chooses ${word}`;
  const dnLabel = last ? (r.ans ? `reward ${f1(r.ans.r)} and a new situation` : 'a reward and a new situation') : cut ? 'The explorer cannot see the answer.' : r.ans ? ansOf(r.ans) : '';
  return `<div class="st-ring"><svg viewBox="0 0 340 118" role="img" aria-label="The explorer ${named ? 'is the agent and ' : ''}decides. The temple ${named ? 'is the environment and ' : ''}answers.${upLabel ? ` The explorer ${upLabel}.` : ''}${dnLabel ? ` Answer: ${dnLabel}` : ''}">
    <path d="${UP}" class="st-arc${pickHot ? ' st-hot' : ''}"/><path d="M222 44L211.9 42.5L217.9 34.5Z" class="st-hd${pickHot ? ' st-hot' : ''}"/>
    <path d="${DN}" class="st-arc${cut ? ' st-cut' : ans ? ' st-hot' : ''}"/><path d="M118 76L128.1 77.5L122.1 85.5Z" class="st-hd${cut ? ' st-cut' : ans ? ' st-hot' : ''}"/>
    ${node(0, 'The explorer', named ? 'the agent' : 'decides', pickHot)}${node(224, 'The temple', named ? 'the environment' : 'answers', ans && !cut)}
    ${r.move !== null ? `<g transform="translate(${wx - upLabel.length * 3.6 - 11} 10) scale(.6)" class="st-lb${pickHot ? ' st-hot' : ''}">${glyph(r.move)}</g>` : ''}
    <text x="${wx}" y="14" class="st-lb${pickHot ? ' st-hot' : ''}">${upLabel}</text>
    <text x="170" y="113" class="st-lb${cut ? ' st-cut' : ans ? ' st-hot' : ''}">${dnLabel}</text>${dot}</svg></div>`;
};
const cellsHtml = (cur, cutAt) => GOOD.steps.map((st, i) => `<i class="${i === cur ? 'st-cur' : cutAt != null && i >= cutAt ? 'st-blind' : ''}">${cutAt != null && i >= cutAt ? '<u></u>' : dirSvg(st.a)}${i + 1}</i>`).join('');
const stripHtml = (cur, cutAt, label, on, read) => `<div class="st-tlw"><div class="st-tl"><div class="st-cells" aria-hidden="true">${cellsHtml(cur, cutAt)}</div><input type="range" min="1" max="${LEN}" value="${cur + 1}" aria-label="${label}"${on ? '' : ' disabled'}></div><p class="st-read">${read}</p></div>`;
const turnRead = i => `Turn ${i + 1}: the explorer chose ${MOVES[GOOD.steps[i].a][0]}. The temple answered: ${ansOf(GOOD.steps[i])}.`;
const cutRead = n => `The lantern goes out after turn ${n}. Drag to choose another turn.`;
const tapeHtml = cuts => (cuts.length ? `<em>Lantern out</em>${cuts.slice(-3).map(c => `<span class="${c.out}">after turn ${c.n}: ${f1(c.score)}</span>`).join('')}` : '');
const DEFS = [['Agent', 'The explorer is the agent. It picks every move.'], ['Environment', 'The temple is the environment. It answers every move.'], ['Action', 'An action is the move the agent picks.'], ['Reward', 'A reward is the points the temple gives or takes away after a move.']];

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, tape, btn, resync, paint }) => {
  const sc = view.scene;
  let half, d1, d2, d3, score, cursor, cutN, cutRun, cuts, ring, loopId, running, ringLast;
  const reset = () => {
    half = 0; d1 = d2 = d3 = false; score = 0; cursor = LEN - 1; cutN = 3; cutRun = null; cuts = []; running = false; ringLast = false; ring = { move: null, ans: null, hot: null, cut: false };
  };
  loopId = 0; reset();
  const again = () => btn(`${ICON.again}Again`, 'again');
  const chip = n => chips(`${ICON.loop}Turn ${n}`, `${ICON.star}Score <span class="${score < -0.05 ? 'st-neg' : score > 0.05 ? 'st-pos' : ''}">${f1(score)}</span>`);
  const base = () => {
    loopId++; ringLast = false;
    Object.assign(sc, { path: [], target: null, out: false, lit: true, badges: true, darkGoal: 0.22, arrows: new Map(), you: null, found: new Set(), quiet: false });
    Object.assign(ring, { move: null, ans: null, hot: null, cut: false });
    half = 0; score = 0; view.place(START); tape('');
  };
  const ringNow = () => ringHtml(ring, ringLast || d1 || d2 || d3, ringLast);
  const paintRing = () => { const el = document.querySelector('.st-ring'); if (el) el.outerHTML = ringNow(); };
  const pick = (st, blind) => { sc.target = st.s2 !== st.from ? st.s2 : null; Object.assign(ring, { move: st.a, ans: null, hot: 'pick', cut: !!blind }); paintRing(); };
  async function answer(st, i, ms, blind) {
    const id = loopId;
    await view.walk([st], ms);
    if (id !== loopId) return;
    sc.target = null; sc.path.push(st); score += st.r; chip(i + 1);
    Object.assign(ring, { ans: blind ? null : st, hot: 'answer' }); paintRing();
    await view.wait(ms * 1.5);
  }
  const showTurn = i => {
    const st = GOOD.steps[i];
    view.place(st.s2); sc.path = GOOD.steps.slice(0, i + 1); score = sc.path.reduce((t, x) => t + x.r, 0);
    Object.assign(ring, { move: st.a, ans: st, hot: null, cut: false }); chip(i + 1);
  };
  const restWalk = () => { sc.path = []; Object.assign(ring, { move: null, ans: null, hot: null }); score = 0; view.place(START); chip(1); };

  const rest = ms => new Promise(ok => setTimeout(ok, ms));
  async function loop4(id) {
    const live = () => id === loopId;
    sc.quiet = true;
    if (still) { const end = GOOD.steps.at(-1); view.place(end.s2); sc.path = GOOD.steps.slice(); Object.assign(ring, { move: end.a, ans: end }); score = GOOD.score; chip(LEN); return paintRing(); }
    while (live()) {
      await view.wait(700);
      for (let i = 0; i < LEN && live(); i++) {
        pick(GOOD.steps[i]); await view.wait(380);
        if (live()) await answer(GOOD.steps[i], i, 260);
      }
      if (!live()) break;
      await rest(1500);
      if (live()) { sc.target = null; restWalk(); paintRing(); }
    }
  }

  const STEPS = [{
    title: 'One turn, in two halves',
    task: () => (half ? `The explorer chose ${MOVES[GOOD.steps[0].a][0]}. Nothing has happened yet. Press Temple answers.` : 'Press Explorer picks, and watch who decides.'),
    controls: () => (d1 ? again() : btn(half ? 'Temple answers' : 'Explorer picks', 'go')),
    act: async v => {
      if (v === 'again') { d1 = false; half = 0; return resync(); }
      if (!half) { half = 1; pick(GOOD.steps[0]); return; }
      await answer(GOOD.steps[0], 0, 420); d1 = true; half = 0;
    },
    live: () => ringNow(),
    done: () => d1,
    tale: () => `The explorer decided, so it is called the agent. The temple answered, so it is called the environment. Its answer had two parts: ${f1(GOOD.steps[0].r)} points, called the reward, and the tile the explorer stands on now, called the new situation.`,
    extra: () => ringNow(),
    means: 'That was one turn: the agent acts, then the environment answers.',
    next: 'Press <b>Next</b>, then <b>Play the walk</b>. Will every turn have the same two halves?',
    sync() { base(); chip(1); if (d1) { const s0 = GOOD.steps[0]; view.place(s0.s2); sc.path = [s0]; score = s0.r; Object.assign(ring, { move: s0.a, ans: s0 }); chip(1); } },
  }, {
    title: 'The loop keeps turning',
    task: 'Press Play the walk. Each answer is what the explorer uses to pick its next move.',
    controls: () => (d2 ? again() : btn('Play the walk', 'play')),
    act: async v => { if (v === 'again') { d2 = false; return resync(); } for (let i = 1; i < LEN; i++) { pick(GOOD.steps[i]); await view.wait(300); await answer(GOOD.steps[i], i, 230); } cursor = LEN - 1; d2 = true; },
    live: () => ringNow(),
    input: el => {
      cursor = el.value - 1; showTurn(cursor);
      const w = el.closest('.st-tlw');
      w.querySelector('.st-cells').innerHTML = cellsHtml(cursor); w.querySelector('.st-read').textContent = turnRead(cursor);
      paintRing();
    },
    done: () => d2,
    tale: '',
    extra: () => ringNow() + stripHtml(cursor, null, 'Turn to show', true, turnRead(cursor)),
    means: `The walk took ${LEN} turns, and every turn had the same two halves: the explorer picked a move, and the temple answered. Drag along the turns to see any of them.`,
    next: "Press <b>Next</b>, choose a turn, then press <b>Blow out the lantern</b>. What happens when the explorer cannot see the temple's answer?",
    sync() { base(); const s0 = GOOD.steps[0]; view.place(s0.s2); sc.path = [s0]; score = s0.r; Object.assign(ring, { move: s0.a, ans: s0 }); chip(1); if (d2) showTurn(cursor); },
  }, {
    title: 'The lantern goes out',
    task: "Choose a turn, then press Blow out the lantern. From that turn on, the explorer cannot see the temple's answer.",
    controls: () => (d3 ? again() : btn('Blow out the lantern', 'out')),
    act: async v => {
      if (v === 'again') { d3 = false; return resync(); }
      running = true; paint();
      cutRun = cutWalk(cutN); sc.path = []; restWalk();
      for (const [i, st] of cutRun.steps.entries()) {
        if (i === cutN) { Object.assign(sc, { out: true, darkGoal: 0.84 }); ring.cut = true; ring.hot = null; paintRing(); await view.wait(900); }
        pick(st, st.blind); await view.wait(st.blind ? 420 : 200); await answer(st, i, st.blind ? 300 : 170, st.blind);
      }
      cuts.push(cutRun); running = false; d3 = true; tape(tapeHtml(cuts));
    },
    live: () => ringNow() + stripHtml(cutN - 1, cutN, 'Turn after which the lantern goes out', !d3 && !running, cutRead(cutN)),
    input: el => {
      cutN = Math.min(LEN - 1, +el.value);
      const w = el.closest('.st-tlw');
      w.querySelector('.st-cells').innerHTML = cellsHtml(cutN - 1, cutN); w.querySelector('.st-read').textContent = cutRead(cutN);
    },
    done: () => d3,
    tale: () => {
      if (!cutRun) return '';
      const k = cutRun.steps.length - cutRun.n, lead = `The lantern went out after turn ${cutRun.n}. The explorer picks each move from the tile it stands on. It could not see its tile, so it kept its last move.`;
      return cutRun.out === 'pit' ? `${lead} ${k === 1 ? 'One turn' : `${k} turns`} later it fell in a pit.`
        : cutRun.out === 'wall' ? `${lead} It walked into the wall every time, and never reached the door.`
        : `${lead} It still reached the door, but only by luck: every move left on this walk was the same move.`;
    },
    extra: () => stripHtml(cutN - 1, cutN, 'Turn after which the lantern goes out', true, cutRead(cutN)),
    means: () => (cutRun?.out === 'door' ? 'Here the same move happened to be right. Press Again and choose an earlier turn.' : "Without the temple's answer, the loop breaks. The agent needs the environment's answer to choose its next move."),
    next: 'Press <b>Next</b> to see the names for each part of the loop.',
    sync() {
      base(); const s0 = GOOD.steps[0]; chip(1);
      tape(tapeHtml(cuts));
      if (d3) {
        const end = cutRun.steps.at(-1);
        Object.assign(sc, { out: true, darkGoal: 0.84, path: cutRun.steps.slice() }); view.place(end.s2, cutRun.out === 'pit' ? 0.6 : 0);
        Object.assign(ring, { move: end.a, cut: true }); score = cutRun.score; chip(cutRun.steps.length);
      } else Object.assign(ring, { move: s0.a });
    },
  }, {
    title: 'The names for each part of the loop',
    task: '',
    done: () => true,
    tale: '',
    extra: () => `${ringNow()}<dl class="st-defs">${DEFS.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>`,
    means: 'The agent acts, the environment answers, and the next turn begins from the new situation.',
    sync() { base(); ringLast = true; chip(1); loop4(loopId); },
  }];

  return {
    place: 0,
    STEPS,
    reset,
    auto: { 1: async () => { half = 0; pick(GOOD.steps[0]); await view.wait(600); await answer(GOOD.steps[0], 0, 300); d1 = true; resync(); } },
    OPEN: {
      story: 'The lantern is lit',
      title: 'One walk, slowed down',
      start: 'Slow the walk down',
      body: 'The explorer is still in the corridor. In lesson 1 it learned which way to move on each tile from points alone, with no map, and it still remembers. Now you watch one of its walks, slowed right down so you can see every move.',
      rules: [['arrow', 'On each turn, the explorer first picks a move.'], ['chat', 'Then the temple answers: it gives or takes away points, and the explorer ends up on a new tile.'], ['go', 'You press one button for each half of the turn, so nothing moves until you are ready.']],
      sync() { base(); chips('', ''); },
    },
  };
}, 'corridor');
