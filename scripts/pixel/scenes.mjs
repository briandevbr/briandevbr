// The two animated pixel scenes: the developer setup (About) and the level
// path the mini avatar walks (Education). Both loop gently, move only with
// transform and opacity, and rest on a finished frame under reduced motion.
import { AVATAR, spriteSvg } from './sprite.mjs';
import { C, PROPS, pixelText, pixelWidth, star, text } from './kit.mjs';

const n = (v) => +(+v).toFixed(2);
const pct = (t, total) => `${+((t / total) * 100).toFixed(3)}%`;

// Rectangles in art pixels: [x, y, w, h, color].
const rects = (list) => list.map(([x, y, w, h, fill]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`).join('');

// ── Setup scene ─────────────────────────────────────────────────────────────
// 80 × 62 art pixels: wall with a window and a poster, a desk with a monitor
// typing and scrolling code, a mug with steam, a plant swaying and a PC whose
// lights blink.
export const SETUP = { cols: 80, rows: 62 };

// Code lines as token runs [indent, len, len, …]; colors cycle per token.
const CODE = [
  [0, 5, 7, 3], [2, 6, 9], [2, 4, 5, 6], [4, 8, 4], [4, 3, 10], [2, 2], [0, 1],
  [0, 6, 6, 2], [2, 7, 3, 5], [4, 9], [4, 5, 6], [2, 3, 8], [0, 2],
];

function codeScreen(x, y, w, h, uid) {
  // R rows already typed above the current one; the block scrolls one row per
  // step, and line j is typed (scaleX in steps) when it reaches the current row.
  const ROW = 3;
  const R = 5;
  const N = CODE.length;
  const STEP = 1.5;
  const TYPE = 0.8;
  const SCROLL = 0.38;
  const total = N * STEP;
  const tokenColors = [C.accent, C.text, C.accentHi, C.muted];
  const css = [];
  const lines = [];
  for (let j = 0; j < N + R + 1; j++) {
    const [indent, ...tokens] = CODE[j % N];
    let cx = x + 4 + indent;
    const bars = tokens.map((len, t) => {
      const bar = `<rect x="${cx}" y="${y + 2 + j * ROW}" width="${Math.min(len, x + w - 2 - cx)}" height="1" fill="${tokenColors[(t + j) % tokenColors.length]}"/>`;
      cx += len + 1;
      return bar;
    }).join('');
    const gutter = `<rect x="${x + 1}" y="${y + 2 + j * ROW}" width="1" height="1" fill="${C.muted}" fill-opacity=".5"/>`;
    if (j < R) {
      lines.push(gutter + bars);
    } else {
      const typedAt = (j - R) * STEP;
      const len = tokens.reduce((a, b) => a + b + 1, indent);
      css.push(`@keyframes ${uid}l${j}{0%{transform:scaleX(0)}${pct(typedAt, total)}{transform:scaleX(0);animation-timing-function:steps(${Math.max(2, Math.round(len / 2))},end)}${pct(typedAt + TYPE, total)}{transform:scaleX(1)}100%{transform:scaleX(1)}}`);
      lines.push(`${gutter}<g style="transform-box:fill-box;transform-origin:left center;animation:${uid}l${j} ${total}s linear infinite">${bars}</g>`);
    }
  }
  // Scroll keyframes: hold while typing, then ease up one row.
  let frames = '0%{transform:translateY(0)}';
  for (let k = 0; k < N; k++) {
    const start = k * STEP + TYPE + 0.25;
    frames += `${pct(start, total)}{transform:translateY(${-k * ROW}px);animation-timing-function:cubic-bezier(.45,0,.55,1)}${pct(start + SCROLL, total)}{transform:translateY(${-(k + 1) * ROW}px)}`;
  }
  css.push(`@keyframes ${uid}sc{${frames}100%{transform:translateY(${-N * ROW}px)}}`);
  // Cursor on the current row.
  css.push(`@keyframes ${uid}cur{0%,100%{opacity:1}50%{opacity:.1}}`);
  const cursorY = y + 2 + R * ROW;
  return {
    css,
    svg: `<clipPath id="${uid}scr"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>
<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PROPS.screen}"/>
<g clip-path="url(#${uid}scr)"><g style="animation:${uid}sc ${total}s linear infinite">${lines.join('')}</g>
<rect x="${x + w - 5}" y="${cursorY - 1}" width="2" height="3" fill="${C.accentHi}" style="animation:${uid}cur 1.1s ease-in-out infinite"/></g>
<rect x="${x}" y="${y + h - 3}" width="${w}" height="3" fill="${PROPS.screenBar}"/>
<rect x="${x + 2}" y="${y + h - 2}" width="6" height="1" fill="${C.accent}"/><rect x="${x + w - 9}" y="${y + h - 2}" width="7" height="1" fill="${C.muted}" fill-opacity=".6"/>`,
  };
}

export function setupScene({ x, y, s, uid = 'su' }) {
  const P = PROPS;
  const css = [];
  const wall = rects([
    [0, 0, 80, 44, C.bg2], [0, 40, 80, 2, C.bg3],
    // window with a night sky and the moon
    [5, 6, 20, 18, P.frameDark], [6, 7, 18, 16, C.bg3], [15, 7, 1, 16, P.frameDark], [6, 15, 18, 1, P.frameDark],
    [19, 9, 3, 3, P.moon], [21, 9, 1, 1, C.bg3], [8, 9, 1, 1, C.accentHi], [12, 18, 1, 1, C.muted], [9, 20, 1, 1, C.accentHi], [21, 19, 1, 1, C.muted],
    [4, 24, 22, 2, P.frameDark],
    // poster with "</>"
    [58, 6, 16, 13, P.frameDark], [59, 7, 14, 11, C.bg3],
    [61, 11, 1, 1, C.accent], [62, 10, 1, 1, C.accent], [62, 12, 1, 1, C.accent], [63, 9, 1, 1, C.accent], [63, 13, 1, 1, C.accent],
    [65, 13, 1, 1, C.accentHi], [66, 11, 1, 2, C.accentHi], [67, 9, 1, 2, C.accentHi],
    [70, 11, 1, 1, C.accent], [69, 10, 1, 1, C.accent], [69, 12, 1, 1, C.accent], [68, 9, 1, 1, C.accent], [68, 13, 1, 1, C.accent],
  ]);
  const desk = rects([
    [0, 44, 80, 18, C.bg3], [0, 44, 80, 1, C.frame],
    [1, 42, 78, 2, P.woodTop], [1, 44, 78, 3, P.wood], [1, 47, 78, 1, P.woodDark],
    [3, 48, 3, 14, P.wood], [3, 48, 1, 14, P.woodDark], [74, 48, 3, 14, P.wood], [76, 48, 1, 14, P.woodDark],
  ]);
  const monitor = rects([
    [21, 12, 38, 26, P.case], [22, 13, 36, 24, P.caseDark],
    [37, 38, 6, 2, P.case], [33, 40, 14, 2, P.caseLight], [33, 41, 14, 1, P.case],
    [39, 37, 2, 1, C.accent],
  ]);
  const code = codeScreen(23, 14, 34, 22, uid);
  css.push(...code.css);
  const keyboard = rects([[25, 40, 6, 2, P.caseLight]]) + rects([
    [48, 39, 4, 3, P.caseLight], [49, 40, 2, 1, P.case],
  ]);
  // Mug and its steam.
  const mug = rects([
    [12, 36, 6, 6, P.mug], [12, 36, 6, 1, P.coffee], [17, 37, 1, 4, P.mugShade], [18, 37, 2, 1, P.mug], [19, 38, 1, 2, P.mug], [18, 40, 2, 1, P.mug],
    [13, 41, 4, 1, P.mugShade], [14, 38, 2, 2, C.accent],
  ]);
  css.push(`@keyframes ${uid}st{0%{opacity:0;transform:translateY(2px)}35%{opacity:.85}100%{opacity:0;transform:translateY(-7px)}}`);
  const steam = [[13, 0], [15, 0.9], [17, 1.8]].map(([sx, d]) =>
    `<g style="animation:${uid}st 2.7s ease-in-out ${d}s infinite">${rects([[sx, 32, 1, 2, P.steam], [sx + 1, 30, 1, 2, P.steam], [sx, 28, 1, 2, P.steam]])}</g>`).join('');
  // Plant: pot, then three layers of leaves that sway by smaller amounts lower down.
  const pot = rects([[3, 36, 8, 6, P.pot], [3, 36, 8, 1, P.potLight], [9, 37, 2, 5, P.potDark], [4, 41, 6, 1, P.potDark]]);
  const leaves = [
    { amp: 0.4, art: [[6, 31, 2, 5, P.leafDark], [4, 33, 2, 3, P.leaf], [8, 32, 3, 3, P.leaf]] },
    { amp: 0.9, art: [[3, 28, 3, 3, P.leaf], [9, 27, 3, 3, P.leafDark], [6, 27, 2, 4, P.leaf], [2, 30, 2, 2, P.leafDark]] },
    { amp: 1.5, art: [[5, 23, 2, 4, P.leafLight], [8, 24, 2, 3, P.leaf], [3, 25, 2, 2, P.leaf], [10, 25, 2, 2, P.leafLight]] },
  ].map((l, i) => {
    css.push(`@keyframes ${uid}lf${i}{0%,100%{transform:translateX(${-l.amp}px)}50%{transform:translateX(${l.amp}px)}}`);
    return `<g style="animation:${uid}lf${i} 3.6s ease-in-out ${i * 0.18}s infinite">${rects(l.art)}</g>`;
  }).join('');
  // PC tower with lights.
  const tower = rects([
    [62, 20, 13, 22, P.case], [63, 21, 11, 20, P.caseDark], [64, 23, 9, 1, P.case], [64, 26, 9, 1, P.case],
    [64, 34, 9, 1, P.caseLight], [64, 36, 9, 1, P.caseLight], [64, 38, 9, 1, P.caseLight],
  ]);
  css.push(`@keyframes ${uid}led{0%,100%{opacity:1}50%{opacity:.15}}`);
  const leds = [[65, 29, C.accent, 1.3, 0], [68, 29, P.ledGreen, 2.1, 0.4], [71, 29, C.accentHi, 0.9, 0.2]].map(([lx, ly, color, dur, d]) =>
    `<rect x="${lx}" y="${ly}" width="2" height="2" fill="${color}" style="animation:${uid}led ${dur}s ease-in-out ${d}s infinite"/>`).join('');

  return {
    css,
    svg: `<g transform="translate(${n(x)} ${n(y)}) scale(${s})">${wall}${desk}${monitor}${code.svg}${keyboard}${pot}${leaves}${mug}${steam}${tower}${leds}</g>`,
    width: SETUP.cols * s,
    height: SETUP.rows * s,
  };
}

// ── Level path ──────────────────────────────────────────────────────────────
// Milestones on a path. The mini avatar walks from the first to the "now"
// stop, each milestone lights up when he reaches it and the XP bar fills with
// him; the last stop (the expected end) stays locked.
export const PATH = { height: 268 };

// A hill skyline with a small colonial church, a nod to Olinda.
function backdrop(x, y, width, groundY) {
  const k = width / 744;
  const hill = `<path d="M${x} ${groundY - 20}h${n(60 * k)}v-8h${n(70 * k)}v-8h${n(90 * k)}v8h${n(60 * k)}v10h${n(80 * k)}v-14h${n(70 * k)}v-10h${n(110 * k)}v12h${n(90 * k)}v10h${n(width - 630 * k)}V${groundY}H${x}Z" fill="${C.bg2}"/>`;
  const cx = x + 520 * k;
  const top = groundY - 54;
  const church = `<g fill="${C.frame}"><rect x="${n(cx)}" y="${top + 14}" width="44" height="24"/><rect x="${n(cx + 4)}" y="${top + 4}" width="12" height="12"/><rect x="${n(cx + 28)}" y="${top + 4}" width="12" height="12"/><rect x="${n(cx + 6)}" y="${top}" width="8" height="4"/><rect x="${n(cx + 30)}" y="${top}" width="8" height="4"/><rect x="${n(cx + 9)}" y="${top - 8}" width="2" height="8"/><rect x="${n(cx + 33)}" y="${top - 8}" width="2" height="8"/><rect x="${n(cx + 7)}" y="${top - 6}" width="6" height="2"/><rect x="${n(cx + 31)}" y="${top - 6}" width="6" height="2"/><rect x="${n(cx + 16)}" y="${top + 8}" width="12" height="6"/></g><g fill="${C.bg3}"><rect x="${n(cx + 19)}" y="${top + 26}" width="6" height="12"/><rect x="${n(cx + 8)}" y="${top + 8}" width="4" height="4"/><rect x="${n(cx + 32)}" y="${top + 8}" width="4" height="4"/></g>`;
  const houses = [[-150, 18, 14], [-128, 22, 10], [80, 20, 12], [100, 16, 16]].map(([dx, w, h]) =>
    `<rect x="${n(cx + dx)}" y="${groundY - 28 - h + 8}" width="${w}" height="${h}" fill="${C.frame}"/><rect x="${n(cx + dx + 3)}" y="${groundY - 28 - h + 12}" width="3" height="3" fill="${C.accentLo}"/>`).join('');
  return `${church}${houses}${hill}`;
}

export function pathScene({ x, y, width, stops, hud = '', uid = 'pa' }) {
  const css = [];
  const s = 3; // mini avatar scale
  const groundY = y + 176;
  const first = x + 70;
  const last = x + width - 70;
  const gap = (last - first) / (stops.length - 1);
  const pos = stops.map((_, i) => first + i * gap);
  const nowIndex = stops.findIndex((st) => st.now);
  const walkTo = nowIndex >= 0 ? nowIndex : stops.length - 1;

  // Timeline: walk between consecutive stops, pause at each, rest at "now",
  // then fade out and start again.
  const WALK = 1.9;
  const PAUSE = 1.1;
  const REST = 3.6;
  const arrive = [0.7];
  for (let i = 1; i <= walkTo; i++) arrive.push(arrive[i - 1] + PAUSE + WALK);
  const outAt = arrive[walkTo] + REST;
  const total = outAt + 1.2;
  const at = (t) => pct(t, total);

  // Sky, hills and the road.
  const stars = [[40, 84], [150, 100], [300, 78], [420, 104], [610, 86], [700, 108], [250, 120], [520, 118]]
    .map(([sx, sy], i) => star(x + sx * (width / 744), y + sy, i % 2 ? 2 : 3, i % 3 ? C.muted : C.accentHi)).join('');
  const hills = backdrop(x, y, width, groundY);
  const road = `<rect x="${x}" y="${groundY}" width="${width}" height="10" fill="${C.bg3}"/>
<rect x="${x}" y="${groundY}" width="${width}" height="2" fill="${C.frame}"/>
${Array.from({ length: Math.floor(width / 24) }, (_, i) => `<rect x="${x + 6 + i * 24}" y="${groundY + 5}" width="12" height="2" fill="${C.frame}"/>`).join('')}`;
  const hudSvg = hud ? pixelText(hud, x + 18, y + 16, 2.5, C.accent).svg : '';

  // Stops: a stone that lights when reached, the date above, the name below.
  const stopSvg = stops.map((st, i) => {
    const cx = pos[i];
    const locked = i > walkTo;
    const stone = `<rect x="${cx - 16}" y="${groundY - 6}" width="32" height="12" fill="${C.line}"/><rect x="${cx - 12}" y="${groundY - 10}" width="24" height="4" fill="${C.line}"/>
<rect x="${cx - 12}" y="${groundY - 6}" width="24" height="8" fill="${C.frame}"/><rect x="${cx - 8}" y="${groundY - 8}" width="16" height="2" fill="${C.frameHi}"/>`;
    let lit = '';
    if (!locked) {
      const on = arrive[i];
      css.push(`@keyframes ${uid}s${i}{0%{opacity:0}${at(on - 0.01)}{opacity:0}${at(on + 0.35)}{opacity:1}${at(outAt)}{opacity:1}${at(outAt + 0.8)}{opacity:0}100%{opacity:0}}`);
      lit = `<g style="animation:${uid}s${i} ${n(total)}s linear infinite"><rect x="${cx - 12}" y="${groundY - 6}" width="24" height="8" fill="${C.accent}"/><rect x="${cx - 8}" y="${groundY - 8}" width="16" height="2" fill="${C.accentHi}"/>
<rect x="${cx - 2}" y="${groundY - 30}" width="4" height="4" fill="${C.accentHi}" opacity=".9"/><rect x="${cx - 10}" y="${groundY - 22}" width="4" height="4" fill="${C.accent}" opacity=".8"/><rect x="${cx + 6}" y="${groundY - 24}" width="4" height="4" fill="${C.accent}" opacity=".8"/></g>`;
    }
    const lock = locked
      ? `<rect x="${cx - 6}" y="${groundY - 30}" width="12" height="9" fill="${C.muted}"/><rect x="${cx - 4}" y="${groundY - 36}" width="8" height="2" fill="${C.muted}"/><rect x="${cx - 4}" y="${groundY - 36}" width="2" height="6" fill="${C.muted}"/><rect x="${cx + 2}" y="${groundY - 36}" width="2" height="6" fill="${C.muted}"/><rect x="${cx - 1}" y="${groundY - 27}" width="2" height="3" fill="${C.bg}"/>`
      : '';
    const dp = 2.5;
    const date = pixelText(st.date, cx - pixelWidth(st.date, dp) / 2, y + 52, dp, st.now ? C.accent : locked ? C.muted : C.text);
    const name = text(cx, groundY + 42, st.name, 22, locked ? C.muted : C.text, `text-anchor="middle"${st.now ? ' font-weight="700"' : ''}`);
    return `${stone}${lit}${lock}${date.svg}${name}`;
  }).join('\n');

  // XP bar under the path: fills from the first stop to "now" as he walks.
  const barY = groundY + 58;
  const barX = pos[0];
  const barW = pos[pos.length - 1] - pos[0];
  const fill = pos[walkTo] - pos[0];
  let xp = `0%{transform:scaleX(0)}${at(arrive[0])}{transform:scaleX(0)}`;
  for (let i = 1; i <= walkTo; i++) {
    xp += `${at(arrive[i] - WALK)}{transform:scaleX(${n((pos[i - 1] - pos[0]) / fill)});animation-timing-function:cubic-bezier(.45,0,.55,1)}${at(arrive[i])}{transform:scaleX(${n((pos[i] - pos[0]) / fill)})}`;
  }
  xp += `${at(outAt)}{transform:scaleX(1)}${at(outAt + 0.8)}{transform:scaleX(0)}100%{transform:scaleX(0)}`;
  css.push(`@keyframes ${uid}xp{${xp}}`);
  const segs = Math.floor(barW / 12);
  const xpBar = `<rect x="${barX - 4}" y="${barY - 4}" width="${barW + 8}" height="20" fill="${C.line}"/>
<rect x="${barX}" y="${barY}" width="${barW}" height="12" fill="${C.bg3}"/>
<g style="transform-box:fill-box;transform-origin:left center;animation:${uid}xp ${n(total)}s linear infinite"><rect x="${barX}" y="${barY}" width="${fill}" height="12" fill="${C.accent}"/><rect x="${barX}" y="${barY}" width="${fill}" height="3" fill="${C.accentHi}"/></g>
${Array.from({ length: segs }, (_, i) => `<rect x="${barX + 11 + i * 12}" y="${barY}" width="1" height="12" fill="${C.bg3}" fill-opacity=".7"/>`).join('')}`;

  // The walker: idle frame at rest, the two steps alternating while moving.
  const F = AVATAR.mini.frames;
  const mw = AVATAR.mini.width * s;
  const mh = AVATAR.mini.height * s;
  const restX = pos[walkTo];
  let move = `0%{transform:translateX(${n(pos[0] - restX)}px)}`;
  for (let i = 1; i <= walkTo; i++) {
    move += `${at(arrive[i] - WALK)}{transform:translateX(${n(pos[i - 1] - restX)}px);animation-timing-function:cubic-bezier(.45,0,.55,1)}${at(arrive[i])}{transform:translateX(${n(pos[i] - restX)}px)}`;
  }
  move += '100%{transform:translateX(0)}';
  css.push(`@keyframes ${uid}mv{${move}}`);
  css.push(`@keyframes ${uid}fd{0%{opacity:0}${at(0.5)}{opacity:1}${at(outAt)}{opacity:1}${at(outAt + 0.8)}{opacity:0}100%{opacity:0}}`);
  // Leg frames: during each walk, alternate stepL/stepR every 0.24 s.
  const STEP = 0.24;
  const frameKeys = (which) => {
    let k = '0%{opacity:0}';
    for (let i = 1; i <= walkTo; i++) {
      const from = arrive[i] - WALK;
      for (let t = from, f = 0; t < arrive[i] - 0.05; t += STEP, f++) {
        const on = (f % 2 === 0) === (which === 'L');
        k += `${at(t)}{opacity:${on ? 1 : 0}}${at(Math.min(t + STEP, arrive[i]) - 0.001)}{opacity:${on ? 1 : 0}}`;
      }
      k += `${at(arrive[i])}{opacity:0}`;
    }
    return `${k}100%{opacity:0}`;
  };
  css.push(`@keyframes ${uid}fl{${frameKeys('L')}}@keyframes ${uid}fr{${frameKeys('R')}}`);
  const idleKeys = (() => {
    let k = '0%{opacity:1}';
    for (let i = 1; i <= walkTo; i++) k += `${at(arrive[i] - WALK)}{opacity:1}${at(arrive[i] - WALK + 0.001)}{opacity:0}${at(arrive[i] - 0.001)}{opacity:0}${at(arrive[i])}{opacity:1}`;
    return `${k}100%{opacity:1}`;
  })();
  css.push(`@keyframes ${uid}fi{${idleKeys}}`);
  const sprite = (rows) => spriteSvg(rows, AVATAR.palette);
  const walker = `<g transform="translate(${n(restX - mw / 2)} ${n(groundY - mh + 6)})"><g style="animation:${uid}mv ${n(total)}s linear infinite"><g style="animation:${uid}fd ${n(total)}s linear infinite">
<rect x="${mw / 2 - 24}" y="${mh - 8}" width="48" height="6" fill="#000" fill-opacity=".3"/>
<g transform="scale(${s})"><g style="animation:${uid}fi ${n(total)}s linear infinite">${sprite(F.idle)}</g><g style="opacity:0;animation:${uid}fl ${n(total)}s linear infinite">${sprite(F.stepL)}</g><g style="opacity:0;animation:${uid}fr ${n(total)}s linear infinite">${sprite(F.stepR)}</g></g>
</g></g></g>`;

  const label = pixelText('XP', barX - 52, barY - 2.5, 2.5, C.accent);
  return {
    css,
    svg: `${stars}${hills}${road}${hudSvg}\n${stopSvg}\n${xpBar}${label.svg}\n${walker}`,
    height: PATH.height,
  };
}
