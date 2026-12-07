import { LAYOUT, PATH, DOORS_N, DOORS_W } from './layout.js';

const STORY = { 3: 'book', 4: 'stand', 6: 'arrows', 7: 'table' };

// Barrels and coin stacks on open floor, from a fixed seed so every visit looks the same. `story` is the one telling prop of a repeated room.
export function propSpots() {
  const taken = new Set([...PATH, ...DOORS_N, ...DOORS_W].map(([x, z]) => `${x},${z}`));
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const barrels = [], coins = [], story = [];
  LAYOUT.forEach((s, i) => {
    if (s.rise) return;
    const open = s.rows.flatMap((row, r) => [...row].flatMap((ch, c) => (ch === '.' && !taken.has(`${s.x + c},${s.z + r}`) ? [{ x: s.x + c, z: s.z + r, r, c }] : [])));
    if (STORY[i]) {
      const t = open.reduce((a, b) => (b.r < a.r || (b.r === a.r && b.c > a.c) ? b : a));
      story.push({ x: t.x, z: t.z, kind: STORY[i] });
      open.splice(open.indexOf(t), 1);
    }
    for (const { x, z, r, c } of open) {
      const roll = rand(), turn = rand() * Math.PI * 2;
      if (roll < (r === 0 || c === 0 ? 0.14 : 0.02)) barrels.push({ x, z, turn });
      else if (roll > 0.95) coins.push({ x, z, turn });
    }
  });
  return { barrels, coins, story };
}
