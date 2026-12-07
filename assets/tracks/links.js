// Turns each mention of another lesson ("lesson 16", "lessons 10 to 12") in a piece of HTML into a link. Pure.
// `lessons` are the flat lessons of one track; only live ones other than `selfId` become links. `base` is the path from the page to the folder that holds the lesson folders.
const SKIP = new Set(['a', 'code', 'pre']);
const MENTION = /\b([Ll]essons?\s+)(\d+(?:\s+(?:to|and)\s+\d+)*)/g;

export function linkLessons(html, lessons, selfId, base) {
  const a = (l, text) => `<a href="${base}${l.id}/">${text}</a>`;
  const target = d => lessons.find(l => l.n === Number(d) && l.status === 'live' && l.id !== selfId);
  const mention = (_, word, nums) => {
    let lead = word;
    return nums.replace(/\d+/g, d => {
      const l = target(d), text = lead + d;
      lead = '';
      return l ? a(l, text) : text;
    });
  };
  let depth = 0;
  return html.split(/(<[^>]*>)/).map(part => {
    const tag = /^<(\/?)([a-z0-9]+)/i.exec(part);
    if (tag) {
      if (SKIP.has(tag[2].toLowerCase())) depth += tag[1] ? -1 : 1;
      return part;
    }
    return depth > 0 ? part : part.replace(MENTION, mention);
  }).join('');
}
