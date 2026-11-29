import { describe, it, expect } from 'vitest';
import { mathHtml, typesetMath } from '../assets/tracks/math.js';
import { buildPages } from '../assets/tracks/build.js';
import { readFileSync, existsSync } from 'node:fs';

const text = h => h.replace(/<[^>]+>/g, '');

describe('mathHtml', () => {
  it('writes a sum as MathML with a real minus sign and a times sign', () => {
    const m = mathHtml('-0.1 - 10 = -10.1');
    expect(m).toBe('<math><mrow><mn>−0.1</mn><mo>−</mo><mn>10</mn><mo>=</mo><mn>−10.1</mn></mrow></math>');
    expect(text(mathHtml('14 x 4 = 56'))).toBe('14×4=56');
  });
  it('raises the number after ^ to a power and keeps brackets and letters', () => {
    expect(mathHtml('0.5^4')).toContain('<msup><mn>0.5</mn><mn>4</mn></msup>');
    expect(text(mathHtml('2 + (13 - 2) / 2'))).toBe('2+(13−2)/2');
    expect(mathHtml('a + 1')).toContain('<mi>a</mi>');
  });
});

describe('typesetMath', () => {
  it('replaces the text of every data-math element and leaves the rest alone', () => {
    const out = typesetMath('<p>So <span data-math>14 x 4 = 56</span> choices.</p><td data-math>2 + 2</td>');
    expect(out).toContain('<span data-math><math>');
    expect(out).toContain('<td data-math><math>');
    expect(out).toContain('So ');
    expect(out).not.toContain('14 x 4');
  });
});

describe('the built lesson pages', () => {
  const files = { read: p => (existsSync(new URL(`../${p}`, import.meta.url)) ? readFileSync(new URL(`../${p}`, import.meta.url), 'utf8') : null), exists: p => existsSync(new URL(`../${p}`, import.meta.url)) };
  const pages = buildPages({ files });
  it.each(['bandit', 'exploration', 'state'])('%s shows its sums as maths', id => {
    const html = pages[`concepts/${id}/index.html`];
    expect(html).toContain('<math>');
    expect(html).not.toMatch(/data-math>[^<]*\d/);
  });
});
