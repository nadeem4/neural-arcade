// window.__rec for the record page: load(shots) and frame(n). Everything drawn is a function of the shot list and n, so the same list always gives the same frames.
import { LESSONS, SHOTS } from './shots.js';
import { layout, clear, drawCaption } from './draw.js';

const HOLD = 0.85;

export function shotIds(lesson) {
  const ids = LESSONS[lesson];
  if (!ids) throw new Error(`unknown lesson "${lesson}"; valid lessons: ${Object.keys(LESSONS).join(', ')}`);
  return ids;
}

export function makeRec(ctx, w, h, lesson) {
  const ids = shotIds(lesson);
  let list = [], total = 0;
  return {
    async load(shots) {
      let at = 0;
      list = shots.map(s => {
        if (!ids.includes(s.id)) throw new Error(`unknown shot "${s.id}" for lesson "${lesson}"; valid shots: ${ids.join(', ')}`);
        if (!Number.isInteger(s.frames) || s.frames < 1) throw new Error(`shot "${s.id}" needs frames, a whole number of 1 or more`);
        SHOTS[s.id].check(s.args ?? {});
        const shot = { ...s, args: s.args ?? {}, start: at };
        at += s.frames;
        return shot;
      });
      total = at;
      return total;
    },
    async frame(n) {
      if (!Number.isInteger(n) || n < 0 || n >= total) throw new Error(`frame ${n} is outside 0 to ${total - 1}`);
      const shot = list.findLast(s => s.start <= n), def = SHOTS[shot.id], t = Math.min(1, (n - shot.start) / shot.frames / HOLD);
      const L = layout(w, h, def.ring);
      clear(ctx, w, h);
      def.draw(ctx, L, t, shot.args);
      drawCaption(ctx, L, shot.caption);
    },
  };
}
