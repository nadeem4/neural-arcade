// Plain sums ("-0.1 + 10 = 9.9", x for times, ^ for a power) to MathML, at page-generation time, so the browser loads no maths library.
// shortcut: numbers, letters, + - x / = ( ) and ^ only (no fractions or roots), extend the grammar when a lesson needs more.
export function mathHtml(src) {
  const nodes = []; let neg = '', sup = false, afterOp = true;
  const push = n => { if (sup) { n = `<msup>${nodes.pop()}${n}</msup>`; sup = false; } nodes.push(n); afterOp = false; };
  for (const [t] of src.matchAll(/\d[\d.,]*|[a-z]+|\S/gi)) {
    if (t === '^') sup = true;
    else if (t === '-' && afterOp) neg = '\u2212';
    else if (/^\d/.test(t)) { push(`<mn>${neg}${t}</mn>`); neg = ''; }
    else if (t === 'x' || t === '*') { nodes.push('<mo>\u00d7</mo>'); afterOp = true; }
    else if (/^[a-z]/i.test(t)) push(`<mi>${t}</mi>`);
    else { nodes.push(`<mo>${t === '-' ? '\u2212' : t}</mo>`); afterOp = t !== ')'; }
  }
  return `<math><mrow>${nodes.join('')}</mrow></math>`;
}

// Replaces the text of every element marked `data-math` in a write-up with its MathML.
export const typesetMath = html => html.replace(/(<(\w+)\b[^>]*\bdata-math\b[^>]*>)([^<]*)(<\/\2>)/g, (_, open, __, sum, close) => open + mathHtml(sum) + close);
