import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { GAMES } from '../assets/games.js';
import { buildPages } from '../assets/tracks/build.js';
import { flatLessons } from '../assets/tracks/model.js';

const SITE = 'https://arcade.codewithnk.com/';
const root = new URL('../', import.meta.url);
// the generated pages: every live lesson and the three track pages
const generated = Object.keys(buildPages({ files: { read: f => (existsSync(new URL(f, root)) ? readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n') : null), exists: f => existsSync(new URL(f, root)) } }));
// the one share image each generated page must use
const PINNED = {
  'concepts/body-in-the-world/index.html': 'games/balance/share.png',
  'concepts/open-loop/index.html': 'games/balance/share.png',
  'concepts/feedback/index.html': 'games/balance/share.png',
  'concepts/pid/index.html': 'games/balance/share.png',
  'concepts/real-motors/index.html': 'games/balance/share.png',
  'concepts/sensor-fusion/index.html': 'games/balance/share.png',
  'concepts/kalman-filter/index.html': 'games/balance/share.png',
  'concepts/localization/index.html': 'games/balance/share.png',
  'concepts/path-planning/index.html': 'games/balance/share.png',
  'concepts/path-following/index.html': 'games/balance/share.png',
  'concepts/arm-kinematics/index.html': 'games/balance/share.png',
  'concepts/behaviour-cloning/index.html': 'games/balance/share.png',
  'concepts/compounding-error/index.html': 'games/balance/share.png',
  'concepts/multimodal-actions/index.html': 'games/balance/share.png',
  'concepts/physics-step/index.html': 'games/balance/share.png',
  'concepts/contact/index.html': 'games/balance/share.png',
  'concepts/environment/index.html': 'games/balance/share.png',
  'concepts/continuous-actions/index.html': 'games/balance/share.png',
  'concepts/reward-for-a-body/index.html': 'games/balance/share.png',
  'concepts/observations/index.html': 'games/balance/share.png',
  'concepts/parallel-training/index.html': 'games/balance/share.png',
  'concepts/reality-gap/index.html': 'games/balance/share.png',
  'concepts/domain-randomization/index.html': 'games/balance/share.png',
  'concepts/system-identification/index.html': 'games/balance/share.png',
  'concepts/teacher-student/index.html': 'games/balance/share.png',
  'concepts/ready-to-ship/index.html': 'games/balance/share.png',
  'concepts/camera-to-action/index.html': 'games/balance/share.png',
  'concepts/vision-language-action/index.html': 'games/balance/share.png',
  'concepts/map-of-physical-ai/index.html': 'games/balance/share.png',
  'concepts/reward-design/index.html': 'concepts/reward-design/share.png',
  'concepts/learning-from-examples/index.html': 'games/teach/share.png',
  'concepts/learning-by-selection/index.html': 'games/racer/share.png',
  'concepts/learning-by-reward/index.html': 'games/maze/share.png',
  'concepts/loop/index.html': 'games/maze/share.png',
  'concepts/state/index.html': 'games/maze/share.png',
  'concepts/return/index.html': 'games/maze/share.png',
  'concepts/policy/index.html': 'games/maze/share.png',
  'concepts/value/index.html': 'games/maze/share.png',
  'concepts/mdp/index.html': 'games/maze/share.png',
  'concepts/bellman-equation/index.html': 'games/maze/share.png',
  'concepts/value-iteration/index.html': 'games/maze/share.png',
  'concepts/policy-iteration/index.html': 'games/maze/share.png',
  'concepts/monte-carlo/index.html': 'games/maze/share.png',
  'concepts/td-learning/index.html': 'games/maze/share.png',
  'concepts/action-values/index.html': 'games/maze/share.png',
  'concepts/q-learning/index.html': 'games/maze/share.png',
  'concepts/sarsa/index.html': 'games/maze/share.png',
  'concepts/function-approximation/index.html': 'games/maze/share.png',
  'concepts/dqn/index.html': 'games/maze/share.png',
  'concepts/policy-gradient/index.html': 'games/maze/share.png',
  'concepts/actor-critic/index.html': 'games/maze/share.png',
  'concepts/ppo/index.html': 'games/maze/share.png',
  'concepts/model-based/index.html': 'games/maze/share.png',
  'concepts/search/index.html': 'games/maze/share.png',
  'concepts/map-of-rl/index.html': 'games/maze/share.png',
  'concepts/bandit/index.html': 'games/maze/share.png',
  'concepts/exploration/index.html': 'games/maze/share.png',
};
const lessonImages = f => [PINNED[f] ?? 'assets/share.png'];
const GENERATED_PAGES = generated.map(f => [f, lessonImages(f)]);

const pages = [
  ['index.html', ['assets/share.png']],
  ['about/index.html', ['assets/share.png']],

  ...GENERATED_PAGES,
  ['games/index.html', ['assets/share.png']],
  ...GAMES.flatMap(g => {
    // a game with a video uses share.png; one without may use its shot.jpg
    const banners = g.youtube ? [`games/${g.id}/share.png`] : [`games/${g.id}/share.png`, `games/${g.id}/shot.jpg`];
    return [[`${g.path}index.html`, banners], [`${g.writeup}index.html`, banners]];
  }),
];

const attr = (html, tag, key, name) =>
  html.match(new RegExp(`<${tag}[^>]* ${key}="${name}"[^>]*>`))?.[0];
const meta = (html, key, name) => attr(html, 'meta', key, name)?.match(/content="([^"]*)"/)?.[1];

describe('share and SEO tags', () => {
  it('covers every page, including each game and its write-up', () => {
    expect(GENERATED_PAGES.filter(([f]) => f.startsWith('concepts/'))).toHaveLength(57);
    expect(GENERATED_PAGES.filter(([f]) => !f.startsWith('concepts/'))).toHaveLength(3);
    expect(pages.length).toBe(3 + GAMES.length * 2 + GENERATED_PAGES.length);
  });

  for (const [file, allowed] of pages) {
    describe(file, () => {
      // only the static <head> counts: crawlers read it without running JS
      const html = readFileSync(new URL(file, root), 'utf8').split('</head>')[0];
      const url = SITE + file.replace(/index\.html$/, '');
      const desc = meta(html, 'name', 'description');

      it('has a canonical link and og:url that match', () => {
        expect(attr(html, 'link', 'rel', 'canonical')).toContain(`href="${url}"`);
        expect(meta(html, 'property', 'og:url')).toBe(url);
      });
      it('has og basics, with og:description equal to the meta description', () => {
        expect(desc).toBeTruthy();
        expect(meta(html, 'property', 'og:type')).toBe('website');
        expect(meta(html, 'property', 'og:site_name')).toBe('Neural Arcade');
        expect(meta(html, 'property', 'og:title')).toBeTruthy();
        expect(meta(html, 'property', 'og:description')).toBe(desc);
      });
      it('has a twitter large-image card', () => {
        expect(meta(html, 'name', 'twitter:card')).toBe('summary_large_image');
        expect(meta(html, 'name', 'twitter:title')).toBe(meta(html, 'property', 'og:title'));
        expect(meta(html, 'name', 'twitter:description')).toBe(desc);
      });
      it('points og:image and twitter:image at an existing banner', () => {
        const img = meta(html, 'property', 'og:image');
        expect(img.startsWith(SITE)).toBe(true);
        expect(meta(html, 'name', 'twitter:image')).toBe(img);
        expect(meta(html, 'property', 'og:image:width')).toBe('1280');
        expect(meta(html, 'property', 'og:image:height')).toBe('720');
        expect(meta(html, 'property', 'og:image:alt')).toBeTruthy();
        const path = img.slice(SITE.length);
        expect(allowed).toContain(path);
        expect(existsSync(new URL(path, root)), path).toBe(true);
      });
    });
  }

  it('keeps the descriptive image alt on reward design', () => {
    const alt = f => readFileSync(new URL(f, root), 'utf8').match(/og:image:alt" content="([^"]*)"/)[1].replace('&#39;', "'");
    expect(alt('concepts/reward-design/index.html')).toBe('Reward design: an explorer that cuts across the painted floor');
  });
  it('gives every game a banner (share.png, or shot.jpg when it has no video)', () => {
    for (const g of GAMES) {
      const banner = existsSync(new URL(`games/${g.id}/share.png`, root)) || (!g.youtube && existsSync(new URL(`games/${g.id}/shot.jpg`, root)));
      expect(banner, g.id).toBe(true);
    }
  });
});
