// The pixel-art kit every profile SVG is built from: the color themes, the
// 5×7 pixel font for titles, measured system text for reading, the game-window
// frame shared by every panel and the motion helpers (transform and opacity only).
import { mergeRects } from './sprite.mjs';

// ── Colors ──────────────────────────────────────────────────────────────────
// The active theme. To recolor the whole profile, change this one line to
// another key of THEMES (the workflow test then asks for the matching snake
// colors in .github/workflows/snake.yml).
export const THEME = 'amber';

// Every theme fills the same roles. Panels are dark in both GitHub themes:
// each one brings its own background and frame, like a game window.
export const THEMES = {
  sakura: {
    label: 'Navy + pink',
    bg: '#141a36', bg2: '#1c2448', bg3: '#0c1027', line: '#05070f', frame: '#2b3566', frameHi: '#46559a',
    text: '#f1f3ff', muted: '#aab3dc', accent: '#ff5c9f', accentHi: '#ffb0cf', accentLo: '#6e1f4b',
    snake: { levels: ['#1c2448', '#4c2150', '#8f2d68', '#d6458c', '#ff5c9f'], snake: '#ffb0cf' },
  },
  electric: {
    label: 'Navy + electric blue',
    bg: '#111a34', bg2: '#18234a', bg3: '#0a1026', line: '#04070f', frame: '#243a72', frameHi: '#3a5bab',
    text: '#eef5ff', muted: '#a3b5dd', accent: '#3fa2ff', accentHi: '#a8d8ff', accentLo: '#14366e',
    snake: { levels: ['#18234a', '#15376b', '#1d5cae', '#2f8bec', '#3fa2ff'], snake: '#a8d8ff' },
  },
  amber: {
    label: 'Dark + amber',
    bg: '#17171d', bg2: '#202029', bg3: '#0f0f13', line: '#050506', frame: '#3a3442', frameHi: '#5a5065',
    text: '#fbf6ee', muted: '#c4b9ab', accent: '#ffad3b', accentHi: '#ffd895', accentLo: '#6b4210',
    snake: { levels: ['#202029', '#4a3416', '#8a5b17', '#d68a1f', '#ffad3b'], snake: '#ffd895' },
  },
  terminal: {
    label: 'Terminal green',
    bg: '#08140d', bg2: '#0d1f14', bg3: '#040b07', line: '#020604', frame: '#16472a', frameHi: '#24703f',
    text: '#dcffe5', muted: '#86c99a', accent: '#39d353', accentHi: '#8cffa8', accentLo: '#0e4429',
    snake: { levels: ['#0a1f12', '#0e4429', '#006d32', '#26a641', '#39d353'], snake: '#8cffa8' },
  },
};

// Props in the pixel scenes keep their own colors in every theme (wood is
// wood); everything around them follows the theme.
export const PROPS = {
  screen: '#0a0d16', screenBar: '#1b2030', case: '#2c303c', caseDark: '#1b1e27', caseLight: '#464c5d',
  frameDark: '#1b1e27', moon: '#f6ead0', woodTop: '#c98c58', wood: '#9a6238', woodDark: '#6e4224',
  mug: '#eceef4', mugShade: '#b5b9c8', coffee: '#5a3620', steam: '#d9dde8',
  pot: '#c4693b', potLight: '#de8a55', potDark: '#8f4726', leaf: '#4caf61', leafDark: '#2f7d43', leafLight: '#86d48f',
  ledGreen: '#46d160',
};

// The colors renderers read. The preview switches it to draw every theme;
// the profile itself always uses THEME.
export let C = THEMES[THEME];
export function useTheme(name) {
  if (!THEMES[name]) throw new Error(`Unknown theme: ${name}`);
  C = THEMES[name];
  return C;
}

export const snkColorParams = (theme = THEMES[THEME]) =>
  `color_snake=${theme.snake.snake}&color_dots=${theme.snake.levels.join(',')}`;

// ── Text ────────────────────────────────────────────────────────────────────
export const escapeXml = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const n = (v) => +(+v).toFixed(2);

// Reading text uses the viewer's system font (GitHub's own stack). It is
// measured with Arial's advance widths plus a margin, so lines are wrapped
// before they could leave their column in any of these fonts.
export const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif";
const ARIAL = ' 278!278"355#556$556%889&667\'191(333)333*389+584,278-333.278/278:278;278<584=584>584?556@1015[278\\278]278^469_556`333{334|260}334~584·333—1000–556’222‘222“333”333…1000é556á556ã556ç500í222ó556õ556ú556';
const WIDTHS = new Map();
for (let i = 0; i < ARIAL.length;) {
  const ch = ARIAL[i];
  const m = ARIAL.slice(i + 1).match(/^\d+/)[0];
  WIDTHS.set(ch, +m);
  i += 1 + m.length;
}
'0123456789'.split('').forEach((d) => WIDTHS.set(d, 556));
'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((ch, i) => WIDTHS.set(ch, [667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611][i]));
'abcdefghijklmnopqrstuvwxyz'.split('').forEach((ch, i) => WIDTHS.set(ch, [556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500][i]));
const SAFETY = 1.07;

export function measure(text, size, bold = false) {
  let units = 0;
  for (const ch of String(text)) units += WIDTHS.get(ch) ?? 600;
  return (units / 1000) * size * (bold ? 1.08 : 1) * SAFETY;
}

// Rich text: **bold** spans. Returns words tagged with their weight.
function tokens(text) {
  const out = [];
  String(text).split(/(\*\*[^*]+\*\*)/).filter(Boolean).forEach((part) => {
    const bold = part.startsWith('**');
    const body = bold ? part.slice(2, -2) : part;
    // Keep a leading space as its own marker so "**x**, y" joins without a gap.
    body.split(/(\s+)/).filter((w) => w !== '').forEach((w) => out.push({ w, bold, space: /^\s+$/.test(w) }));
  });
  return out;
}

// Greedy wrap of rich text into lines of [{text, bold}] runs.
export function wrapRich(text, size, maxWidth) {
  const lines = [];
  let line = [];
  let width = 0;
  let pendingSpace = false;
  for (const t of tokens(text)) {
    if (t.space) { pendingSpace = line.length > 0; continue; }
    const space = pendingSpace ? measure(' ', size) : 0;
    const w = measure(t.w, size, t.bold);
    if (line.length && width + space + w > maxWidth) {
      lines.push(line);
      line = [];
      width = 0;
    } else if (pendingSpace && line.length) {
      line.push({ text: ' ', bold: false });
      width += space;
    }
    const last = line[line.length - 1];
    if (last && last.bold === t.bold) last.text += t.w;
    else line.push({ text: t.w, bold: t.bold });
    width += w;
    pendingSpace = false;
  }
  if (line.length) lines.push(line);
  return lines;
}

export const plain = (text) => String(text).replace(/\*\*/g, '');

// A block of wrapped system text. Returns the SVG and the height it used.
export function paragraph(text, { x, y, size, width, fill, lineHeight = 1.45, boldFill, weight } = {}) {
  const lines = wrapRich(text, size, width);
  const step = size * lineHeight;
  const svg = lines.map((runs, i) => {
    const spans = runs.map((r) => r.bold
      ? `<tspan font-weight="700"${boldFill ? ` fill="${boldFill}"` : ''}>${escapeXml(r.text)}</tspan>`
      : escapeXml(r.text)).join('');
    return `<text x="${n(x)}" y="${n(y + size + i * step)}" font-size="${size}" fill="${fill}"${weight ? ` font-weight="${weight}"` : ''} xml:space="preserve">${spans}</text>`;
  }).join('');
  return { svg, height: lines.length ? (lines.length - 1) * step + size * 1.3 : 0, lines: lines.length };
}

export const text = (x, y, value, size, fill, attrs = '') =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}"${attrs ? ` ${attrs}` : ''}>${escapeXml(value)}</text>`;

// ── Pixel font (titles, labels, numbers) ────────────────────────────────────
export const GLYPHS = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110', D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001',
  I: '11111 00100 00100 00100 00100 00100 11111', J: '00111 00010 00010 00010 00010 10010 01100',
  K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100',
  W: '10001 10001 10001 10101 10101 10101 01010', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110',
  2: '01110 10001 00001 00010 00100 01000 11111', 3: '11111 00010 00100 00010 00001 10001 01110',
  4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100',
  '.': '00000 00000 00000 00000 00000 01100 01100', '-': '00000 00000 00000 11111 00000 00000 00000',
  '/': '00001 00010 00010 00100 01000 01000 10000', ':': '00000 01100 01100 00000 01100 01100 00000',
  '>': '01000 00100 00010 00001 00010 00100 01000', '<': '00010 00100 01000 10000 01000 00100 00010',
  _: '00000 00000 00000 00000 00000 00000 11111', ' ': '00000 00000 00000 00000 00000 00000 00000',
  ',': '00000 00000 00000 00000 01100 00100 01000', "'": '00100 00100 01000 00000 00000 00000 00000',
  '!': '00100 00100 00100 00100 00100 00000 00100', '?': '01110 10001 00001 00010 00100 00000 00100',
  '&': '01100 10010 10100 01000 10101 10010 01101', '+': '00000 00100 00100 11111 00100 00100 00000',
  '#': '01010 01010 11111 01010 11111 01010 01010', '(': '00010 00100 01000 01000 01000 00100 00010',
  ')': '01000 00100 00010 00010 00010 00100 01000', '·': '00000 00000 00000 01100 01100 00000 00000',
  '%': '11001 11010 00010 00100 01000 01011 10011', '*': '00000 10101 01110 11111 01110 10101 00000',
  '=': '00000 00000 11111 00000 11111 00000 00000', '@': '01110 10001 10111 10101 10111 10000 01111',
  '|': '00100 00100 00100 00100 00100 00100 00100', '[': '01110 01000 01000 01000 01000 01000 01110',
  ']': '01110 00010 00010 00010 00010 00010 01110', '{': '00110 01000 01000 11000 01000 01000 00110',
  '}': '01100 00010 00010 00011 00010 00010 01100', 'Â': '00100 01010 00000 01110 10001 11111 10001',
  // Full-height accented capitals: 11 rows, the accent in 2 rows above the
  // cap line and the cedilla in 2 rows below it (see pixelText).
  'Ó': '00010 00100 01110 10001 10001 10001 10001 10001 01110 00000 00000',
  'Õ': '01101 10110 01110 10001 10001 10001 10001 10001 01110 00000 00000',
  'Ç': '00000 00000 01110 10001 10000 10000 10000 10001 01110 00100 01000',
  // Lowercase, drawn only where the text asks to keep its case (the greeting).
  a: '00000 00000 01110 00001 01111 10001 01111', b: '10000 10000 10110 11001 10001 10001 11110',
  c: '00000 00000 01110 10000 10000 10001 01110', d: '00001 00001 01101 10011 10001 10001 01111',
  e: '00000 00000 01110 10001 11111 10000 01110', f: '00110 01001 01000 11100 01000 01000 01000',
  g: '00000 01111 10001 10001 01111 00001 01110', h: '10000 10000 10110 11001 10001 10001 10001',
  i: '00100 00000 01100 00100 00100 00100 01110', j: '00010 00000 00110 00010 00010 10010 01100',
  k: '10000 10000 10010 10100 11000 10100 10010', l: '01100 00100 00100 00100 00100 00100 01110',
  m: '00000 00000 11010 10101 10101 10001 10001', n: '00000 00000 10110 11001 10001 10001 10001',
  o: '00000 00000 01110 10001 10001 10001 01110', p: '00000 00000 11110 10001 11110 10000 10000',
  q: '00000 00000 01101 10011 01111 00001 00001', r: '00000 00000 10110 11001 10000 10000 10000',
  s: '00000 00000 01110 10000 01110 00001 11110', t: '01000 01000 11100 01000 01000 01001 00110',
  u: '00000 00000 10001 10001 10001 10011 01101', v: '00000 00000 10001 10001 10001 01010 00100',
  w: '00000 00000 10001 10001 10101 10101 01010', x: '00000 00000 10001 01010 00100 01010 10001',
  y: '00000 00000 10001 10001 01111 00001 01110', z: '00000 00000 11111 00010 00100 01000 11111',
};
export const PIXEL_CHARS = Object.keys(GLYPHS).join('');

export function checkPixel(value, field, { keepCase = false } = {}) {
  for (const ch of keepCase ? String(value) : String(value).toUpperCase()) {
    if (!GLYPHS[ch]) throw new Error(`${field}: "${ch}" is not in the pixel font (use A-Z, ${keepCase ? 'a-z, ' : ''}0-9 and ${PIXEL_CHARS.replace(/[A-Za-z0-9]/g, '')})`);
  }
}

// Width of pixel text in pixels: 6 columns per character minus the last gap.
export const pixelWidth = (value, p) => (String(value).length * 6 - 1) * p;

// Pixel text as merged rectangles in glyph units, scaled by p. With a shadow,
// the same text is drawn one unit down-right in the shadow color first.
// Text is drawn in capitals unless keepCase is set. y is the cap line: the
// accent of a full-height capital (Ó) sits 2 units above it, a cedilla 2
// below the baseline; text without them is drawn exactly as before.
export const PIXEL_ABOVE = 2;
export function pixelText(value, x, y, p, fill, { shadow, keepCase = false } = {}) {
  const chars = [...(keepCase ? String(value) : String(value).toUpperCase())];
  const tall = chars.some((ch) => GLYPHS[ch]?.split(' ').length === 11);
  const rows = Array.from({ length: tall ? 11 : 7 }, () => '');
  chars.forEach((ch, i) => {
    const glyph = GLYPHS[ch];
    if (!glyph) throw new Error(`Unsupported pixel character: "${ch}"`);
    let lines = glyph.split(' ');
    if (tall && lines.length === 7) lines = ['00000', '00000', ...lines, '00000', '00000'];
    lines.forEach((row, r) => { rows[r] += row.replace(/0/g, '.').replace(/1/g, 'x') + (i < chars.length - 1 ? '.' : ''); });
  });
  const lift = tall ? PIXEL_ABOVE : 0;
  const rects = [...mergeRects(rows).values()].flat().map((r) => `<rect x="${r.x}" y="${r.y - lift}" width="${r.w}" height="${r.h}"/>`).join('');
  const at = (dx, dy, color) => `<g transform="translate(${n(x + dx)} ${n(y + dy)}) scale(${p})" fill="${color}">${rects}</g>`;
  return {
    svg: `${shadow ? at(p, p, shadow) : ''}${at(0, 0, fill)}`,
    width: pixelWidth(chars.join(''), p),
    height: 7 * p,
  };
}

// ── Frame ───────────────────────────────────────────────────────────────────
export const W = 840; // every panel has this width; the README shows it at 100%
export const U = 4; // one pixel of frame art
export const SHADOW = 8; // the window's drop shadow, right and bottom
export const PAD = 44; // content inset from the panel edge

// A rectangle with stepped corners (c steps of U), as a path.
export function notched(x, y, w, h, c = 1, u = U) {
  const s = c * u;
  let d = `M${n(x + s)} ${n(y)}H${n(x + w - s)}`;
  for (let i = 1; i <= c; i++) d += `V${n(y + i * u)}H${n(x + w - s + i * u)}`;
  d += `V${n(y + h - s)}`;
  for (let i = 1; i <= c; i++) d += `H${n(x + w - i * u)}V${n(y + h - s + i * u)}`;
  d += `H${n(x + s)}`;
  for (let i = 1; i <= c; i++) d += `V${n(y + h - i * u)}H${n(x + s - i * u)}`;
  d += `V${n(y + s)}`;
  for (let i = 1; i <= c; i++) d += `H${n(x + i * u)}V${n(y + s - i * u)}`;
  return `${d}Z`;
}

// The game-window frame: drop shadow, dark outline, beveled border, background.
export function frame(w, h, { bg = C.bg } = {}) {
  const fw = w - SHADOW;
  const fh = h - SHADOW;
  return `<path d="${notched(SHADOW, SHADOW, fw, fh, 2)}" fill="#000" fill-opacity=".28"/>
<path d="${notched(0, 0, fw, fh, 2)}" fill="${C.line}"/>
<path d="${notched(U, U, fw - 2 * U, fh - 2 * U, 1)}" fill="${C.frame}"/>
<path d="M${2 * U} ${U}H${fw - 2 * U}V${2 * U}H${2 * U}ZM${U} ${2 * U}H${2 * U}V${fh - 2 * U}H${U}Z" fill="${C.frameHi}"/>
<rect x="${2 * U}" y="${2 * U}" width="${fw - 4 * U}" height="${fh - 4 * U}" fill="${C.line}"/>
<rect x="${3 * U}" y="${3 * U}" width="${fw - 6 * U}" height="${fh - 6 * U}" fill="${bg}"/>`;
}

// A small 4-point star, the ornament used around titles and as sparkles.
export function star(x, y, p, fill) {
  return `<path d="M${n(x)} ${n(y - 2 * p)}h${p}v${p}h${p}v${p}h${-p}v${p}h${-p}v${-p}h${-p}v${-p}h${p}z" transform="translate(${n(-p / 2)} ${n(-p / 2)})" fill="${fill}"/>`;
}

// Section heading: an eyebrow label, then the title in pixels with stars on
// both sides, centered. Returns the svg and the y where content can start.
export function heading(eyebrow, title, { y = 40, w = W - SHADOW } = {}) {
  const ep = 2.5;
  const tp = 5;
  const e = pixelText(eyebrow, (w - pixelWidth(eyebrow, ep)) / 2, y, ep, C.accent);
  const tw = pixelWidth(title, tp);
  const tx = (w - tw) / 2;
  const ty = y + 7 * ep + 16;
  const t = pixelText(title, tx, ty, tp, C.text, { shadow: C.accentLo });
  const sy = ty + 3.5 * tp;
  return {
    svg: `${e.svg}${t.svg}${star(tx - 28, sy, 4, C.accent)}${star(tx + tw + 28, sy, 4, C.accent)}`,
    bottom: ty + 7 * tp + 28,
  };
}

// ── Document and motion ─────────────────────────────────────────────────────
// Motion is transform and opacity only. Every animated element rests in its
// final state and animations start from the initial one (fill-mode both), so
// with reduced motion the viewer sees the finished panel, still.
const EASE = 'cubic-bezier(.22,.8,.3,1)';
const BASE_CSS = `@keyframes enter{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes fadein{from{opacity:0}to{opacity:1}}`;
const REDUCED_MOTION = '@media (prefers-reduced-motion: reduce){*{animation:none!important}}';

// Slide-and-fade entrance, played once.
export const enter = (delay, dur = 0.7) => `style="animation:enter ${dur}s ${EASE} ${n(delay)}s both"`;
export const fadeIn = (delay, dur = 0.6) => `style="animation:fadein ${dur}s ease-out ${n(delay)}s both"`;

export function svgDoc({ width = W, height, label, body, css = [], defs = '' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="${SANS}" shape-rendering="crispEdges" role="img" aria-label="${escapeXml(label)}">
<title>${escapeXml(label)}</title>
<style>${BASE_CSS}${css.join('')}${REDUCED_MOTION}</style>
${defs ? `<defs>${defs}</defs>\n` : ''}${body}
</svg>
`;
}

// A whole panel: the frame plus content, labelled for screen readers.
export function panel({ height, label, body, css = [], defs = '', bg }) {
  return svgDoc({ height, label, css, defs, body: `${frame(W, height, { bg })}\n${body}` });
}
