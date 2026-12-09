// Pixel sprites stored as data (assets/avatar.json: a palette plus one string
// per row) and drawn as <rect>s. Same-colored neighbours merge into the fewest
// rectangles, so a 60×60 portrait stays light and stays crisp at any size.
import { readFileSync } from 'node:fs';

export const AVATAR = JSON.parse(readFileSync(new URL('../../assets/avatar.json', import.meta.url), 'utf8'));
// Sarah, the dog who walks the Education path.
export const SARAH = JSON.parse(readFileSync(new URL('../../assets/sarah.json', import.meta.url), 'utf8'));

// Rows of palette keys ('.' is transparent) → rectangles grouped by color.
export function mergeRects(rows) {
  const byKey = new Map();
  let open = new Map(); // "key x0 x1" → rect still growing downward
  rows.forEach((row, y) => {
    const next = new Map();
    let x = 0;
    while (x < row.length) {
      const key = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === key) end++;
      if (key !== '.') {
        const id = `${key} ${x} ${end}`;
        const rect = open.get(id) ?? { x, y, w: end - x, h: 0 };
        rect.h++;
        if (!open.has(id)) (byKey.get(key) ?? byKey.set(key, []).get(key)).push(rect);
        next.set(id, rect);
      }
      x = end;
    }
    open = next;
  });
  return byKey;
}

// One <g> per color, in sprite units: place and scale it with a transform.
export function spriteSvg(rows, palette) {
  const out = [];
  for (const [key, rects] of mergeRects(rows)) {
    const color = palette[key];
    if (!color) throw new Error(`Sprite uses "${key}", which is not in the palette`);
    out.push(`<g fill="${color}">${rects.map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>`).join('')}</g>`);
  }
  return out.join('');
}

// One 1×1 square per pixel, exactly as stored in the grid: a subpath each,
// one path per color (a <rect> per pixel would weigh three times as much).
export function pixelSvg(rows, palette) {
  const byKey = new Map();
  rows.forEach((row, y) => [...row].forEach((key, x) => {
    if (key === '.') return;
    if (!palette[key]) throw new Error(`Sprite uses "${key}", which is not in the palette`);
    (byKey.get(key) ?? byKey.set(key, []).get(key)).push(`M${x} ${y}h1v1h-1z`);
  }));
  return [...byKey].map(([key, squares]) => `<path fill="${palette[key]}" d="${squares.join('')}"/>`).join('');
}
