// Lesson 4 on the temple stage: four scenes in the chest room. The learner spends 20 keys, two seeded explorers are replayed, and 100 explorers show how often to explore.
import { mount, cardsHtml } from '../../worlds/temple/index.js';
import { ICON } from '../../assets/stage/icons.js';
import { MEAN, NAMES, avg, f1, opens } from '../bandit/sim.js';
import {
  ROOM, KEYS, ROOMS, SPEND, MODES, GREEDY, TENTH, hundred, gold, howOf, keyLine, spendTask, spendTale, spendMeans, greedyTask, tenthTask, labTask, keysCaption,
  greedyTale, greedyEq, greedyMeans, tenthTale, tenthEq, tenthMeans, labQuestion, labFound, labNote, labMeans,
} from './sim.js';

const root = document.querySelector('[data-stage="temple"]');
const REAL = ROOM.kinds.map(MEAN), RUNS = [null, GREEDY, TENTH], TRIALS = hundred();
const BEST = MEAN('wild');
let seen, order, shown, d, byMe, mode, tried, working, hit, cur;
const reset = () => { seen = [[], [], []]; order = []; shown = 0; d = [false, false, false, false]; byMe = true; mode = 0; tried = new Set([0]); hit = -1; cur = -1; };
reset();

const tape = () => (cur === 0 ? order : RUNS[cur].picks.slice(0, d[cur] ? KEYS : shown));
const len = () => (cur === 0 ? SPEND : KEYS);

function squares() {
  const t = tape(), ex = t.filter(p => p.how !== 'best').length;
  const label = `${t.length} of ${len()} keys spent. ${NAMES.map((n, i) => `${n} ${t.filter(p => p.i === i).length}`).join(', ')}.`;
  const cells = Array.from({ length: len() }, (_, j) => { const p = t[j]; return `<i${p ? ` class="st-c${p.i}${p.how !== 'best' ? ' st-rnd' : ''}"` : ''}></i>`; }).join('');
  return [`<div class="st-squares" data-keys style="--n:${len() === SPEND ? 20 : 25}" role="img" aria-label="${label}">${cells}</div>`,
    `<div class="st-leg" data-leg><span><i></i>Exploited ${t.length - ex}</span><span><i class="st-rnd"></i>Explored ${ex}</span></div>`];
}

function lab() {
  const t = TRIALS[mode];
  return `<div class="st-lab"><p class="st-lbl" id="st-q">${labQuestion}</p>`
    + `<div class="st-modes" role="group" aria-labelledby="st-q">${TRIALS.map((r, m) => `<button type="button" data-act="m${m}" aria-pressed="${m === mode}">${r.name}</button>`).join('')}</div>`
    + `<p class="st-found">${labFound(t)}</p>`
    + `<div class="st-rooms" role="img" aria-label="${t.n} of ${ROOMS} squares are filled.">${t.found.map(f => `<i${f ? ' class="st-on"' : ''}></i>`).join('')}</div>`
    + `<div>${TRIALS.map((r, m) => `<div class="st-gp${m === mode ? ' st-sel' : ''}"><span>${r.name}</span><span class="st-trk"><i style="width:${tried.has(m) ? (r.perKey / BEST * 100).toFixed(1) : 0}%"></i></span><b>${tried.has(m) ? r.perKey.toFixed(2) : '?'}</b></div>`).join('')}</div>`
    + `<p class="st-foot">${labNote}</p></div>`;
}

mount(root, ({ view, chips, btn, said, resync }) => {
  const can = () => [0, 1, 2].map(() => !working && cur === 0 && !d[0]);
  const pad = () => cardsHtml([0, 1, 2].map(i => tape().filter(p => p.i === i).map(p => p.p)), { avg, f1, opens, can: can(), hit, swatch: true, means: cur > 0 || d[0] ? REAL : null });
  const chip = () => {
    if (cur === 3) return chips(`${ICON.people}${ROOMS} explorers`, `${ICON.key}${KEYS} keys each`);
    const t = tape();
    chips(cur === 0 ? `${ICON.key}Keys left ${len() - t.length}` : `${ICON.key}Key ${t.length} of ${len()}`, `${ICON.coin}Gold ${gold(t)}`);
  };
  const swap = (sel, html) => { const el = root.querySelector(sel); if (el) el.outerHTML = html; };
  const show = () => {
    view.lit(can());
    view.stats([0, 1, 2].map(i => { const a = cur === 3 ? [] : tape().filter(p => p.i === i).map(p => p.p); return a.length ? `avg ${f1(avg(a))}` : ''; }));
    if (cur === 3) return swap('.st-lab', lab());
    swap('[data-pad]', pad());
    const [keys, leg] = squares();
    swap('[data-keys]', keys); swap('[data-leg]', leg);
  };
  const say = text => { const el = root.querySelector('[data-now]'); if (el) el.textContent = text; };
  const going = async fn => { working = true; show(); try { await fn(); } finally { working = false; show(); } };
  const again = () => btn(`${ICON.again}Again`, 'again');
  const board = () => `${pad()}<p class="st-foot">${keysCaption(cur === 0)}</p>${squares().join('')}`;
  const now = `<p class="st-now" data-now></p>`;

  async function openChest(i, fast) {
    if (fast) view.at(i); else await view.walkTo(i);
    const p = ROOM.open(i, seen[i].length);
    await view.open(i, p, fast);
    order.push({ i, p, how: howOf(seen, i) }); seen[i].push(p); hit = i;
    if (order.length >= SPEND) d[0] = true;
    chip(); show();
    if (!fast) said(`The ${NAMES[i]} chest paid ${p} gold.`);
    await view.wait(fast ? 240 : 560);
    hit = -1;
  }
  const open = i => (can()[i] ? going(() => openChest(i)) : undefined);
  const spendAll = () => going(async () => {
    byMe = false;
    while (order.length < SPEND) await openChest(TENTH.picks[order.length].i, true);
  });
  const watch = () => going(async () => {
    d[cur] = false; shown = 0;
    for (const p of RUNS[cur].picks) {
      shown++; view.at(p.i); view.flick(p.i, Math.min(3, p.p));
      say(keyLine(shown, p)); chip(); show();
      await view.wait(45);
    }
    d[cur] = true;
  });
  const choose = m => { mode = m; tried.add(m); };
  const tryAll = async () => { for (let m = 0; m < MODES.length; m++) { choose(m); show(); await view.wait(300); } };
  const sync = k => () => { cur = k; hit = -1; shown = 0; view.reset(); chip(); show(); };
  const replay = (k, title, task, tale, eq, means) => ({
    title, task,
    controls: () => (d[k] ? again() : btn(`Watch ${KEYS} keys`, 'watch')),
    act: watch,
    live: () => `${board()}${now}`,
    extra: () => `${board()}<p>${tale()}</p><p class="st-eq">${eq()}</p>`,
    means,
    done: () => d[k],
    sync: sync(k),
  });

  const STEPS = [{
    title: 'Twenty keys to spend as you like',
    task: () => spendTask(seen, SPEND - order.length),
    controls: () => (d[0] ? again() : ''),
    act: v => {
      if (v !== 'again') return open(+v);
      seen = [[], [], []]; order = []; d[0] = false; byMe = true;
      return resync();
    },
    tap: open,
    live: board,
    extra: () => `${board()}<p>${spendTale(seen, order, byMe)}</p>`,
    means: spendMeans,
    next: `Press <b>Next</b>, then <b>Watch ${KEYS} keys</b>. What happens to an explorer that always opens the chest that looks best?`,
    done: () => d[0],
    sync: sync(0),
  }, { ...replay(1, 'The greedy explorer', greedyTask, greedyTale, greedyEq, greedyMeans), next: `Press <b>Next</b>, then <b>Watch ${KEYS} keys</b> again. Can a random key now and then find the best chest?` },
  { ...replay(2, 'An explorer that sometimes picks at random', tenthTask, tenthTale, tenthEq, tenthMeans), next: `Press <b>Next</b> and try every answer with ${ROOMS} explorers. How often should an explorer spend a key exploring?` }, {
    title: 'One explorer can just be lucky',
    task: labTask,
    act: v => choose(+v.slice(1)),
    live: lab,
    extra: lab,
    means: labMeans,
    done: () => tried.size === MODES.length,
    sync: sync(3),
  }];

  return {
    place: 1,
    STEPS,
    reset,
    auto: { 1: spendAll, 4: () => going(tryAll) },
    OPEN: {
      story: 'A new room',
      title: 'The same chests, in a new order',
      body: 'The explorer is still in the chest room, and the three chests are back in a new order. From lesson 3 it carries one idea: a chest is worth what it pays on average. Every key is a choice between the chest that looks best so far and a chest you know less about.',
      rules: [['key', `You have ${SPEND} keys, and one key opens one chest once.`], ['coin', 'One chest pays more on average than the other two.'], ['ask', `Nothing says which chest that is. Your aim is the most gold from ${SPEND} keys.`]],
      sync() { cur = -1; chips('', ''); view.lit([false, false, false]); },
    },
  };
}, 'chest-room');
