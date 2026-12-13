// Record page for a lesson's video shots: /record/?lesson=<slug>&w=<px>&h=<px>. The driver loads a shot list through window.__rec.load and steps frames with window.__rec.frame; see docs/internals.md.
import { makeRec } from './rec.js';

const q = new URLSearchParams(location.search);
const w = Number(q.get('w')), h = Number(q.get('h')), lesson = q.get('lesson');
const canvas = document.getElementById('rec');
canvas.width = w; canvas.height = h; canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
const rec = makeRec(canvas.getContext('2d'), w, h, lesson);

window.__rec = {
  load: async shots => { await document.fonts.load('700 40px "Schibsted Grotesk"'); return rec.load(shots); },
  frame: n => rec.frame(n),
};
