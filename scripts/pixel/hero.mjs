// The top of the profile: the navigation items, the hero (greeting, typed
// role, tagline and the animated avatar) and the link buttons.
import { AVATAR, pixelSvg } from './sprite.mjs';
import { C, PAD, SHADOW, U, W, enter, frame, notched, paragraph, pixelText, pixelWidth, plain, star, svgDoc } from './kit.mjs';

const n = (v) => +(+v).toFixed(2);
const pct = (v) => `${+v.toFixed(3)}%`;

// ── Hero ────────────────────────────────────────────────────────────────────
export const HERO = { height: 330, textWidth: 400, rolePixel: 2.75, greetingPixel: 5 };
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

// ── Orbit ───────────────────────────────────────────────────────────────────
// Code symbols circling the avatar once every ORBIT.period seconds, just
// outside a dotted pixel ring that turns with them. Each symbol counter-turns
// at the same speed, so it stays upright all the way round. Center and radius
// are in panel pixels.
export const ORBIT = { cx: 640, cy: 184, r: 140, ring: 122, period: 36 };
const DB = ['.xxxxxxx.', 'x.......x', 'xxxxxxxxx', 'x.......x', 'xxxxxxxxx', 'x.......x', '.xxxxxxx.'];
export const ORBIT_SYMBOLS = [
  { text: '</>' }, { text: 'JS' }, { text: '{}' }, { text: 'HTML', p: 2.5 }, { text: '=>' },
  { text: 'CSS' }, { text: '[]' }, { text: 'GIT' }, { art: DB, label: 'DB' }, { text: 'PY' },
];

function orbitSymbol(sym, fill) {
  const p = sym.p ?? 3;
  if (sym.art) {
    const w = sym.art[0].length * p;
    const h = sym.art.length * p;
    const d = sym.art.flatMap((row, j) => [...row].map((c, i) => (c === 'x' ? `M${i} ${j}h1v1h-1z` : ''))).join('');
    const at = (dx, color) => `<path transform="translate(${n(-w / 2 + dx)} ${n(-h / 2 + dx)}) scale(${p})" fill="${color}" d="${d}"/>`;
    return { svg: `${at(p, C.accentLo)}${at(0, fill)}`, half: w / 2 };
  }
  const w = pixelWidth(sym.text, p);
  return { svg: pixelText(sym.text, -w / 2, -3.5 * p, p, fill, { shadow: C.accentLo }).svg, half: w / 2 };
}

export function renderOrbit({ cx, cy, r, ring, period } = ORBIT) {
  const step = 360 / ORBIT_SYMBOLS.length;
  const rad = (deg) => (deg * Math.PI) / 180;
  const placed = ORBIT_SYMBOLS.map((sym, i) => {
    const angle = -90 + i * step; // the first symbol starts at the top
    const { svg, half } = orbitSymbol(sym, i % 2 ? C.accentHi : C.accent);
    const x = n(r * Math.cos(rad(angle)));
    const y = n(r * Math.sin(rad(angle)));
    return { angle, half, svg: `<g transform="translate(${x} ${y})"><g style="animation:upright ${period}s linear infinite">${svg}</g></g>` };
  });
  // The ring: a square every 3°, with four brighter nodes on it.
  const dots = [];
  for (let a = 0; a < 360; a += 3) dots.push(`M${n(ring * Math.cos(rad(a)) - 1.5)} ${n(ring * Math.sin(rad(a)) - 1.5)}h3v3h-3z`);
  const nodes = [1, 4, 6, 9].map((i) => {
    const a = rad(-90 + (i + 0.5) * step);
    return `M${n(ring * Math.cos(a) - 3)} ${n(ring * Math.sin(a) - 3)}h6v6h-6z`;
  }).join('');
  // A still mask fades the orbit out as it goes down behind the bust, so no
  // half-hidden symbol peeks out beside the shirt.
  const box = r + 40;
  const defs = `<linearGradient id="ofade" gradientUnits="userSpaceOnUse" x1="0" y1="${Math.round(r * 0.42)}" x2="0" y2="${Math.round(r * 0.78)}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`
    + `<mask id="omask" maskUnits="userSpaceOnUse" x="${-box}" y="${-box}" width="${2 * box}" height="${2 * box}"><rect x="${-box}" y="${-box}" width="${2 * box}" height="${2 * box}" fill="url(#ofade)"/></mask>`;
  return {
    defs,
    css: [
      '@keyframes orbit{from{transform:rotate(0)}to{transform:rotate(360deg)}}',
      '@keyframes upright{from{transform:rotate(0)}to{transform:rotate(-360deg)}}',
    ],
    svg: `<g transform="translate(${cx} ${cy})"><g mask="url(#omask)"><g style="animation:orbit ${period}s linear infinite">`
      + `<path fill="${C.accent}" fill-opacity=".6" d="${dots.join('')}"/><path fill="${C.accentHi}" d="${nodes}"/>`
      + `${placed.map((s) => s.svg).join('')}</g></g></g>`,
  };
}

// Sparkles around the orbit: stars that fade and grow in turn (offsets from its center).
const SPARKLES = [
  { dx: -122, dy: -148, p: 4, delay: 0 }, { dx: 150, dy: -122, p: 5, delay: 1.1 },
  { dx: 162, dy: 96, p: 3, delay: 2.0 }, { dx: -150, dy: 104, p: 3, delay: 0.6 },
  { dx: 76, dy: -160, p: 3, delay: 1.6 },
];

export function renderHero({ hero }) {
  const H = HERO.height;
  const inner = { top: 3 * U, bottom: H - SHADOW - 3 * U, right: W - SHADOW - 3 * U };
  const x = PAD + 4;
  const css = [];

  // Left: label, greeting (the **word** in accent, case kept), typed role, tagline.
  // The text block is centered on the panel's height.
  const top = (inner.top + inner.bottom) / 2 - 115;
  const label = pixelText(hero.label, x + 22, top, 2.5, C.accent);
  const gp = HERO.greetingPixel;
  const [, before, name] = hero.greeting.match(/^(.*?)\*\*(.+)\*\*$/) ?? [null, hero.greeting, ''];
  const g1 = pixelText(before, x, top + 32, gp, C.text, { shadow: C.accentLo, keepCase: true });
  // The name starts on the next character cell (one space after "Hi, I'm").
  const nameX = x + (before.length + (before && !before.endsWith(' ') ? 1 : 0)) * 6 * gp;
  const g2 = name ? pixelText(name, nameX, top + 32, gp, C.accent, { shadow: C.accentLo, keepCase: true }) : { svg: '' };
  const rp = HERO.rolePixel;
  const prompt = pixelText('>', x, top + 102, rp, C.muted);
  const roles = roleLine(hero.roles, x + 2 * 6 * rp, top + 102, rp);
  css.push(...roles.css);
  const tagline = paragraph(hero.tagline, { x, y: top + 144, size: 22, width: HERO.textWidth, fill: C.muted, boldFill: C.text });

  // Right: the orbit of code symbols with a glow, and the avatar in front of
  // it, one square per pixel. The panel's inner bottom edge cuts the bust a
  // little above the sprite's last row, so the cut never shows while floating.
  const s = 4; // screen pixels per avatar pixel
  const { cx, cy } = ORBIT;
  const ax = cx - 30.5 * s; // the face's axis (column 30) on the orbit's center
  const ay = cy - 26 * s;
  const portrait = pixelSvg(AVATAR.portrait.rows, AVATAR.palette);
  const blink = `<g transform="translate(${AVATAR.blink.x} ${AVATAR.blink.y})">${pixelSvg(AVATAR.blink.rows, AVATAR.palette)}</g>`;
  const orbit = renderOrbit();
  css.push(...orbit.css);
  css.push('@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}');
  css.push('@keyframes eyes{0%,91%{opacity:0}91.6%,94.4%{opacity:1}95%,100%{opacity:0}}');
  css.push('@keyframes spark{0%,100%{opacity:0;transform:scale(.4)}45%,55%{opacity:1;transform:scale(1)}}');
  const sparkles = SPARKLES.map((sp) => `<g transform="translate(${n(cx + sp.dx)} ${n(cy + sp.dy)})"><g style="transform-box:fill-box;transform-origin:center;animation:spark 3.2s ease-in-out ${sp.delay}s infinite">${star(0, 0, sp.p, C.accentHi)}</g></g>`).join('');

  const defs = `<clipPath id="hc"><rect x="${3 * U}" y="${3 * U}" width="${W - SHADOW - 6 * U}" height="${inner.bottom - 3 * U}"/></clipPath>
<radialGradient id="glow"><stop offset="0" stop-color="${C.accent}" stop-opacity=".55"/><stop offset=".55" stop-color="${C.accent}" stop-opacity=".16"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0"/></radialGradient>
<clipPath id="rl"><rect x="${x}" y="${n(top + 80)}" width="${HERO.textWidth + 10}" height="60"/></clipPath>
${orbit.defs}
<pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><rect x="7" y="7" width="2" height="2" fill="${C.muted}" fill-opacity=".09"/></pattern>`;

  const body = `<rect x="${cx - ORBIT.r - 40}" y="${3 * U}" width="${inner.right - cx + ORBIT.r + 40}" height="${inner.bottom - 3 * U}" fill="url(#dots)"/>
<g clip-path="url(#hc)">
<circle cx="${cx}" cy="${cy}" r="${ORBIT.r + 40}" fill="url(#glow)" shape-rendering="geometricPrecision"/>
${orbit.svg}
<g transform="translate(${n(ax)} ${n(ay)})"><g style="animation:float 5s ease-in-out infinite"><g transform="scale(${s})">${portrait}<g style="opacity:0;animation:eyes 4.6s linear 1.2s infinite">${blink}</g></g></g></g>
</g>
${sparkles}
<g ${enter(0.1)}>${star(x + 6, top + 8.75, 3, C.accent)}${label.svg}</g>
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
  certificates: ['xxxxxxxxx', 'x.xxxxx.x', 'x.xxxxx.x', '.xxxxxxx.', '..xxxxx..', '...xxx...', '....x....', '...xxx...', '..xxxxx..'],
};
export const BUTTONS = {
  linkedin: { label: 'LINKEDIN', primary: true, alt: 'LinkedIn' },
  email: { label: 'EMAIL', primary: false, alt: 'Email' },
  cv: { label: 'DOWNLOAD CV', primary: false, alt: 'Download CV (PDF)' },
  site: { label: 'LIVE SITE', primary: true, alt: 'Live site', link: true },
  repo: { label: 'SOURCE', primary: false, alt: 'Source code', link: true },
  // Under Education, to the certificates page (profile.json links.certificates).
  certificates: { label: 'CERTIFICATES & EVENTS', primary: false, alt: 'Certificates and events: documents and photos of awards, talks and presentations', wide: true },
};
export const BUTTON_SIZE = { width: 300, height: 76 };
// LIVE SITE and SOURCE sit four to a row under the gallery cards (25% each):
// a flat face with an outline, the label and an arrow that says "opens a page".
export const LINK_BUTTON_SIZE = { width: 210, height: 72 };
const ARROW_ART = ['..xxxxx', '....xxx', '...x.xx', '..x...x', '.x.....', 'x......', '.......'];

function iconSvg(art, x, y, p, fill) {
  const rects = [];
  art.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'x') rects.push(`<rect x="${i}" y="${j}" width="1" height="1"/>`); }));
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${p})" fill="${fill}">${rects.join('')}</g>`;
}

function renderLinkButton(b) {
  const { width: w, height: h } = LINK_BUTTON_SIZE;
  const fw = w - 8;
  const fh = h - 8;
  const p = 2.75;
  const ip = 2.5;
  const gap = 9;
  const content = pixelWidth(b.label, p) + gap + 7 * ip;
  const left = 4 + (fw - content) / 2;
  const cy = 4 + fh / 2;
  const fg = b.primary ? C.bg3 : C.text;
  return svgDoc({
    width: w, height: h, label: b.alt,
    body: `<path d="${notched(4, 4, fw, fh, 2)}" fill="${C.line}"/>
<path d="${notched(4 + U, 4 + U, fw - 2 * U, fh - 2 * U, 1)}" fill="${b.primary ? C.accent : C.accentLo}"/>
<path d="${notched(4 + 2 * U, 4 + 2 * U, fw - 4 * U, fh - 4 * U, 1)}" fill="${b.primary ? C.accent : C.bg2}"/>
${pixelText(b.label, left, cy - 3.5 * p, p, fg).svg}
${iconSvg(ARROW_ART, left + pixelWidth(b.label, p) + gap, cy - 3.5 * ip, ip, b.primary ? fg : C.accentHi)}`,
  });
}

// A wide button for one link of its own: icon, label and the "opens a page"
// arrow, as tall as the others and as wide as its label needs.
const WIDE = { p: 3.5, ip: 3, ap: 3, pad: 34 };
const wideContent = (b) => 9 * WIDE.ip + 14 + pixelWidth(b.label, WIDE.p) + 14 + 7 * WIDE.ap;
export const buttonWidth = (kind) => (BUTTONS[kind].wide ? Math.round(wideContent(BUTTONS[kind]) + 2 * WIDE.pad) + 8 : BUTTON_SIZE.width);
function renderWideButton(kind, b) {
  const w = buttonWidth(kind);
  const h = BUTTON_SIZE.height;
  const fw = w - 8;
  const fh = h - 8;
  const content = wideContent(b);
  const left = (fw - content) / 2;
  const fg = b.primary ? C.bg3 : C.text;
  return svgDoc({
    width: w, height: h, label: b.alt,
    body: `<path d="${notched(8, 8, fw, fh, 2)}" fill="#000" fill-opacity=".28"/>
<path d="${notched(0, 0, fw, fh, 2)}" fill="${C.line}"/>
<path d="${notched(U, U, fw - 2 * U, fh - 2 * U, 1)}" fill="${b.primary ? C.accent : C.bg2}"/>
<rect x="${2 * U}" y="${U}" width="${fw - 4 * U}" height="${U}" fill="${b.primary ? C.accentHi : C.frameHi}"/>
<rect x="${2 * U}" y="${fh - 2 * U}" width="${fw - 4 * U}" height="${U}" fill="#000" fill-opacity=".22"/>
${iconSvg(ICON_ART[kind], left, (fh - 9 * WIDE.ip) / 2, WIDE.ip, b.primary ? fg : C.accent)}
${pixelText(b.label, left + 9 * WIDE.ip + 14, (fh - 7 * WIDE.p) / 2, WIDE.p, fg).svg}
${iconSvg(ARROW_ART, left + 9 * WIDE.ip + 14 + pixelWidth(b.label, WIDE.p) + 14, (fh - 7 * WIDE.ap) / 2, WIDE.ap, b.primary ? fg : C.accentHi)}`,
  });
}

export function renderButton(kind) {
  const b = BUTTONS[kind];
  if (!b) throw new Error(`Unknown button: ${kind}`);
  if (b.link) return renderLinkButton(b);
  if (b.wide) return renderWideButton(kind, b);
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

