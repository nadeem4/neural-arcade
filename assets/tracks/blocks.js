// Shared write-up blocks, written once. A write-up marks one with a data attribute on plain HTML and the page builder writes the markup.
// shortcut: regexes over the write-up's own simple markup, no nesting of blocks inside blocks; move to a parser if a block ever holds another.
const row = (_, term, meaning, here) => `<tr><td>${here}</td><th scope="row"><b>${term}</b><span>${meaning}</span></th></tr>`;

const words = ({ here, field }) => (_, body) => {
  const intro = body.replace(/<table>[\s\S]*<\/table>/, '').trim();
  const rows = body.match(/<tr>[\s\S]*?<\/tr>/g).map(r => r.replace(/<tr><th>([\s\S]*?)<\/th><td>([\s\S]*?)<\/td><td>([\s\S]*?)<\/td><\/tr>/, row)).join('');
  return `<h2 id="w-words">The words for what you just did</h2>${intro}<table class="dict"><thead><tr><th scope="col">${here}</th><th scope="col">${field}</th></tr></thead><tbody>${rows}</tbody></table>`;
};

const code = (_, id, pre, note = '') => `<details class="incode"${id ? ` id="${id}"` : ''}><summary><h3>In code: the same idea in Python</h3></summary><pre class="code"><code>${pre}</code></pre>${note}</details>`;

export const expandBlocks = (html, labels) => html
  .replace(/<div data-words>([\s\S]*?)<\/div>/g, words(labels))
  .replace(/<div data-code(?: id="([^"]*)")?>\s*<pre>([\s\S]*?)<\/pre>\s*(<p>[\s\S]*?<\/p>)?\s*<\/div>/g, code);
