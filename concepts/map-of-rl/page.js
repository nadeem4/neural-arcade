// Lesson 26 on the temple stage: three scenes on the stairs out, where three switches sort every method of the track into a room. The rooms, the problems and every printed line live in ./sim.js.
import { mount } from '../../worlds/temple/index.js';
import { seg } from '../../assets/stage/stage.js';
import * as M from './sim.js';

mount(document.querySelector('[data-stage="temple"]'), ({ view, chips, btn }) => {
  let sw, touched, cur, seen, read, opened;
  const reset = () => { sw = M.START_SW; touched = new Set(); cur = -1; seen = new Set(); read = ''; opened = new Set(); };
  reset();

  const switches = () => M.SW.map((s, i) => `<div class="st-qs"><p>${s.q}</p>${seg(s.q, s.a.map((a, j) => btn(a, `s${i}${j}`, { on: sw[i] === s.v[j] })).join(''))}</div>`).join('');
  const flip = a => { sw = M.flipped(sw, +a[1], +a[2]); touched.add(+a[1]); };
  const matched = () => cur >= 0 && M.fits(M.PROBLEMS[cur], sw);
  const problems = () => `<div class="st-probs">${M.PROBLEMS.map((p, i) => btn(`${seen.has(i) ? '✓ ' : ''}${p.name}`, `p${i}`, { on: cur === i })).join('')}</div>`;
  const problemLive = () => {
    if (cur < 0) return `${problems()}<p>No problem is picked yet.</p>`;
    const p = M.PROBLEMS[cur];
    return `${problems()}<p><b>${p.name}.</b> ${p.facts}</p><p>${matched() ? `${M.lights(sw)} ${p.why}` : 'The switches do not match this problem yet.'}</p>`;
  };
  const walkLive = () => `<p>${!read ? 'Nothing is open yet.' : read[0] === 'e' ? M.doorLine(+read[1]) : M.lessonLine(+read.slice(1))}</p>`;
  const lit = () => M.litLessons(sw).length;

  const STEPS = [{
    title: 'Three switches',
    task: 'Each question has a switch. Press an answer for every question at least once, and watch which rooms light up.',
    controls: switches,
    act: a => { flip(a); STEPS[0].sync(); },
    live: () => `<p>${M.WHY[sw]}</p>`,
    done: () => touched.size === 3,
    tale: () => M.lights(sw),
    extra: () => STEPS[0].live(),
    means: 'The rooms are not a ladder where the last one is the best. Each one answers the three questions differently.',
    next: 'Press <b>Next</b>, pick one of five problems, then set the three switches to match it. Does every problem fit a room of the temple?',
    sync() { view.set(M.mapCards({ sw })); chips('The three questions', `${lit()} lit`); },
  }, {
    title: 'Place five problems in rooms',
    task: 'Here are five problems you have not seen. Pick one, then set the switches to match it.',
    controls: () => (cur < 0 ? '' : switches()),
    act: a => { if (a[0] === 'p') cur = +a[1]; else flip(a); if (matched()) seen.add(cur); STEPS[1].sync(); },
    live: problemLive,
    done: () => seen.size === M.PROBLEMS.length,
    tale: () => 'Four problems landed in a room. The taxi that must never crash landed past the edge of the map.',
    extra: () => STEPS[1].live(),
    means: 'The three questions pick the room. Inside a room, more than one method can work.',
    next: 'Press <b>Next</b>, then tap any lesson and open the three doors out of the temple. What lies past the edge of the map?',
    sync() { view.set(M.mapCards({ sw, dark: cur < 0 || M.isDark(M.PROBLEMS[cur], sw) })); chips('Five problems', `${seen.size} of ${M.PROBLEMS.length} placed`); },
  }, {
    title: 'Look back over the whole temple',
    task: 'Every room is lit now. Tap any lesson to read what it taught you. Then open the three doors that lead out of the temple.',
    controls: () => '',
    tap: a => { read = a; if (a[0] === 'e') opened.add(+a[1]); STEPS[2].sync(); },
    live: walkLive,
    done: () => opened.size === M.EDGES.length,
    tale: () => 'The taxi that must never crash would go through the first two doors: copy recorded drivers, or learn from a log of old trips.',
    extra: walkLive,
    means: 'Every method in the temple answers the same three questions, and three doors lead to the methods past its edges.',
    sync() { view.set(M.mapCards({ all: true, tap: true, pressed: read })); chips('Every room is lit', `${opened.size} of ${M.EDGES.length} doors`); },
  }];

  return {
    place: 9,
    STEPS,
    reset,
    auto: {
      1: () => { [0, 1, 2].forEach(i => flip(`s${i}0`)); STEPS[0].sync(); },
      2: () => { M.PROBLEMS.forEach((p, i) => { cur = i; sw = M.SETTINGS.find(s => M.fits(p, s)); seen.add(i); }); STEPS[1].sync(); },
      3: () => { M.EDGES.forEach((_, i) => opened.add(i)); read = 'e0'; STEPS[2].sync(); },
    },
    OPEN: {
      story: 'The stairs out of the temple',
      title: 'The whole temple on one map',
      body: 'These are the stairs out of the temple. The explorer carries one warning from lesson 25: it does what the gold says. From the top of the stairs you can see every room you walked through. Each room holds a few methods, and three questions tell you which room a problem belongs in.',
      rules: [['ask', 'Three switches stand for the three questions.'], ['star', 'A room lights up when one of its methods fits the answers.'], ['door', 'The first rooms hold the ideas every method uses, so they are always lit.']],
      sync: () => { view.reset(); chips('', ''); },
    },
  };
}, 'stairs');
