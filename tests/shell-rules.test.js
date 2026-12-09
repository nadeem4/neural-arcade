import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const FILES = ['assets/lesson.css', 'assets/track.css', 'assets/concept.css', 'assets/stage.css', 'assets/stage/loader.css', 'assets/world-map/drawer.css', 'assets/world-map/map.css', 'worlds/temple/map/theme.css', 'worlds/outpost/map/theme.css', 'worlds/outpost/map/screen.css', 'worlds/outpost/outpost.css'];
const src = Object.fromEntries(FILES.map(f => [f, readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')]));

const lineAt = (text, i) => text.slice(0, i).split('\n').length;

// every rule as { file, line, selector, body }, nested @media bodies included
function rules() {
  const out = [];
  for (const [file, text] of Object.entries(src)) {
    const flat = text.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
    for (const m of flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      out.push({ file, line: lineAt(flat, m.index + m[0].indexOf(m[1].trim())), selector: m[1].trim(), body: m[2] });
    }
  }
  return out;
}
const decls = body => body.split(';').map(d => d.trim()).filter(Boolean).map(d => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]);
const where = r => `${r.file}:${r.line} ${r.selector}`;

describe('shell stylesheet rules', () => {
  it('font sizes are 14, 17 or 22 px, or 12 px beside the mono font', () => {
    const bad = [];
    for (const r of rules()) {
      for (const [prop, val] of decls(r.body)) {
        if (prop !== 'font-size' && prop !== 'font') continue;
        if (prop === 'font-size' && /^clamp\(/.test(val)) continue;
        const size = val.match(/(\d*\.?\d+)(px|rem|em)\b/);
        if (!size) continue;
        const px = size[2] === 'px' ? +size[1] : +size[1] * 16;
        const ok = [14, 17, 22].includes(px) || (px === 12 && r.body.includes('var(--mono)'));
        if (!ok) bad.push(`${where(r)}: ${prop}: ${val}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('corner radius is 12px, 999px, 50%, 0 or 6px and under', () => {
    const bad = [];
    for (const r of rules()) {
      for (const [prop, val] of decls(r.body)) {
        if (prop !== 'border-radius') continue;
        const ok = val.split(/\s+/).every(t => t === '0' || t === '50%' || t === '12px' || t === '999px' || (/^\d+px$/.test(t) && parseInt(t) <= 6));
        if (!ok) bad.push(`${where(r)}: ${val}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('the only width breakpoint is min-width 861px or max-width 860px', () => {
    const bad = [];
    for (const [file, text] of Object.entries(src)) {
      for (const m of text.matchAll(/@media\s*([^{]+)\{/g)) {
        if (!/width/.test(m[1])) continue;
        if (!/^\(\s*(min-width:\s*861px|max-width:\s*860px)\s*\)\s*$/.test(m[1].trim())) bad.push(`${file}:${lineAt(text, m.index)} @media ${m[1].trim()}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('every button, link row and summary is at least 44px high', () => {
    const bad = [];
    for (const r of rules()) {
      const last = r.selector.split(',').map(s => s.trim().split(/[\s>+~]+/).pop());
      if (!last.some(c => !c.includes('::') && /^(button|summary)|\.(btn|lrow|b|bp|bq|sbtn)\b/.test(c))) continue;
      for (const [prop, val] of decls(r.body)) {
        const px = val.match(/^(\d+)px$/);
        if ((prop === 'height' || prop === 'min-height') && px && +px[1] < 44) bad.push(`${where(r)}: ${prop}: ${val}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('studio.css text contrast', () => {
  const studio = readFileSync(new URL('../assets/studio.css', import.meta.url), 'utf8');
  const tokens = block => Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
  const light = tokens(studio.match(/:root\s*\{([^}]*)\}/)[1]);
  const dark = { ...light, ...tokens(studio.match(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/)[1]) };
  const resolve = (t, name) => { let v = t[name]; while (v && v.startsWith('var(')) v = t[v.slice(4, -1)]; return v; };
  const lum = hex => {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4));
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const PAIRS = [['--ink', '--bg'], ['--ink', '--surface'], ['--ink-2', '--bg'], ['--ink-2', '--surface'], ['--signal-text', '--bg'], ['--signal-ink', '--signal-fill'], ['--stage-ink', '--stage']];

  for (const [name, t] of [['light', light], ['dark', dark]]) {
    it(`every text and ground pair is at least 4.5 to 1 in ${name}`, () => {
      const bad = PAIRS.map(([fg, bg]) => [fg, bg, ratio(resolve(t, fg), resolve(t, bg))]).filter(p => !(p[2] >= 4.5));
      expect(bad).toEqual([]);
    });
  }
});
