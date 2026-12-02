// The top of the profile: the navigation items, the hero (greeting, typed
// role, tagline and the animated avatar) and the link buttons.
import { AVATAR, spriteSvg } from './sprite.mjs';
import { C, PAD, SHADOW, U, W, enter, frame, notched, paragraph, pixelText, pixelWidth, plain, star, svgDoc } from './kit.mjs';

const n = (v) => +(+v).toFixed(2);
const pct = (v) => `${+v.toFixed(3)}%`;

// ── Hero ────────────────────────────────────────────────────────────────────
export const HERO = { height: 452, textWidth: 452, rolePixel: 3, greetingPixel: 6 };
// Typing rhythm of the role line.
const TYPE = 0.075; // s per character typed
const ERASE = 0.035; // s per character erased
const HOLD = 1.9; // s the full role stays on screen
const GAP = 0.35; // s of empty line before the next role

// The role line cycles: type, hold, erase, next. Each role has its own cover
// (a rectangle of the background color) that rests to the right of the text,
// so the resting frame shows the first role complete.
function roleLine(roles, x, y, p) {
  const durations = roles.map((r) => r.length * TYPE + HOLD + r.length * ERASE + GAP);
  const total = durations.reduce((a, b) => a + b, 0);
  const css = [];
  let start = 0;
  const groups = roles.map((role, i) => {
    const w = pixelWidth(role, p) + p;
    const typed = start + role.length * TYPE;
    const erase = typed + HOLD;
    const erased = erase + role.length * ERASE;
    const end = start + durations[i];
    const at = (t) => pct((t / total) * 100);
    // Visible only during its own turn.
    const vis = i === 0
      ? `0%{opacity:1}${at(end - 0.01)}{opacity:1}${at(end)}{opacity:0}100%{opacity:0}`
      : `0%{opacity:0}${at(start - 0.01)}{opacity:0}${at(start)}{opacity:1}${at(end - 0.01)}{opacity:1}${at(end)}{opacity:0}100%{opacity:0}`;
    css.push(`@keyframes rv${i}{${vis}}`);
    // The cover slides left over the text (erased) and right off it (typed), one character at a time.
    css.push(`@keyframes rc${i}{0%{transform:translateX(-${n(w)}px)}${at(start)}{transform:translateX(-${n(w)}px);animation-timing-function:steps(${role.length},end)}${at(typed)}{transform:translateX(0)}${at(erase)}{transform:translateX(0);animation-timing-function:steps(${role.length},end)}${at(erased)}{transform:translateX(-${n(w)}px)}100%{transform:translateX(-${n(w)}px)}}`);
    const t = pixelText(role, x, y, p, C.accent);
    const cover = `<rect x="${n(x + w)}" y="${n(y - p)}" width="${n(w + 4 * p)}" height="${9 * p}" fill="${C.bg}"/>`;
    const cursor = `<rect x="${n(x + w + p)}" y="${n(y - p / 2)}" width="${2 * p}" height="${8 * p}" fill="${C.accentHi}" style="animation:blink 1.1s ease-in-out infinite"/>`;
    start = end;
    return `<g style="opacity:${i === 0 ? 1 : 0};animation:rv${i} ${n(total)}s linear infinite">${t.svg}<g style="animation:rc${i} ${n(total)}s linear infinite">${cover}${cursor}</g></g>`;
  });
  css.push('@keyframes blink{0%,100%{opacity:1}50%{opacity:.15}}');
  return { svg: groups.join(''), css, total };
}

// A disc of pixels: one rectangle per row of a circle with radius r units of u.
function pixelDisc(cx, cy, r, u, fill) {
  const rows = [];
  for (let j = -r; j < r; j++) {
    const yMid = j + 0.5;
    const half = Math.round(Math.sqrt(Math.max(r * r - yMid * yMid, 0)));
    if (half > 0) rows.push(`<rect x="${n(cx - half * u)}" y="${n(cy + j * u)}" width="${n(2 * half * u)}" height="${u}"/>`);
  }
  return `<g fill="${fill}">${rows.join('')}</g>`;
}

// Sparkles near the avatar: stars that fade and grow in turn.
const SPARKLES = [
  { dx: -138, dy: -96, p: 4, delay: 0 }, { dx: 116, dy: -124, p: 5, delay: 1.1 },
  { dx: 122, dy: 8, p: 3, delay: 2.0 }, { dx: -150, dy: 40, p: 3, delay: 0.6 },
  { dx: 78, dy: -170, p: 3, delay: 1.6 }, { dx: -96, dy: -160, p: 2.5, delay: 2.6 },
];

export function renderHero({ hero }) {
  const H = HERO.height;
  const inner = { top: 3 * U, bottom: H - SHADOW - 3 * U, right: W - SHADOW - 3 * U };
  const x = PAD + 4;
  const css = [];

  // Left: label, greeting (the **word** in accent), typed role, tagline.
  const label = pixelText(hero.label, x + 22, 120, 2.5, C.accent);
  const gp = HERO.greetingPixel;
  const [, before, name] = hero.greeting.match(/^(.*?)\*\*(.+)\*\*$/) ?? [null, hero.greeting, ''];
  const g1 = pixelText(before, x, 152, gp, C.text, { shadow: C.accentLo });
  const g2 = name ? pixelText(name, x + pixelWidth(before, gp) + gp * 6 * (before.endsWith(' ') ? 0 : 1), 152, gp, C.accent, { shadow: C.accentLo }) : { svg: '' };
  const rp = HERO.rolePixel;
  const prompt = pixelText('>', x, 222, rp, C.muted);
  const roles = roleLine(hero.roles, x + 2 * 6 * rp, 222, rp);
  css.push(...roles.css);
  const tagline = paragraph(hero.tagline, { x, y: 264, size: 22, width: HERO.textWidth, fill: C.muted, boldFill: C.text });

  // Right: a pixel disc with a glow, the avatar floating in front of it,
  // clipped by the panel's inner bottom edge so the bust never shows its cut.
  const s = 5; // screen pixels per avatar pixel
  const ax = 520;
  const ay = inner.bottom - 57 * s;
  const cx = ax + 30 * s;
  const cy = ay + 27 * s;
  const portrait = spriteSvg(AVATAR.portrait.rows, AVATAR.palette);
  const blink = `<g transform="translate(${AVATAR.blink.x} ${AVATAR.blink.y})">${spriteSvg(AVATAR.blink.rows, AVATAR.palette)}</g>`;
  css.push('@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}');
  css.push('@keyframes eyes{0%,91%{opacity:0}91.6%,94.4%{opacity:1}95%,100%{opacity:0}}');
  css.push('@keyframes spark{0%,100%{opacity:0;transform:scale(.4)}45%,55%{opacity:1;transform:scale(1)}}');
  const sparkles = SPARKLES.map((sp) => `<g transform="translate(${n(cx + sp.dx)} ${n(cy + sp.dy)})"><g style="transform-box:fill-box;transform-origin:center;animation:spark 3.2s ease-in-out ${sp.delay}s infinite">${star(0, 0, sp.p, C.accentHi)}</g></g>`).join('');

  const defs = `<clipPath id="hc"><rect x="${3 * U}" y="${3 * U}" width="${W - SHADOW - 6 * U}" height="${inner.bottom - 3 * U}"/></clipPath>
<radialGradient id="glow"><stop offset="0" stop-color="${C.accent}" stop-opacity=".55"/><stop offset=".55" stop-color="${C.accent}" stop-opacity=".16"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0"/></radialGradient>
<clipPath id="rl"><rect x="${x}" y="200" width="${ax - x - 20}" height="60"/></clipPath>
<pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><rect x="7" y="7" width="2" height="2" fill="${C.muted}" fill-opacity=".09"/></pattern>`;

  const body = `<rect x="${ax - 10}" y="${3 * U}" width="${inner.right - ax + 10}" height="${inner.bottom - 3 * U}" fill="url(#dots)"/>
<g clip-path="url(#hc)">
<circle cx="${cx}" cy="${cy}" r="172" fill="url(#glow)" shape-rendering="geometricPrecision"/>
${pixelDisc(cx, cy, 28, s, C.accent)}${pixelDisc(cx, cy, 27, s, C.bg2)}${pixelDisc(cx, cy, 24, s, C.bg3)}
<g transform="translate(${ax} ${ay})"><g style="animation:float 5s ease-in-out infinite"><g transform="scale(${s})">${portrait}<g style="opacity:0;animation:eyes 4.6s linear 1.2s infinite">${blink}</g></g></g></g>
</g>
${sparkles}
<g ${enter(0.1)}>${star(x + 6, 128.75, 3, C.accent)}${label.svg}</g>
<g ${enter(0.25)}>${g1.svg}${g2.svg}</g>
<g ${enter(0.45)}>${prompt.svg}<g clip-path="url(#rl)">${roles.svg}</g></g>
<g ${enter(0.6)}>${tagline.svg}</g>`;

  const label_ = `${plain(hero.greeting).replace(/\s+/g, ' ')} — ${hero.roles.join(' · ')}. ${plain(hero.tagline)}`;
  return svgDoc({ height: H, label: label_, defs, css, body: `${frame(W, H)}\n${body}` });
}


// ── Navigation ──────────────────────────────────────────────────────────────
// One image per item; the README shows each at 20% width with no gap, so the
// row never wraps and the label stays readable on a phone.
export const NAV_SIZE = { width: 220, height: 68 };
export function renderNavItem(label) {
  const { width: w, height: h } = NAV_SIZE;
  const p = 3;
  const t = pixelText(label, (w - 6 - pixelWidth(label, p)) / 2, (h - 6 - 7 * p) / 2, p, C.text);
  return svgDoc({
    width: w, height: h, label: `Go to ${label.toLowerCase()}`,
    body: `<path d="${notched(6, 6, w - 8, h - 8, 1)}" fill="#000" fill-opacity=".25"/>
<path d="${notched(2, 2, w - 8, h - 8, 1)}" fill="${C.line}"/>
<path d="${notched(6, 6, w - 16, h - 16, 1)}" fill="${C.bg2}"/>
<rect x="10" y="6" width="${w - 24}" height="4" fill="${C.frameHi}"/>
<rect x="${(w - 6) / 2 - 10}" y="${h - 18}" width="20" height="4" fill="${C.accent}"/>
${t.svg}`,
  });
}

// ── Buttons ─────────────────────────────────────────────────────────────────
// Pixel icons, 9 rows each ('x' is drawn).
export const ICON_ART = {
  linkedin: ['.xxxxxxx.', 'xx.xxxxxx', 'xxxxxxxxx', 'xx.x...xx', 'xx.x.x.xx', 'xx.x.x.xx', 'xx.x.x.xx', 'xxxxxxxxx', '.xxxxxxx.'],
  email: ['.........', 'xxxxxxxxx', 'xx.....xx', 'x.x...x.x', 'x..x.x..x', 'x...x...x', 'x.......x', 'xxxxxxxxx', '.........'],
  site: ['..xxxxx..', '.x..x..x.', 'x..x.x..x', 'xxxxxxxxx', 'x..x.x..x', 'xxxxxxxxx', 'x..x.x..x', '.x..x..x.', '..xxxxx..'],
  repo: ['.........', '..x...x..', '.x.....x.', 'x...x...x', 'x..x....x', '.x.x...x.', '..x...x..', '.........', '.........'],
  cv: ['xxxxxx...', 'x....xx..', 'x....x.x.', 'x....xxxx', 'x.xxx...x', 'x.......x', 'x.xxxxx.x', 'x.......x', 'xxxxxxxxx'],
};
export const BUTTONS = {
  linkedin: { label: 'LINKEDIN', primary: true, alt: 'LinkedIn' },
  email: { label: 'EMAIL', primary: false, alt: 'Email' },
  cv: { label: 'DOWNLOAD CV', primary: false, alt: 'Download CV (PDF)' },
  site: { label: 'LIVE SITE', primary: true, alt: 'Live site' },
  repo: { label: 'SOURCE', primary: false, alt: 'Source code' },
};
export const BUTTON_SIZE = { width: 300, height: 76 };

function iconSvg(art, x, y, p, fill) {
  const rects = [];
  art.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'x') rects.push(`<rect x="${i}" y="${j}" width="1" height="1"/>`); }));
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${p})" fill="${fill}">${rects.join('')}</g>`;
}

export function renderButton(kind) {
  const b = BUTTONS[kind];
  if (!b) throw new Error(`Unknown button: ${kind}`);
  const { width: w, height: h } = BUTTON_SIZE;
  const fw = w - 8;
  const fh = h - 8;
  const p = 3.5;
  const ip = 3;
  const content = 9 * ip + 14 + pixelWidth(b.label, p);
  const left = (fw - content) / 2;
  const fg = b.primary ? C.bg3 : C.text;
  const face = b.primary ? C.accent : C.bg2;
  const hi = b.primary ? C.accentHi : C.frameHi;
  return svgDoc({
    width: w, height: h, label: b.alt,
    body: `<path d="${notched(8, 8, fw, fh, 2)}" fill="#000" fill-opacity=".28"/>
<path d="${notched(0, 0, fw, fh, 2)}" fill="${C.line}"/>
<path d="${notched(U, U, fw - 2 * U, fh - 2 * U, 1)}" fill="${face}"/>
<rect x="${2 * U}" y="${U}" width="${fw - 4 * U}" height="${U}" fill="${hi}"/>
<rect x="${2 * U}" y="${fh - 2 * U}" width="${fw - 4 * U}" height="${U}" fill="#000" fill-opacity=".22"/>
${iconSvg(ICON_ART[kind], left, (fh - 9 * ip) / 2, ip, b.primary ? fg : C.accent)}
${pixelText(b.label, left + 9 * ip + 14, (fh - 7 * p) / 2, p, fg).svg}`,
  });
}

