import { describe, it, expect } from 'vitest';
import { expandBlocks } from '../assets/tracks/blocks.js';

const WORDS = { here: 'In this room', field: 'In reinforcement learning' };

describe('expandBlocks', () => {
  it('turns a words block into the heading and the two-column table, lesson text first', () => {
    const out = expandBlocks('<div data-words><p>Intro.</p><table><tr><th>Estimate</th><td>A guess.</td><td>The average so far.</td></tr></table></div>', WORDS);
    expect(out).toBe('<h2 id="w-words">The words for what you just did</h2><p>Intro.</p>'
      + '<table class="dict"><thead><tr><th scope="col">In this room</th><th scope="col">In reinforcement learning</th></tr></thead><tbody>'
      + '<tr><td>The average so far.</td><th scope="row"><b>Estimate</b><span>A guess.</span></th></tr></tbody></table>');
  });

  it('turns a code block into the folded Python block and keeps its id and note', () => {
    const out = expandBlocks('<div data-code id="w-code"><pre>x = 1</pre><p>Note.</p></div>', WORDS);
    expect(out).toBe('<details class="incode" id="w-code"><summary><h3>In code: the same idea in Python</h3></summary><pre class="code"><code>x = 1</code></pre><p>Note.</p></details>');
  });

  it('a code block may name what its Python shows', () => {
    const out = expandBlocks('<div data-code data-title="the three questions"><pre>x = 1</pre></div>', WORDS);
    expect(out).toContain('<summary><h3>In code: the three questions in Python</h3></summary>');
  });

  it('a code block may open with a note before the Python', () => {
    const out = expandBlocks('<div data-code><p>Lead.</p><pre>x = 1</pre></div>', WORDS);
    expect(out).toContain('</summary><p>Lead.</p><pre class="code"><code>x = 1</code></pre></details>');
  });
});
