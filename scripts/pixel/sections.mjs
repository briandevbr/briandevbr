// Every panel below the hero, all 840 wide in the same game-window frame:
// the stack strip, About (with the setup scene), Education (with the level
// path), Certificates, the live projects, Stats, the snake and Contact.
import { iconFor } from './icons.mjs';
import { C, PAD, SHADOW, U, W, enter, frame, heading, measure, notched, panel, paragraph, pixelText, pixelWidth, plain, star, svgDoc, text } from './kit.mjs';
import { pathScene, setupScene } from './scenes.mjs';

const n = (v) => +(+v).toFixed(2);
const RIGHT = W - SHADOW - PAD; // content ends here (788)
const CW = RIGHT - PAD; // content width (744)
const BODY = 22; // reading text: ~10 px when the panel is shown 390 px wide

// Shortens a label with an ellipsis until it fits the given width.
function fit(label, width) {
  if (measure(label, BODY) <= width) return label;
  let cut = label;
  while (cut.length > 1 && measure(`${cut}…`, BODY) > width) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

// An inset box: dark outline with stepped corners, a fill and a top bevel.
export function box(x, y, w, h, { fill = C.bg2, edge = C.frame } = {}) {
  return `<path d="${notched(x, y, w, h, 1)}" fill="${C.line}"/><rect x="${x + U}" y="${y + U}" width="${w - 2 * U}" height="${h - 2 * U}" fill="${fill}"/><rect x="${x + U}" y="${y + U}" width="${w - 2 * U}" height="${U}" fill="${edge}"/>`;
}

// A pixel-font tag on a dark plate.
function tag(label, x, y, { p = 2.5, color = C.accent, plate = C.bg3 } = {}) {
  const w = pixelWidth(label, p) + 6 * p;
  return { svg: `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(11 * p)}" fill="${plate}"/>${pixelText(label, x + 3 * p, y + 2 * p, p, color).svg}`, width: w, height: 11 * p };
}

const logo = (name, x, y, size, fill) => (iconFor(name)
  ? `<svg x="${n(x)}" y="${n(y)}" width="${size}" height="${size}" viewBox="0 0 24 24" shape-rendering="geometricPrecision"><path fill="${fill}" d="${iconFor(name)}"/></svg>`
  : '');

// ── Stack ───────────────────────────────────────────────────────────────────
// One terminal block per area, in two columns, readable at a glance: the
// blocks drop in one after another (all in place by 0.9 s), then only the
// cursor after each title blinks. Without motion everything shows at once.
export const STACK_ITEM_MAX = 24;
export const STACK_LABEL_MAX = 18;
const BLINK = '@keyframes blink{0%,55%{opacity:1}56%,100%{opacity:.15}}';
const cursor = (x, y, delay) => `<rect x="${n(x)}" y="${n(y)}" width="12.5" height="17.5" fill="${C.accentHi}" style="animation:blink 1.6s linear ${delay}s infinite"/>`;
const blockLogo = (name, x, y, size, fill) => logo(name, x, y, size, fill)
  || `<rect x="${n(x + 5)}" y="${n(y + 5)}" width="${size - 10}" height="${size - 10}" fill="none" stroke="${fill}" stroke-width="2"/>`;

export function renderStack({ groups, next, nextLabel }) {
  const areas = [...groups.map((g) => ({ title: g.label, items: g.items, queued: false })), { title: nextLabel, items: next, queued: true }];
  for (const a of areas) {
    if (a.title.length > STACK_LABEL_MAX) throw new Error(`stack label too long (${a.title.length} > ${STACK_LABEL_MAX}): ${a.title}`);
    for (const name of a.items) if (name.length > STACK_ITEM_MAX) throw new Error(`stack item too long (${name.length} > ${STACK_ITEM_MAX}): ${name}`);
  }
  const gap = 20;
  const bw = (CW - gap) / 2;
  const bar = 40;
  const rowH = 34;
  const top = 76;
  // Areas 1, 3… on the left, 2, 4… on the right, each block as tall as its
  // list; the last block of the shorter column stretches so both end level.
  const bh = (k) => 2 * U + bar + 14 + k * rowH + 8;
  const cols = [[], []];
  areas.forEach((a, i) => cols[i % 2].push({ a, i }));
  const colH = cols.map((c) => c.reduce((sum, { a }) => sum + bh(a.items.length), 0) + Math.max(c.length - 1, 0) * gap);
  const tallest = Math.max(...colH);
  const parts = [];
  cols.forEach((c, col) => {
    let y = top;
    c.forEach(({ a, i }, k) => {
      const x = PAD + col * (bw + gap);
      const h = bh(a.items.length) + (k === c.length - 1 ? tallest - colH[col] : 0);
      const d = 0.05 + i * 0.12;
      const barY = y + (a.queued ? U : 2 * U);
      const shell = a.queued
        ? `<rect x="${x + 1}" y="${y + 1}" width="${bw - 2}" height="${h - 2}" fill="${C.bg}" stroke="${C.frameHi}" stroke-width="2" stroke-dasharray="6 4"/>`
        : box(x, y, bw, h);
      const ty = barY + (bar - 17.5) / 2;
      const title = pixelText(`> ${a.title}`, x + 18, ty, 2.5, C.accent);
      const items = a.items.map((name, j) => {
        const ry = y + 2 * U + bar + 14 + j * rowH;
        const fg = a.queued ? C.muted : C.text;
        return `<g ${enter(d + 0.08 + j * 0.05, 0.3)}>${blockLogo(name, x + 18, ry + 2, 22, a.queued ? C.muted : C.accentHi)}${text(x + 54, ry + 20, name, BODY, fg)}</g>`;
      }).join('');
      parts[i] = `<g ${enter(d, 0.35)}>${shell}<rect x="${x + U}" y="${barY}" width="${bw - 2 * U}" height="${bar}" fill="${C.bg3}"/>${title.svg}${cursor(x + 18 + title.width + 7.5, ty, 1)}${items}</g>`;
      y += h + gap;
    });
  });
  const H = top + tallest + 28 + SHADOW;
  const label = pixelText('STACK', PAD + 22, 32, 3, C.accent);
  const say = (t) => `${t[0]}${t.slice(1).toLowerCase()}`;
  return panel({
    height: H,
    label: `Stack. ${areas.map((a) => `${say(a.title)}: ${a.items.join(', ')}`).join('. ')}.`,
    css: [BLINK],
    body: `${star(PAD + 6, 42.5, 3, C.accent)}${label.svg}\n${parts.join('\n')}`,
  });
}

// ── About ───────────────────────────────────────────────────────────────────
export const STAT_LABELS = [
  { key: 'repos', label: ['PUBLIC REPOS'] },
  { key: 'contributions', label: ['CONTRIBUTIONS', 'IN 12 MONTHS'] },
  { key: 'sites', label: ['LIVE SITES'] },
];
// "1 LIVE SITE", not "1 LIVE SITES".
const statLabel = (label, value) => (value === 1 ? [label[0].replace(/S$/, ''), ...label.slice(1)] : label);

export function renderAbout(about, stats) {
  const css = [];
  const head = heading('GET TO KNOW ME', 'ABOUT ME');
  let y = head.bottom + 8;
  const parts = [`<g ${enter(0.05)}>${head.svg}</g>`];

  // Lead and intro on the left, the setup scene on the right.
  const colW = 404;
  const lead = paragraph(about.lead, { x: PAD + 20, y, size: BODY, width: colW - 20, fill: C.muted, boldFill: C.accentHi });
  const intro = paragraph(about.intro, { x: PAD, y: y + lead.height + 22, size: BODY, width: colW, fill: C.muted, boldFill: C.text });
  const leftH = lead.height + 22 + intro.height;
  parts.push(`<g ${enter(0.2)}><rect x="${PAD}" y="${y + 2}" width="4" height="${n(lead.height)}" fill="${C.accent}"/>${lead.svg}${intro.svg}</g>`);
  const sx = PAD + colW + 22;
  const scene = setupScene({ x: sx + 8, y: y + 8, s: 4 });
  css.push(...scene.css);
  parts.push(`<g ${enter(0.35)}>${box(sx, y, scene.width + 16, scene.height + 16, { fill: C.bg3 })}${scene.svg}</g>`);
  y += Math.max(leftH, scene.height + 16) + 30;

  // Real numbers from the GitHub API.
  const gap = 20;
  const bw = (CW - 2 * gap) / 3;
  STAT_LABELS.forEach(({ key, label }, i) => {
    const bx = PAD + i * (bw + gap);
    const value = String(stats[key]);
    const num = pixelText(value, bx + 24, y + 24, 6, C.accent, { shadow: C.accentLo });
    const lines = statLabel(label, stats[key]).map((l, j) => pixelText(l, bx + 24, y + 82 + j * 24, 2.5, j ? C.muted : C.text).svg).join('');
    parts.push(`<g ${enter(0.5 + i * 0.12)}>${box(bx, y, bw, 148)}${num.svg}${lines}</g>`);
  });
  y += 148 + 34;

  // The processes, each with its tag and a "running" light.
  css.push('@keyframes run{0%,100%{opacity:1}50%{opacity:.25}}');
  about.processes.forEach((proc, i) => {
    const t = tag(`[ ${proc.label} ]`, PAD, y);
    const led = `<rect x="${PAD + t.width + 14}" y="${y + 9}" width="10" height="10" fill="${C.accent}" style="animation:run 1.6s ease-in-out ${i * 0.4}s infinite"/>${pixelText('RUNNING', PAD + t.width + 32, y + 5, 2.5, C.muted).svg}`;
    const body = paragraph(proc.text, { x: PAD, y: y + t.height + 10, size: BODY, width: CW, fill: C.muted, boldFill: C.text });
    parts.push(`<g ${enter(0.85 + i * 0.12)}>${t.svg}${led}${body.svg}</g>`);
    y += t.height + 10 + body.height + 26;
  });
  y += 6;

  // Two cards: the current mission and what's being studied now.
  const cw = (CW - gap) / 2;
  const pad = 24;
  const mission = paragraph(about.mission, { x: PAD + pad, y: y + 62, size: BODY, width: cw - 2 * pad, fill: C.muted, boldFill: C.text });
  const studyLines = about.studying.map((s) => paragraph(s, { x: 0, y: 0, size: BODY, width: cw - 2 * pad - 22, fill: C.muted }));
  const studyH = studyLines.reduce((sum, l) => sum + l.height + 12, -12);
  const cardH = Math.max(mission.height, studyH) + 62 + 26;
  const target = `<g transform="translate(${PAD + pad} ${y + 26})" fill="${C.accent}"><rect x="4" y="0" width="12" height="2"/><rect x="0" y="4" width="2" height="12"/><rect x="18" y="4" width="2" height="12"/><rect x="4" y="18" width="12" height="2"/><rect x="2" y="2" width="2" height="2"/><rect x="16" y="2" width="2" height="2"/><rect x="2" y="16" width="2" height="2"/><rect x="16" y="16" width="2" height="2"/><rect x="8" y="8" width="4" height="4"/></g>`;
  parts.push(`<g ${enter(1.25)}>${box(PAD, y, cw, cardH)}${target}${pixelText('CURRENT MISSION', PAD + pad + 32, y + 28, 2.5, C.accent).svg}${mission.svg}</g>`);
  const sx2 = PAD + cw + gap;
  let ly = y + 62;
  const study = about.studying.map((s, i) => {
    const para = paragraph(s, { x: sx2 + pad + 22, y: ly, size: BODY, width: cw - 2 * pad - 22, fill: C.muted, boldFill: C.text });
    const bullet = `<rect x="${sx2 + pad}" y="${ly + 10}" width="8" height="8" fill="${C.accent}"/>`;
    ly += studyLines[i].height + 12;
    return bullet + para.svg;
  }).join('');
  const book = `<g transform="translate(${sx2 + pad} ${y + 26})" fill="${C.accent}"><rect x="0" y="2" width="9" height="16"/><rect x="11" y="2" width="9" height="16"/><rect x="2" y="4" width="5" height="1" fill="${C.bg2}"/><rect x="2" y="7" width="5" height="1" fill="${C.bg2}"/><rect x="13" y="4" width="5" height="1" fill="${C.bg2}"/><rect x="13" y="7" width="5" height="1" fill="${C.bg2}"/><rect x="9" y="4" width="2" height="14" fill="${C.accentLo}"/></g>`;
  parts.push(`<g ${enter(1.37)}>${box(sx2, y, cw, cardH)}${book}${pixelText('NOW STUDYING', sx2 + pad + 32, y + 28, 2.5, C.accent).svg}${study}</g>`);
  y += cardH + 44;

  const label = `About me. ${plain(about.lead)} ${plain(about.intro)} ${about.processes.map((p) => `[ ${p.label} ] ${plain(p.text)}`).join(' ')} Current mission: ${plain(about.mission)} Now studying: ${about.studying.map(plain).join('; ')}. ${STAT_LABELS.map(({ key, label: l }) => `${stats[key]} ${statLabel(l, stats[key]).join(' ').toLowerCase()}`).join(', ')}.`;
  return panel({ height: y, label, css, body: parts.join('\n') });
}

// ── Education ───────────────────────────────────────────────────────────────
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
export const monthYear = (ym) => {
  const [year, month] = String(ym).split('-');
  return month ? `${MONTHS[+month - 1]} ${year}` : year;
};
const titleMonth = (ym) => monthYear(ym).replace(/^([A-Z])([A-Z]+)/, (_, a, b) => a + b.toLowerCase());

// Path stops from the entries: each start in date order, then "now" on the
// current entry, then its expected end, still locked.
export function pathStops(education) {
  const sorted = [...education].sort((a, b) => a.start.localeCompare(b.start));
  const stops = sorted.map((e) => ({ date: monthYear(e.start), name: e.short }));
  const current = education.find((e) => e.current);
  if (current) {
    stops.push({ date: 'NOW', name: `${current.short} · ${current.now}`, now: true });
    if (current.end) stops.push({ date: `${monthYear(current.end)}${current.endEstimated ? '?' : ''}`, name: current.goal ?? 'End' });
  }
  return stops;
}

export function renderEducation(education) {
  const css = [];
  const head = heading('MY LEARNING PATH', 'EDUCATION');
  let y = head.bottom;
  const parts = [`<g ${enter(0.05)}>${head.svg}</g>`];
  const stops = pathStops(education);
  const current = education.find((e) => e.current);
  const hud = current ? `CURRENT PHASE: ${current.short} · ${current.now}` : '';
  const scene = pathScene({ x: PAD, y, width: CW, stops, hud });
  css.push(...scene.css);
  parts.push(`<g ${enter(0.2)}>${box(PAD - 8, y - 8, CW + 16, scene.height + 8, { fill: C.bg3 })}${scene.svg}</g>`);
  y += scene.height + 30;

  // One card per entry: the current one first and marked, then newest first.
  const sorted = [...education].sort((a, b) => (b.current ? 1 : 0) - (a.current ? 1 : 0) || b.start.localeCompare(a.start));
  sorted.forEach((e, i) => {
    const h = 132;
    const bx = PAD;
    const when = `${titleMonth(e.start)} – ${e.end ? `${titleMonth(e.end)}${e.endEstimated ? ' (expected)' : ''}` : 'present'}`;
    const marker = e.current ? tag('CURRENT', RIGHT - pixelWidth('CURRENT', 2.5) - 15 - 20, y + 22, { color: C.bg3, plate: C.accent }) : tag('IN PROGRESS', RIGHT - pixelWidth('IN PROGRESS', 2.5) - 15 - 20, y + 22, { color: C.accent });
    const cap = `<g transform="translate(${bx + 24} ${y + 26})" fill="${e.current ? C.accent : C.muted}"><rect x="0" y="4" width="24" height="4"/><rect x="4" y="2" width="16" height="2"/><rect x="8" y="0" width="8" height="2"/><rect x="4" y="8" width="16" height="6"/><rect x="21" y="8" width="2" height="8"/></g>`;
    parts.push(`<g ${enter(0.4 + i * 0.14)}>${box(bx, y, CW, h)}${e.current ? `<rect x="${bx + U}" y="${y + 2 * U}" width="${U}" height="${h - 3 * U}" fill="${C.accent}"/>` : ''}${cap}
${text(bx + 64, y + 42, e.title, BODY, C.text, 'font-weight="700"')}
${text(bx + 64, y + 76, `${e.school} · ${when}`, BODY, C.muted)}
${text(bx + 64, y + 108, e.status, BODY, e.current ? C.accentHi : C.muted)}
${marker.svg}</g>`);
    y += h + 16;
  });
  y += 28;
  const label = `Education. ${sorted.map((e) => `${e.title}, ${e.school}: ${titleMonth(e.start)} to ${e.end ? `${titleMonth(e.end)}${e.endEstimated ? ' (expected)' : ''}` : 'present'}, ${e.status}.`).join(' ')} Path: ${stops.map((s) => `${s.date} ${s.name}`).join(' → ')}.`;
  return panel({ height: y, label, css, body: parts.join('\n') });
}

// ── Certificates (only when profile.json lists some) ────────────────────────
export function renderCertificates(certificates) {
  const head = heading('PROFESSIONAL ACHIEVEMENTS', 'CERTIFICATES');
  let y = head.bottom;
  const parts = [`<g ${enter(0.05)}>${head.svg}</g>`];
  const gap = 20;
  const cols = 2;
  const cw = (CW - gap) / cols;
  const rowsH = [];
  certificates.forEach((c, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const name = paragraph(c.name, { x: 0, y: 0, size: BODY, width: cw - 48, fill: C.text });
    rowsH[row] = Math.max(rowsH[row] ?? 0, name.height + 100);
  });
  const rowY = rowsH.reduce((acc, h, i) => [...acc, acc[i] + h + gap], [y]);
  certificates.forEach((c, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const bx = PAD + col * (cw + gap);
    const by = rowY[row];
    const name = paragraph(c.name, { x: bx + 24, y: by + 20, size: BODY, width: cw - 48, fill: C.text, weight: 700 });
    const year = pixelText(String(c.date).slice(0, 4), bx + cw - 24 - pixelWidth(String(c.date).slice(0, 4), 3), by + rowsH[row] - 44, 3, C.accent);
    parts.push(`<g ${enter(0.2 + i * 0.1)}>${box(bx, by, cw, rowsH[row])}${name.svg}${text(bx + 24, by + rowsH[row] - 26, c.issuer, BODY, C.muted)}${year.svg}</g>`);
  });
  y = rowY[rowY.length - 1] + 24;
  return panel({ height: y, label: `Certificates. ${certificates.map((c) => `${c.name}, ${c.issuer}, ${c.date}.`).join(' ')}`, body: parts.join('\n') });
}

// ── Projects ────────────────────────────────────────────────────────────────
export function renderSectionTitle(eyebrow, title, note) {
  const head = heading(eyebrow, title);
  const line = note ? paragraph(note, { x: PAD, y: head.bottom - 8, size: BODY, width: CW, fill: C.muted }) : null;
  const centered = line ? line.svg.replace(/<text x="[\d.]+"/g, `<text x="${(W - SHADOW) / 2}" text-anchor="middle"`) : '';
  return panel({ height: head.bottom + (line ? line.height + 30 : 10), label: `${title[0]}${title.slice(1).toLowerCase()}${note ? `. ${note}` : ''}`, body: `<g ${enter(0.05)}>${head.svg}</g><g ${enter(0.2)}>${centered}</g>` });
}

export const SHOWCASE_NAME_MAX = 22;
// One live site as a gallery card: the README shows two per row, each at 50%,
// so the card is half a panel wide. A terminal window (title bar with the
// project name, 16:10 screenshot of the live site), then the languages and
// the status. The description goes in the title (the alt text).
export const SHOWCASE_W = 420;
export function renderShowcase({ name, site, description, status, languages }, jpeg) {
  if (name.length > SHOWCASE_NAME_MAX) throw new Error(`showcase name too long (${name.length} > ${SHOWCASE_NAME_MAX}): ${name}`);
  const host = site.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const x0 = 8; // the frame sits 8 px in from each side, so two cards side by side keep a gap
  const fw = SHOWCASE_W - 2 * x0;
  const inner = 22;
  const sw = fw - SHADOW - 2 * inner;
  const bar = { x: x0 + inner, y: 28, h: 32 };
  const shot = { x: bar.x, y: bar.y + bar.h, w: sw, h: Math.round((sw * 10) / 16) }; // 16:10, like the 1280×800 print
  // Title bar: "> NAME" in pixels and three squares on the right; a long
  // name drops to a smaller pixel so the card keeps one height.
  const dots = [C.frameHi, C.muted, C.accent];
  const dotsW = dots.length * 10 + (dots.length - 1) * 6;
  const room = sw - 12 - dotsW - 16;
  const label = `> ${name}`;
  const tp = pixelWidth(label, 2.5) <= room ? 2.5 : 2;
  const title = pixelText(label, bar.x + 12, bar.y + (bar.h - 7 * tp) / 2, tp, C.text);
  const dotSvg = dots.map((c, i) => `<rect x="${bar.x + sw - 12 - dotsW + i * 16}" y="${bar.y + 11}" width="10" height="10" fill="${c}"/>`).join('');
  const fit = (value) => (pixelWidth(value, 2.5) <= sw ? 2.5 : 2);
  const ly = shot.y + shot.h + 22;
  const sy = ly + 7 * 2.5 + 12;
  const H = sy + 7 * 2.5 + 26;
  const langLine = languages.join(' · ');
  const langs = languages.length ? pixelText(langLine, shot.x, ly, fit(langLine), C.muted).svg : '';
  const st = pixelText(status, shot.x, sy, fit(status), C.accent);
  return svgDoc({
    width: SHOWCASE_W,
    height: H,
    label: `${name} (live at ${host}): ${description}`,
    defs: `<clipPath id="shot"><rect x="${shot.x}" y="${shot.y}" width="${shot.w}" height="${shot.h}"/></clipPath>`,
    body: `<g transform="translate(${x0} 0)">${frame(fw, H)}</g>
<g ${enter(0.05)}><path d="${notched(bar.x - U, bar.y - U, sw + 2 * U, bar.h + shot.h + 2 * U, 1)}" fill="${C.line}"/>
<rect x="${bar.x}" y="${bar.y}" width="${sw}" height="${bar.h}" fill="${C.bg3}"/>${title.svg}${dotSvg}
<rect x="${bar.x}" y="${bar.y + bar.h - 2}" width="${sw}" height="2" fill="${C.frame}"/>
<g clip-path="url(#shot)"><image href="data:image/jpeg;base64,${jpeg.toString('base64')}" x="${shot.x}" y="${shot.y}" width="${shot.w}" height="${shot.h}" preserveAspectRatio="xMidYMid slice"/></g></g>
<g ${enter(0.2)}>${langs}${st.svg}</g>`,
  });
}

// ── Stats ───────────────────────────────────────────────────────────────────
// Every word and number is in place from the first frame. Only the art
// moves, terminal style: each language bar loads block by block, the donut
// fills clockwise, and a cursor blinks after each box title.
const BLOCKS = 10;
export const litBlocks = (percent, max) => Math.max(1, Math.round((percent / max) * BLOCKS));
const ON = '@keyframes on{from{opacity:0}to{opacity:1}}';
const appear = (delay) => `style="animation:on .01s ${n(delay)}s both"`;

// A donut drawn on a grid of pixels: each cell takes the color of its slice.
// With sectors, the cells come in that many clockwise groups (for the fill).
export function pixelDonut(cx, cy, slices, colors, { r = 13, inner = 8, u = 5, sectors = 1 } = {}) {
  const total = slices.reduce((s, v) => s + v, 0);
  const groups = Array.from({ length: sectors }, () => new Map());
  for (let j = -r; j < r; j++) {
    for (let i = -r; i < r; i++) {
      const dx = i + 0.5;
      const dy = j + 0.5;
      const d = Math.hypot(dx, dy);
      if (d > r || d < inner) continue;
      const a = (Math.atan2(dx, -dy) + 2 * Math.PI) % (2 * Math.PI); // clockwise from 12 o'clock
      let color = C.bg3;
      if (total) {
        let acc = 0;
        for (let k = 0; k < slices.length; k++) {
          acc += (slices[k] / total) * 2 * Math.PI;
          if (a < acc) { color = colors[k]; break; }
        }
      }
      const byColor = groups[Math.min(sectors - 1, Math.floor((a / (2 * Math.PI)) * sectors))];
      (byColor.get(color) ?? byColor.set(color, []).get(color)).push(`<rect x="${n(cx + i * u)}" y="${n(cy + j * u)}" width="${u}" height="${u}"/>`);
    }
  }
  const svgs = groups.map((byColor) => [...byColor].map(([c, r_]) => `<g fill="${c}">${r_.join('')}</g>`).join(''));
  return sectors === 1 ? svgs[0] : svgs;
}

export function renderStats(langs, slices) {
  const head = heading('BY THE NUMBERS', 'STATS');
  let y = head.bottom;
  const parts = [head.svg];
  const gap = 20;
  const bw = (CW - gap) / 2;
  const rowH = 36;
  // Contributions: legend rows plus the "last 12 months" line, beside the donut.
  const contribH = 66 + (slices.length + 1) * rowH + 18;
  const boxH = Math.max(70 + Math.max(langs.length, 1) * rowH + 6, contribH);
  const boxTitle = (label, x) => {
    const t = pixelText(label, x, y + 28, 2.5, C.accent);
    return `${t.svg}${cursor(x + t.width + 7.5, y + 28, 1.2)}`;
  };

  // Languages: name, a bar of 10 blocks scaled to the top language, the share.
  // The dark blocks are drawn first; the lit ones appear over them in order.
  const max = Math.max(...langs.map((l) => l.percent), 1);
  const rows = langs.map((l, i) => {
    const ry = y + 72 + i * rowH;
    const lit = litBlocks(l.percent, max);
    const block = (b, fill, extra = '') => `<rect x="${PAD + 152 + b * 10}" y="${ry + 5}" width="7" height="14" fill="${fill}"${extra}/>`;
    const base = Array.from({ length: BLOCKS }, (_, b) => block(b, C.bg3)).join('');
    const on = Array.from({ length: lit }, (_, b) => block(b, C.accent, ` ${appear(0.25 + i * 0.12 + b * 0.055)}`)).join('');
    const pctText = `${l.percent.toFixed(1)}%`;
    return `${text(PAD + 22, ry + 20, fit(l.name, 122), BODY, C.text)}${base}${on}${pixelText(pctText, PAD + bw - 22 - pixelWidth(pctText, 2.5), ry + 4, 2.5, C.accentHi).svg}`;
  });
  if (!rows.length) rows.push(text(PAD + 22, y + 92, 'No public code yet.', BODY, C.muted));
  parts.push(`${box(PAD, y, bw, boxH)}${boxTitle('LANGUAGES', PAD + 22)}${rows.join('')}`);

  // Contributions: the empty ring first, the slices filling it clockwise,
  // the total inside and a legend with values.
  const bx = PAD + bw + gap;
  const colors = [C.accent, C.accentHi, C.text, C.frameHi];
  const total = slices.reduce((s, v) => s + v.value, 0);
  const share = (v) => (total ? (v / total) * 100 : 0).toFixed(1);
  const du = 4;
  const dr = 13;
  const legendTop = y + 66;
  const dcx = bx + 22 + dr * du;
  const dcy = legendTop + 76;
  const ring = pixelDonut(dcx, dcy, [], colors, { r: dr, inner: 8, u: du });
  const fill = total
    ? pixelDonut(dcx, dcy, slices.map((s) => s.value), colors, { r: dr, inner: 8, u: du, sectors: 16 }).map((svg, k) => `<g ${appear(0.3 + k * 0.04)}>${svg}</g>`).join('')
    : '';
  // The total sits in the hole; its label goes under the ring.
  const tp = String(total).length > 3 ? 2.5 : 3;
  const tot = pixelText(String(total), dcx - pixelWidth(String(total), tp) / 2, dcy - 3.5 * tp, tp, C.text);
  const totLabel = pixelText('TOTAL', dcx - pixelWidth('TOTAL', 2.5) / 2, dcy + dr * du + 12, 2.5, C.muted);
  const lx = bx + 22 + 2 * dr * du + 20;
  const legend = slices.map((s, i) => {
    const ly = legendTop + i * rowH;
    const value = pixelText(String(s.value), bx + bw - 22 - pixelWidth(String(s.value), 2.5), ly + 6, 2.5, C.accentHi);
    const room = bw - 22 - pixelWidth(String(s.value), 2.5) - 10 - (lx + 20 - bx);
    return `<rect x="${lx}" y="${ly + 6}" width="12" height="12" fill="${colors[i]}"/><rect x="${lx}" y="${ly + 6}" width="12" height="12" fill="none" stroke="${C.line}" stroke-width="2"/>${text(lx + 20, ly + 20, fit(s.label, room), BODY, C.text)}${value.svg}`;
  }).join('');
  const note = text(lx, legendTop + slices.length * rowH + 20, 'last 12 months', BODY, C.muted);
  parts.push(`${box(bx, y, bw, boxH)}${boxTitle('CONTRIBUTIONS', bx + 22)}${ring}${fill}${tot.svg}${totLabel.svg}${legend}${note}`);
  y += boxH + 40;

  const label = `Stats. Languages: ${langs.map((l) => `${l.name} ${l.percent.toFixed(1)}%`).join(', ') || 'no public code yet'}. Contributions in the last 12 months: ${total} in total — ${slices.map((s) => `${s.label} ${s.value} (${share(s.value)}%)`).join(', ')}.`;
  return panel({ height: y, label, css: [ON, BLINK], body: parts.join('\n') });
}

// ── Snake ───────────────────────────────────────────────────────────────────
// The Platane/snk snake goes in as nested markup: drawn as an <image> inside
// another SVG it would stay frozen.
export function wrapSnake(snakeSvg) {
  const clean = snakeSvg.replace(/^<\?xml[^>]*>\s*/, '');
  const root = clean.match(/^<svg[^>]*>/);
  const viewBox = root?.[0].match(/viewBox="([^"]+)"/)?.[1];
  if (!viewBox) throw new Error('snake SVG without viewBox');
  const [, , vw, vh] = viewBox.split(/[\s,]+/).map(Number);
  const head = heading('LAST 12 MONTHS', 'CONTRIBUTION SNAKE');
  const h = Math.round((CW * vh) / vw);
  const y = head.bottom;
  const nested = clean.replace(root[0], `<svg x="${PAD}" y="${y}" width="${CW}" height="${h}" viewBox="${viewBox}">`).replace(/<desc>[\s\S]*?<\/desc>/, '');
  return panel({
    height: y + h + 40,
    label: 'Snake eating my GitHub contribution graph',
    body: `<g ${enter(0.05)}>${head.svg}</g>\n${nested}`,
  });
}

// ── Contact ─────────────────────────────────────────────────────────────────
export function renderContact(contact) {
  const head = heading("LET'S TALK", 'CONTACT');
  const y = head.bottom;
  const line = paragraph(contact.text, { x: 0, y, size: BODY, width: CW - 200, fill: C.muted });
  const centered = line.svg.replace(/<text x="[\d.]+"/g, `<text x="${(W - SHADOW) / 2}" text-anchor="middle"`);
  // A floating pixel envelope with a heart seal.
  const env = [
    [0, 0, 22, 1], [0, 1, 1, 14], [21, 1, 1, 14], [0, 15, 22, 1],
    [1, 1, 1, 1], [2, 2, 1, 1], [3, 3, 1, 1], [4, 4, 1, 1], [5, 5, 1, 1], [6, 6, 1, 1], [7, 7, 1, 1], [8, 8, 1, 1], [9, 9, 4, 1],
    [20, 1, 1, 1], [19, 2, 1, 1], [18, 3, 1, 1], [17, 4, 1, 1], [16, 5, 1, 1], [15, 6, 1, 1], [14, 7, 1, 1], [13, 8, 1, 1],
  ];
  const heart = [[9, 10, 1, 1], [12, 10, 1, 1], [8, 11, 6, 1], [9, 12, 4, 1], [10, 13, 2, 1]];
  const ex = (W - SHADOW) / 2 - 33;
  const ey = y + line.height + 22;
  const envelope = `<g transform="translate(${ex} ${ey})"><g style="animation:float 3.6s ease-in-out infinite"><g transform="scale(3)"><rect x="1" y="1" width="20" height="14" fill="${C.text}"/><g fill="${C.line}">${env.map(([a, b, c, d]) => `<rect x="${a}" y="${b}" width="${c}" height="${d}"/>`).join('')}</g><g fill="${C.accent}">${heart.map(([a, b, c, d]) => `<rect x="${a}" y="${b}" width="${c}" height="${d}"/>`).join('')}</g></g></g></g>`;
  const height = ey + 48 + 40;
  return panel({
    height,
    label: `Contact. ${contact.text}`,
    css: ['@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}'],
    body: `<g ${enter(0.05)}>${head.svg}</g><g ${enter(0.2)}>${centered}</g><g ${enter(0.35)}>${envelope}${star(ex - 30, ey + 10, 3, C.accentHi)}${star(ex + 96, ey + 30, 3, C.accent)}</g>`,
  });
}
