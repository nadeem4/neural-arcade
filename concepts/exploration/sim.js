// Lesson 4: the same chests, with keys that run out, and the explorers that spend them. Rooms and explorers come from lesson 3's sim. No DOM.
import { MEAN, NAMES, avg, room4, explore, settledAt } from '../bandit/sim.js';

export const SEED = 7;
export const KEYS = 100;
export const ROOMS = 100;
export const SPEND = 20;
export const MODES = [['Never', 0], ['1 in 10', 0.1], ['1 in 2', 0.5], ['Always', 1]];

export const ROOM = room4(SEED);
export const GREEDY = explore(ROOM, KEYS, 0, SEED);
export const TENTH = explore(ROOM, KEYS, 0.1, SEED);

const WILD = ROOM.kinds.indexOf('wild');
const POOR = ROOM.kinds.indexOf('poor');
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

export const gold = tape => tape.reduce((t, p) => t + p.p, 0);

// How a learner's key counts: it exploits when its estimate is the highest one it has.
export const howOf = (seen, i) => { const est = seen.map(a => (a.length ? avg(a) : -1)); return est[i] >= 0 && est[i] === Math.max(...est) ? 'best' : 'explore'; };

export function spendTask(seen, left) {
  const est = seen.map(a => (a.length ? avg(a) : -1)), top = Math.max(...est);
  return top < 0 ? `You have ${SPEND} keys. Collect as much gold as you can. Tap a chest card that shows a key, or press Watch instead.`
    : `The ${NAMES[est.indexOf(top)]} chest looks best so far. You have ${left} keys left. Open it again to exploit, or open another chest to explore.`;
}

export function spendTale(seen, order, byMe) {
  const n = seen[WILD].length, who = byMe ? ['You collected', 'you gave it', 'You', 'you'] : ['The explorer spent your keys and collected', 'it got', 'The explorer', 'it'];
  const tail = n === SPEND ? `${who[2]} never opened the other two chests, so ${who[3]} could not know it was the best. That was a lucky guess.`
    : n === 0 ? `${who[2]} never opened it, so ${who[3]} never found out what it pays.`
    : avg(seen[WILD]) < Math.max(...seen.map(a => (a.length ? avg(a) : 0))) ? 'Its payouts on those keys were low, so it looked worse than it is. That is early luck.'
    : `${SPEND - n} keys went to the other two chests. That was the price of finding out.`;
  const ex = order.filter(k => k.how !== 'best').length;
  return `${who[0]} ${gold(order)} gold. ${who[2]} spent ${SPEND - ex} keys exploiting and ${ex} exploring. The ${NAMES[WILD]} chest was the best one in this room. It pays ${MEAN('wild')} on average, and ${who[1]} ${n || 'none'} of the ${SPEND} keys. ${tail}`;
}

export const spendMeans = 'Opening the chest that looks best so far is exploiting. Opening a chest that looks worse, to learn more about it, is exploring.';

export const greedyTask = `This explorer opens each chest once. After that it always opens the chest with the highest estimate. Press Watch ${KEYS} keys to see how it spends them.`;
export const tenthTask = `This is the same room, and each chest pays the same amounts in the same order as before. Before each key, this explorer has a one in ten chance of opening a random chest instead of the one that looks best. Press Watch ${KEYS} keys to see how it spends them.`;
export const labTask = `One explorer can be lucky or unlucky. So ${ROOMS} explorers now try the same thing, each with ${KEYS} keys and three chests like these. Choose how often they explore, and try every answer.`;

export const keyLine = (k, pick) => `Key ${k}, ${HOW[pick.how]}: the ${NAMES[pick.i]} chest paid ${pick.p}.`;

export function greedyTale() {
  const top = GREEDY.counts.indexOf(Math.max(...GREEDY.counts));
  return `The ${NAMES[top]} chest got ${GREEDY.counts[top]} of the ${KEYS} keys. The ${NAMES[WILD]} chest paid only ${GREEDY.pays[WILD][0]} on its one try, so the explorer never opened it again. Always opening the ${NAMES[WILD]} chest would make about ${MEAN('wild')} gold per key.`;
}
export const greedyEq = () => `${GREEDY.gold} gold / ${KEYS} keys = ${per(GREEDY)}`;
export const greedyMeans = 'It explored for three keys and then only exploited. One unlucky first payout kept the best chest shut for good.';

export function tenthTale() {
  const rnd = TENTH.picks.filter(p => p.how === 'random'), lost = rnd.filter(p => p.i === POOR).length;
  return `At key ${settledAt(TENTH)} the ${NAMES[WILD]} chest took the highest estimate, and it stayed there. In this room ${rnd.length} keys were random, and ${lost} of them went to the ${NAMES[POOR]} chest, which pays only ${MEAN(ROOM.kinds[POOR])} on average. Those keys cost gold.`;
}
export const tenthEq = () => `${TENTH.gold} gold / ${KEYS} keys = ${per(TENTH)}`;
export const tenthMeans = () => `A little exploring found the best chest, and the keys it cost were paid back. The greedy explorer made only ${per(GREEDY)} gold per key.`;

export const labQuestion = 'How often should an explorer spend a key exploring?';
export const labFound = t => `Each square is one explorer. It is gold if that explorer ended its ${KEYS} keys with its highest estimate on the best chest. ${t.n} of the ${ROOMS} explorers did${t.n < ROOMS ? `, and the other ${ROOMS - t.n} ended on a worse chest` : ''}.`;
export const labNote = `Each bar is the gold per key, averaged over the ${ROOMS} explorers. The best chest pays ${MEAN('wild')} gold per key on average.`;
export const labMeans = 'With too little exploring, early luck can trap the explorer on a worse chest. With too much exploring, it wastes keys on chests it already knows are poor.';

// The line above the key squares: whose keys they are, what a colour and a dot mean.
export const keysCaption = mine => `${mine ? `Your ${SPEND} keys, in the order you use them.` : `The explorer's ${KEYS} keys, in the order it used them.`} Each square takes the colour of the chest it opened, and a dark dot marks a key spent exploring.`;

// The write-up picture and numbers; writeup.html holds this text as the sim prints it for these seeds.
export const picHtml = () => {
  const t = hundred();
  return `<div class="ch-pic" role="img" aria-label="Four bars of gold per key: ${t.map(r => `${r.name} ${r.perKey.toFixed(2)}`).join(', ')}.">${t.map(r => `<div class="ch-bar"><span>${r.name}</span><i style="width:${(r.perKey / MEAN('wild') * 100).toFixed(1)}%"></i><b>${r.perKey.toFixed(2)}</b></div>`).join('')}<p>Gold per key, averaged over ${ROOMS} explorers with ${KEYS} keys each, for four answers to how often to explore.</p></div>`;
};

const calc = (caption, run, rows) => `<table class="calc"><caption>${caption}</caption><tbody>${rows.map(([how, text]) => {
  const x = run.picks.filter(p => p.how === how);
  return x.length ? `<tr><td>${x.length} keys ${text}</td><td>${gold(x)}</td></tr>` : '';
}).join('')}</tbody><tfoot><tr><th scope="row">Gold from ${KEYS} keys</th><td>${run.gold}</td></tr><tr><th scope="row">Gold per key</th><td>${per(run)}</td></tr></tfoot></table>`;
const ROWS = [['try', 'exploring, to try each chest once'], ['best', 'exploiting the chest that looks best'], ['random', 'exploring a random chest']];
export const numHtml = () => `<p>Here are the two explorers from the room above, key by key. Each one had ${KEYS} keys.</p>${calc('Greedy explorer', GREEDY, ROWS)}${calc('Explorer with one random key in ten', TENTH, ROWS)}`;
