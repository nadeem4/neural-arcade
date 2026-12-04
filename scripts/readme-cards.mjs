// Draws the README's hero, game cards and track cards into assets/readme/ with headless Chrome.
// Run: node scripts/readme-cards.mjs   (set CHROME to the browser binary if it is not in the default place)
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GAMES } from '../assets/games.js';
import { TRACKS } from '../assets/tracks/index.js';
import { tracksOfGame } from '../assets/tracks/model.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = join(root, 'assets/readme');
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url = p => pathToFileURL(join(root, p)).href;
const firstSentence = s => s.slice(0, s.indexOf('.') + 1);

const css = `
@font-face { font-family: G; font-weight: 400 900; src: url("${url('assets/fonts/schibsted-grotesk-latin-wght-normal.woff2')}"); }
@font-face { font-family: M; font-weight: 500; src: url("${url('assets/fonts/jetbrains-mono-latin-500-normal.woff2')}"); }
* { box-sizing: border-box; margin: 0; }
html, body { background: transparent; }
body { font: 15px/1.45 G, sans-serif; color: #ECEFF3; -webkit-font-smoothing: antialiased; }
.card { background: #12161C; border: 1px solid #2A323D; border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; }
.shot { width: 100%; height: 205px; object-fit: cover; display: block; border-bottom: 1px solid #2A323D; }
.in { padding: 16px 18px 18px; display: flex; flex-direction: column; flex: 1; }
.tag { font: 500 10.5px M, monospace; letter-spacing: .08em; text-transform: uppercase; color: #FF5A1F; }
h2 { font-size: 23px; font-weight: 800; letter-spacing: -.025em; line-height: 1.15; margin: 6px 0 8px; }
p { color: #A0A9B4; }
.foot { margin-top: auto; display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; }
.pill { background: #FF5A1F; color: #fff; font-weight: 700; font-size: 14px; padding: 7px 16px; border-radius: 999px; white-space: nowrap; }
.dim { font: 500 10.5px/1.4 M, monospace; color: #7D8794; text-align: right; }
.hero { padding: 54px 56px; flex-direction: row; align-items: center; gap: 48px; }
.hero h1 { font-size: 58px; font-weight: 800; letter-spacing: -.04em; line-height: 1; margin: 18px 0; }
.hero h1 b { color: #FF5A1F; font-weight: 800; }
.hero p { font-size: 19px; max-width: 30ch; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: 500px; flex: none; }
.grid img { width: 100%; height: 150px; object-fit: cover; border-radius: 10px; border: 1px solid #2A323D; display: block; }
`;

const gameCard = g => `<div class="card"><img class="shot" src="${url(g.shot)}"><div class="in">
<div class="tag">${tracksOfGame(g.id, TRACKS).map(t => t.title).join(' · ')}</div>
<h2>${g.title}</h2><p>${firstSentence(g.lesson)}</p>
<div class="foot"><span class="pill">Play</span><span class="dim">${g.learnsBy}</span></div></div></div>`;

const trackCard = (t, i) => `<div class="card"><div class="in">
<div class="tag">Track ${i + 1}</div>
<h2>${t.title}</h2><p>${t.blurb}</p>
<div class="foot"><span class="pill">Start</span><span class="dim">${GAMES.filter(g => tracksOfGame(g.id, TRACKS).includes(t)).map(g => g.title).join('<br>')}</span></div></div></div>`;

const hero = `<div class="card hero"><div><div class="tag">Neural Arcade</div>
<h1>Tiny neural networks <b>learn</b> in front of you.</h1>
<p>Small browser games. Each one teaches one machine learning idea.</p></div>
<div class="grid">${['maze', 'city', 'runner', 'balance'].map(id => `<img src="${url(`games/${id}/shot.jpg`)}">`).join('')}</div></div>`;

const cards = [
  ['hero', hero, 1200, 440],
  ...GAMES.map(g => [`game-${g.id}`, gameCard(g), 360, 420]),
  ...TRACKS.map((t, i) => [`track-${t.id}`, trackCard(t, i), 360, 230]),
];

mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'readme-cards-'));
for (const [name, html, w, h] of cards) {
  const page = join(tmp, `${name}.html`);
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>${css} .card { width: ${w}px; height: ${h}px; }</style>${html}`);
  execFileSync(chrome, ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', '--default-background-color=00000000',
    '--force-device-scale-factor=2', `--window-size=${w},${h}`, `--screenshot=${join(out, `${name}.png`)}`, pathToFileURL(page).href], { stdio: 'ignore' });
  console.log(`assets/readme/${name}.png`);
}
