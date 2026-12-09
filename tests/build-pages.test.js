import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { pageHtml, shareTagsHtml, esc, SITE_URL } from '../assets/tracks/shell.js';
import { buildPages } from '../assets/tracks/build.js';
import { flatLessons } from '../assets/tracks/model.js';

const args = { title: 'Neural networks · Neural Arcade', description: 'd', path: 'neural-networks/', depth: 1,
  styles: ['assets/track.css'], siteKey: 'neural-networks', mainHtml: '<h1>x</h1>', scripts: ['assets/track-page.js'], imageAlt: 'a' };

describe('page shell', () => {
  it('writes canonical, share tags, styles and scripts', () => {
    const html = pageHtml(args);
    expect(SITE_URL).toBe('https://arcade.codewithnk.com/');
    expect(html).toContain('<link rel="canonical" href="https://arcade.codewithnk.com/neural-networks/">');
    expect(html).toContain('<meta property="og:image" content="https://arcade.codewithnk.com/assets/share.png">');
    expect(html).toContain('<meta name="twitter:image" content="https://arcade.codewithnk.com/assets/share.png">');
    expect(html).toContain('href="../assets/studio.css"');
    expect(html).toContain('href="../assets/track.css"');
    expect(html).toContain('<script type="module" src="../assets/track-page.js"></script>');
    expect(html).toContain('<header data-site="neural-networks"></header>');
    expect(html).toContain('<footer data-site></footer>');
    expect(html).toContain("localStorage.getItem('na-theme')");
    expect(html.startsWith('<!doctype html>')).toBe(true);
  });
  it('escapes text', () => {
    expect(pageHtml({ ...args, title: 'A "b" <c>' })).toContain('A &quot;b&quot; &lt;c&gt;');
    expect(esc('a&b')).toBe('a&amp;b');
  });
  it('share tags use the page path and image', () => {
    const t = shareTagsHtml({ title: 'T', description: 'D', path: 'x/', image: 'games/x/share.png', imageAlt: 'alt' });
    expect(t).toContain('og:url" content="https://arcade.codewithnk.com/x/"');
    expect(t).toContain('content="https://arcade.codewithnk.com/games/x/share.png"');
    expect(t).toContain('og:image:alt" content="alt"');
  });
  it('leaves ./ scripts alone and prefixes the rest', () => {
    const html = pageHtml({ ...args, depth: 2, scripts: ['./page.js', 'assets/x.js'] });
    expect(html).toContain('<script type="module" src="./page.js"></script>');
    expect(html).toContain('<script type="module" src="../../assets/x.js"></script>');
  });
  it('body and main attributes', () => {
    const html = pageHtml({ ...args, bodyAttrs: 'data-track="x"', mainAttrs: 'id="track" class="wrap"' });
    expect(html).toContain('<body data-track="x">');
    expect(html).toContain('<main id="track" class="wrap">');
  });
});

describe('buildPages', () => {
  const disk = p => new URL('../' + p, import.meta.url);
  const files = { read: p => (existsSync(disk(p)) ? readFileSync(disk(p), 'utf8') : null), exists: p => existsSync(disk(p)) };
  const out = buildPages({ files });
  it('emits the three track pages and a page for every live lesson', () => {
    const live = flatLessons().filter(l => l.status === 'live').map(l => l.id);
    expect(Object.keys(out).filter(p => p.startsWith('concepts/')).map(p => p.split('/')[1]).sort()).toEqual([...live].sort());
    expect(Object.keys(out).filter(p => !p.startsWith('concepts/'))).toEqual(['neural-networks/index.html', 'reinforcement-learning/index.html', 'physical-ai/index.html']);
    expect(out['physical-ai/index.html']).toContain('<title>Physical AI · Neural Arcade</title>');
    expect(out['reinforcement-learning/index.html']).toContain('data-track="reinforcement-learning"');
  });
  it('colours the Python in a write-up when the page is built', () => {
    const w = '<section id="writeup"><pre class="code"><code>for x in (1, 2): print(x)</code></pre></section>';
    const html = buildPages({ files: { read: () => w, exists: () => false } })['concepts/policy/index.html'];
    expect(html).toContain('<span class="tk">for</span> x <span class="tk">in</span> (<span class="tn">1</span>');  });
  it('share image is the lesson own file when it exists', () => {
    const own = buildPages({ files: { read: () => '<section id="writeup"></section>', exists: p => p === 'concepts/loop/share.png' } });
    expect(own['concepts/loop/index.html']).toContain('content="https://arcade.codewithnk.com/concepts/loop/share.png"');
  });
  it('whole-game lesson pages: banner shell, no game CSS, own or game share image', () => {
    expect(out['concepts/pid/index.html']).toContain('<title>Lesson 4: PID control · Neural Arcade</title>');
    expect(out['concepts/pid/index.html']).toContain('concepts/pid/share.png');
    expect(out['concepts/pid/index.html']).toContain('src="./page.js"');
    expect(out['concepts/learning-by-selection/index.html']).toContain('games/racer/share.png');
    expect(out['concepts/learning-from-examples/index.html']).toContain('games/teach/share.png');
    for (const id of ['pid', 'learning-from-examples', 'learning-by-selection']) {
      const html = out[`concepts/${id}/index.html`];
      expect(html, id).toContain('src="../../assets/lesson-page.js"');
      expect(html, id).toContain('href="../../assets/lesson.css"');
      expect(html, id).not.toContain('game.css');
      expect(html, id).not.toContain('id="levelRoot"');
    }
    expect(out['concepts/learning-by-selection/index.html']).not.toContain('src="./page.js"');
  });
  it('writes no page for a soon lesson', () => {
    for (const soon of flatLessons().filter(l => l.status === 'soon').map(l => l.id)) expect(out).not.toHaveProperty(`concepts/${soon}/index.html`);
  });
  it('committed files match the config (run npm run pages)', () => {
    for (const [path, html] of Object.entries(out)) {
      const disk = readFileSync(new URL('../' + path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
      expect(disk, path).toBe(html);
    }
  });
  it('writes no page for any soon lesson', () => {
    const soon = flatLessons().filter(l => l.status === 'soon').map(l => l.id);
    for (const path of Object.keys(out)) for (const id of soon) expect(path).not.toContain(`concepts/${id}/`);
  });
});

describe('a lesson on the temple stage', () => {
  const stage = '<div class="st-root" data-stage="temple"></div>';
  const build = html => buildPages({ files: { read: p => (p.endsWith('/stage.html') ? html : null), exists: () => false } })['concepts/state/index.html'];
  it('puts the loader in each lesson, naming its room and lesson', () => {
    const rooms = [[1, 2, 'The corridor'], [3, 4, 'The chest room'], [5, 8, 'The tiled chamber'], [9, 12, 'The great hall'], [13, 17, 'The hall without the rulebook'], [18, 19, 'The cavern'], [20, 22, 'The arrow chamber'], [23, 24, 'The map room'], [25, 25, 'The mosaic room'], [26, 26, 'The stairs out']];
    const pages = buildPages({ files: { read: p => (p.endsWith('/stage.html') ? stage : null), exists: () => false } });
    const lessons = flatLessons().filter(l => l.status === 'live' && l.trackId === 'reinforcement-learning');
    expect(lessons).toHaveLength(26);
    for (const l of lessons) {
      const at = rooms.findIndex(([x, y]) => l.n >= x && l.n <= y), html = pages[`concepts/${l.id}/index.html`];
      expect(html, `lesson ${l.n}`).toContain(`<div class="st-box${l.n === 26 ? ' st-tall' : ''} st-wait" data-st="box"`);
      expect(html, `lesson ${l.n}`).toContain(`<p class="st-ld-k">Lesson ${l.n}</p><h2>${rooms[at][2]}</h2><p class="st-ld-sub">${l.title}</p>`);
      expect(html.match(/<li class="st-here" aria-current="step">/g), `lesson ${l.n}`).toHaveLength(1);
      expect(html.split('<li class="st-past">').length - 1, `lesson ${l.n}`).toBe(at);
      expect(html, `lesson ${l.n}`).toContain('<header data-site="reinforcement-learning"><');
    }
  });
  it('links stage.css, and a lesson with another stage does not', () => {
    expect(build(stage)).toContain('assets/stage.css');
    expect(build('<div class="own-stage"></div>')).not.toContain('assets/stage.css');
  });
});

describe('a lesson on the outpost stage', () => {
  const stage = '<div class="st-root" data-stage="outpost"></div>';
  const page = buildPages({ files: { read: p => (p.endsWith('/stage.html') ? stage : null), exists: () => false } })['concepts/body-in-the-world/index.html'];
  it('links outpost.css and stage.css, carries the import map and the outpost trail and loader words', () => {
    expect(page).toContain('worlds/outpost/outpost.css');
    expect(page).toContain('assets/stage.css');
    expect(page).toContain('"three/addons/"');
    expect(page).toContain('Where this lesson is in the outpost');
    expect(page).toContain('<li class="st-here" aria-current="step"><span>The drop pad</span>');
    expect(page).toContain('<p class="st-ld-say">Unpacking the crate.</p>');
    expect(page).not.toContain('worlds/temple');
  });
});

describe('write-up code blocks', () => {
  it('hold plain Python, never hand-written spans the highlighter would colour again', () => {
    const bad = readdirSync(new URL('../concepts/', import.meta.url))
      .filter(id => existsSync(new URL(`../concepts/${id}/writeup.html`, import.meta.url)))
      .filter(id => {
        const w = readFileSync(new URL(`../concepts/${id}/writeup.html`, import.meta.url), 'utf8');
        return (w.match(/<pre class="code">[\s\S]*?<\/pre>/g) || []).some(b => b.includes('<span'));
      });
    expect(bad).toEqual([]);
  });
});
