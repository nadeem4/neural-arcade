// window.__rec for the record page: load(shots) and frame(n). The scene a frame shows and the overlay over it are functions of the shot list and n, so the same list always gives the same frames.
import { LESSONS, SHOTS } from './shots.js';
import { layout, drawHud, drawCaption } from './draw.js';

const HOLD = 0.85;

export function shotIds(lesson) {
  const ids = LESSONS[lesson];
  if (!ids) throw new Error(`unknown lesson "${lesson}"; valid lessons: ${Object.keys(LESSONS).join(', ')}`);
  return ids;
}

// out.scene(pose, pad) puts the real temple stage in the pose and resolves once it is drawn; out.ctx is the 2D overlay canvas laid over the stage.
export function makeRec(out, w, h, lesson) {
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
      const L = layout(w, h, def.ring), { scene, hud } = def.pose(t, shot.args);
      await out.scene(scene.kind === 'lesson' ? { ...scene, turn: L.turn } : scene, L.pad);
      out.ctx.clearRect(0, 0, w, h);
      drawHud(out.ctx, L, hud);
      drawCaption(out.ctx, L, shot.caption);
    },
  };
}
