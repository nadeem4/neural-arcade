// Lesson 1 on the outpost stage: keep the robot upright by hand, see why it is hard, then watch a controller do it.
import { mount, sec, count, deg, DT, FELL, PAD } from '../../worlds/outpost/index.js';
import { sheetTable } from '../../assets/stage/stage.js';
import { HAND, STARTS, WORDS, person, controller, doublingTime, fellFloat } from './sim.js';

mount(document.querySelector('.st-root'), kit => {
  let sim, doubling = 0, sc = 0, phase = 'ready', t = 0, wait = 0, n = 0, ctl = controller(), p = null;
  let tries = 0, best = 0, bestPresses = 0, presses = 0, auto = false, watched = false, pushes = 0, upright = 0, maxLean = 0, paint = () => {};
  const reset = th => { kit.reset(sim, th, 0, sc !== 2); t = 0; presses = 0; p = auto ? person(tries % 3) : null; };
  const startLean = () => (auto ? STARTS[tries % 3] : tries % 2 ? -.02 : .02);
  const fell = () => {
    const { s } = sim;
    phase = 'fell'; wait = 1.3; tries++;
    if (t > best) { best = t; bestPresses = presses; }
    kit.float(fellFloat(t, Math.abs(s.x) >= PAD));
    paint();
  };
  kit.onHold = d => { if (sc === 1 && !auto && d && phase === 'run') presses++; };

  return {
    alt: WORDS.alt,
    ready() {
      sim = kit.makeSim(); kit.show(sim);
      doubling = doublingTime(sim);
      sim.reset(.03);
    },
    tick() {
      const { s } = sim;
      kit.speed = sc === 2 ? .3 : 1; kit.glow = sc >= 3;
      if (sc === 1) {
        if (phase === 'ready') {
          if (auto) { wait += DT; if (wait > .7) phase = 'run'; } else if (kit.held) { phase = 'run'; presses = 1; }
          return;
        }
        if (phase === 'run') {
          if (auto) { kit.F = p.step(s); presses = p.presses; } else kit.F = kit.held * HAND;
          sim.tick(kit.F); t += DT;
          if (Math.abs(s.th) > FELL || Math.abs(s.x) >= PAD) fell();
        } else {
          kit.F = 0; sim.tick(0);
          wait -= DT;
          if (wait <= 0 && (!auto || tries < 3)) { phase = 'ready'; wait = 0; reset(startLean()); }
        }
      } else if (sc === 0 || sc === 2) {
        sim.tick(0);
        if (Math.abs(s.th) < 1.4) { t += DT; wait = sc ? .8 : 1.6; } else { wait -= DT; if (wait <= 0) reset(sc ? .02 : (n++ % 2 ? -.03 : .03)); }
      } else {
        kit.F = ctl(s);
        sim.tick(kit.F); upright += DT; maxLean = Math.max(maxLean, Math.abs(s.th));
        if (Math.abs(s.th) > FELL) { reset(.03); upright = 0; }
      }
    },
    chips: () => (sc === 1 ? [`Try ${tries + (phase === 'fell' ? 0 : 1)}: <span${phase === 'fell' ? ' class="st-neg"' : ''}>${sec(t)} s</span>`, `Best <span class="st-pos">${sec(best)} s</span>`]
      : sc === 2 ? [`Lean <span${Math.abs(sim.s.th) > FELL ? ' class="st-neg"' : ''}>${count(Math.min(90, deg(sim.s.th)), 'degree')}</span>`, 'Motor off']
        : sc >= 3 ? [`Upright <span class="st-pos">${sec(upright)} s</span>`, `Lean ${count(deg(sim.s.th), 'degree')}`] : ['', '']),
    build({ view, btn, paint: repaint }) {
      paint = repaint;
      return {
        place: 0,
        OPEN: { ...WORDS.open, sync() { sc = 0; phase = 'run'; reset(.03); } },
        STEPS: [
          { title: WORDS.handTitle,
            task: () => WORDS.handTask(auto),
            controls: () => (auto ? '' : kit.padHtml),
            done: () => tries >= 3 || best >= 5,
            tale: () => (watched ? WORDS.watchedTale(best) : WORDS.handTale(best, bestPresses)),
            means: WORDS.handMeans,
            next: WORDS.handNext,
            sync() { sc = 1; phase = 'ready'; wait = 0; reset(startLean()); } },
          { title: WORDS.fallTitle,
            tale: () => WORDS.fallTale(doubling),
            extra: WORDS.fallExtra,
            means: WORDS.fallMeans,
            next: WORDS.fallNext,
            sync() { sc = 2; phase = 'run'; wait = .8; reset(.02); } },
          { title: WORDS.controlTitle,
            task: WORDS.controlTask,
            controls: () => btn('Push it', 'push'),
            keys: { ' ': 'push' },
            async act() { sim.push(pushes % 2 ? -1 : 1); pushes++; kit.float(WORDS.pushed); await view.wait(1700); },
            done: () => pushes >= 2,
            tale: () => WORDS.pushTale(maxLean),
            means: WORDS.controlMeans,
            next: WORDS.controlNext,
            sync() { sc = 3; upright = 0; maxLean = 0; ctl = controller(); reset(.06); } },
          { title: WORDS.endTitle,
            tale: WORDS.endTale,
            extra: () => sheetTable(['', 'Stayed up', 'How'], WORDS.endRows(best, bestPresses, watched), 1),
            means: WORDS.endMeans,
            sync() { sc = 4; if (Math.abs(sim.s.th) > .5) reset(.03); } },
        ],
        reset() { tries = best = bestPresses = pushes = 0; watched = auto = false; },
        auto: { 1: async () => { auto = watched = true; tries = best = 0; phase = 'ready'; wait = 0; reset(startLean()); paint(); while (tries < 3) await view.wait(100); auto = false; } },
      };
    },
  };
});
