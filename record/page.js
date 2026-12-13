// Record page for a lesson's video shots: /record/?lesson=<slug>&w=<px>&h=<px>. The driver loads a shot list through window.__rec.load and steps frames with window.__rec.frame; see docs/internals.md.
import { makeRec } from './rec.js';
import { makeStage } from './stage.js';

const q = new URLSearchParams(location.search);
const w = Number(q.get('w')), h = Number(q.get('h')), lesson = q.get('lesson');
const size = el => { el.width = w; el.height = h; el.style.width = `${w}px`; el.style.height = `${h}px`; };
const stageCanvas = document.getElementById('stage'), hud = document.getElementById('hud');
size(stageCanvas); size(hud);
const ready = makeStage(stageCanvas);
const rec = makeRec({ scene: async (pose, pad) => (await ready)(pose, pad), ctx: hud.getContext('2d') }, w, h, lesson);

window.__rec = {
  load: async shots => { await Promise.all([document.fonts.load('700 40px "Schibsted Grotesk"'), ready]); return rec.load(shots); },
  frame: n => rec.frame(n),
};
