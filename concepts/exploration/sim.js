// Lesson 4: the same chests, with keys that run out, and the explorers that spend them. Rooms and explorers come from lesson 3's sim. No DOM.
import { KIND, MEAN, NAMES, avg, f1, room4, explore, settledAt } from '../bandit/sim.js';

export const SEED = 7;
export const KEYS = 100;
export const ROOMS = 100;
export const SPEND = 20;
export const MODES = [['Never', 0], ['1 in 10', 0.1], ['1 in 2', 0.5], ['Always', 1]];

export const ROOM = room4(SEED);
export const GREEDY = explore(ROOM, KEYS, 0, SEED);
export const TENTH = explore(ROOM, KEYS, 0.1, SEED);

const WILD = ROOM.kinds.indexOf('wild'), STEADY = ROOM.kinds.indexOf('steady'), POOR = ROOM.kinds.indexOf('poor');
const HOW = { try: 'a first try', best: 'the best estimate', random: 'a random key' };
export const per = run => (run.gold / KEYS).toFixed(2);

// For each way of choosing random keys, the rooms (seeds 1 to ROOMS) where the explorer ended with the wild chest as its best chest, and its gold per key.
export function hundred() {
  return MODES.map(([name, eps]) => {
    const found = [];
    let gold = 0;
    for (let r = 1; r <= ROOMS; r++) {
      const room = room4(r), run = explore(room, KEYS, eps, r);
      found.push(room.kinds[run.final] === 'wild'); gold += run.gold;
    }
    return { name, eps, found, n: found.filter(Boolean).length, perKey: gold / (ROOMS * KEYS) };
  });
}

export const stats = a => (a.length ? `Opened ${a.length} ${a.length === 1 ? 'time' : 'times'}, estimate ${f1(avg(a))}` : 'Not opened yet');

export function spendTale(seen) {
  const total = seen.flat().reduce((t, x) => t + x, 0), other = SPEND - seen[WILD].length;
  return `You collected ${total} gold. ${SPEND} keys on the best chest pay about ${SPEND * MEAN('wild')} on average. `
    + (other ? `You spent ${other} keys on the other two chests. That was the price of finding out.` : 'You spent no keys on the other two chests, so you never tested them.');
}

export const spendMeans = seen => (seen[WILD].length === SPEND
  ? 'Guessing the best chest right away costs nothing, but a learner cannot count on a guess.'
  : 'Finding out which chest is best took keys that could have gone to the best chest.');

export const keyLine = (k, pick) => `<p>Key ${k}, ${HOW[pick.how]}: the ${NAMES[pick.i]} chest paid ${pick.p}.</p>`;

export const greedyTale = () => `The ${NAMES[STEADY]} chest got ${GREEDY.counts[STEADY]} of the ${KEYS} keys, and the explorer made ${per(GREEDY)} gold per key. The ${NAMES[WILD]} chest paid only ${GREEDY.pays[WILD][0]} on its one try, so the explorer never opened it again. It never learned that this chest pays ${MEAN('wild')} on average.`;

export const kindsTable = () => `<table class="ms-table"><tbody>${NAMES.map((n, i) => { const k = ROOM.kinds[i]; return `<tr><th scope="row">${n}</th><td>The ${k} chest pays ${KIND[k].lo} to ${KIND[k].hi}, ${MEAN(k)} on average.</td></tr>`; }).join('')}</tbody></table>`;

export const tenthTale = () => `At key ${settledAt(TENTH)} the ${NAMES[WILD]} chest became this explorer's best chest, and it stayed the best chest. The explorer made ${per(TENTH)} gold per key. Random keys went to the ${NAMES[POOR]} chest ${TENTH.picks.filter(p => p.how === 'random' && p.i === POOR).length} times. That chest pays only ${MEAN('poor')} on average, so random keys cost gold too.`;

export const tenthMeans = () => `The exploring explorer made ${per(TENTH)} gold per key here, and the greedy one made ${per(GREEDY)}.`;

export const roomsTale = `One room can fool a learner either way. Here are ${ROOMS} rooms for each explorer, with ${KEYS} keys in every room. A filled square is a room where the explorer ended with the wild chest as its best chest.`;

const found = r => `${r.name}: found in ${r.n} of ${ROOMS} rooms, ${r.perKey.toFixed(2)} gold per key`;
export const grid = r => `<div class="ch-grid" role="img" aria-label="${r.n} of ${ROOMS} rooms ended with the wild chest as the best chest">${r.found.map(f => `<i${f ? ' class="ch-on"' : ''}></i>`).join('')}</div>`;

// Scene 4: the Never strip, then the strip for the chosen way and the table of all four.
export function roomsBody(trials, mode) {
  const t = trials[mode];
  return `<p class="ms-key">${found(trials[0])}</p>${grid(trials[0])}<p class="ms-key">Random keys</p>`
    + `<div class="seg ch-choice" role="group" aria-label="Random keys">${trials.map((r, m) => `<button class="btn" type="button" data-m="${m}" aria-pressed="${m === mode}">${r.name}</button>`).join('')}</div>`
    + `<p class="ms-key">${found(t)}</p>${grid(t)}`
    + `<table class="ms-table"><tbody>${trials.map(r => `<tr><th scope="row">${r.name}</th><td>${r.n} of ${ROOMS} rooms, ${r.perKey.toFixed(2)} gold per key</td></tr>`).join('')}</tbody></table>`;
}

// The write-up picture and numbers. writeup.html holds this text as the sim prints it for these seeds.
export const picHtml = () => {
  const t = hundred();
  return `<div class="ch-pic" role="img" aria-label="Four bars of gold per key: ${t.map(r => `${r.name} ${r.perKey.toFixed(2)}`).join(', ')}.">${t.map(r => `<div class="ch-bar"><span>${r.name}</span><i style="width:${r.perKey * 10}%"></i><b>${r.perKey.toFixed(2)}</b></div>`).join('')}<p>Gold per key, averaged over ${ROOMS} rooms of ${KEYS} keys each, for four ways of choosing random keys.</p></div>`;
};

const group = (run, how) => { const x = run.picks.filter(p => p.how === how); return { n: x.length, g: x.reduce((t, p) => t + p.p, 0) }; };
const calc = (caption, run, rows) => `<table class="calc"><caption>${caption}</caption><tbody>${rows.map(([how, text]) => { const g = group(run, how); return `<tr><td>${g.n} keys ${text}</td><td>${g.g}</td></tr>`; }).join('')}</tbody><tfoot><tr><th scope="row">Gold</th><td>${run.gold}</td></tr></tfoot></table><p>Gold per key: ${run.gold} / ${KEYS} = ${per(run)}</p>`;
export const numHtml = () => `<p>Here are the two explorers from the story room, key by key.</p>${calc('Greedy explorer', GREEDY, [['try', 'to try each chest once'], ['best', 'to the best chest so far']])}${calc('One key in ten at random', TENTH, [['try', 'to try each chest once'], ['best', 'to the best chest so far'], ['random', 'to a random chest']])}`;
