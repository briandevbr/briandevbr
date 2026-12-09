import test from 'node:test';
import assert from 'node:assert/strict';
import { C, GLYPHS, THEME, THEMES, W, checkPixel, measure, paragraph, pixelText, pixelWidth, snkColorParams, svgDoc, useTheme, wrapRich } from '../pixel/kit.mjs';

const ROLES = ['label', 'bg', 'bg2', 'bg3', 'line', 'frame', 'frameHi', 'text', 'muted', 'accent', 'accentHi', 'accentLo'];

test('the active theme is one line and exists', () => {
  assert.ok(THEMES[THEME], THEME);
  assert.equal(C, THEMES[THEME]);
});

test('every theme fills every color role', () => {
  assert.deepEqual(Object.keys(THEMES).sort(), ['amber', 'electric', 'sakura', 'terminal']);
  for (const [name, theme] of Object.entries(THEMES)) {
    for (const role of ROLES) assert.ok(theme[role], `${name}.${role}`);
    for (const role of ROLES.slice(1)) assert.match(theme[role], /^#[0-9a-f]{6}$/i, `${name}.${role}`);
    assert.equal(theme.snake.levels.length, 5, `${name} snake levels`);
    assert.match(theme.snake.snake, /^#[0-9a-f]{6}$/i);
  }
});

test('text and accent stand out from the panel background', () => {
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const [name, t] of Object.entries(THEMES)) {
    assert.ok(contrast(t.text, t.bg) >= 7, `${name} text`);
    assert.ok(contrast(t.muted, t.bg) >= 4.5, `${name} muted`);
    assert.ok(contrast(t.accent, t.bg) >= 4.5, `${name} accent`);
  }
});

test('useTheme switches the colors and rejects unknown names', () => {
  try {
    assert.equal(useTheme('amber'), THEMES.amber);
    assert.equal(C, THEMES.amber);
    assert.throws(() => useTheme('neon'), /Unknown theme: neon/);
  } finally {
    useTheme(THEME);
  }
});

test('snake colors come from the theme', () => {
  assert.equal(snkColorParams(THEMES.terminal), 'color_snake=#8cffa8&color_dots=#0a1f12,#0e4429,#006d32,#26a641,#39d353');
});

test('every pixel glyph is 5 columns by 7 rows, or 11 for a full-height accent', () => {
  for (const [ch, glyph] of Object.entries(GLYPHS)) {
    const rows = glyph.split(' ');
    assert.ok(rows.length === 7 || (rows.length === 11 && /[ÓÕÇ]/.test(ch)), ch);
    rows.forEach((r) => assert.match(r, /^[01]{5}$/, ch));
  }
});

// Ó, Õ and Ç keep the capital's full 7 rows: the accent goes 2 units above
// the cap line, the cedilla 2 below the baseline. Other text is unchanged.
test('accented capitals are drawn full height, around the cap line', () => {
  const ys = (svg) => [...svg.matchAll(/<rect x="\d+" y="(-?\d+)" width="\d+" height="(\d+)"/g)].map((m) => [+m[1], +m[1] + +m[2]]);
  const tall = ys(pixelText('PRÓXIMOS', 0, 0, 1, '#fff').svg);
  assert.equal(Math.min(...tall.map(([a]) => a)), -2);
  assert.equal(Math.max(...tall.map(([, b]) => b)), 7);
  assert.equal(Math.max(...ys(pixelText('AÇO', 0, 0, 1, '#fff').svg).map(([, b]) => b)), 9);
  assert.ok(ys(pixelText('PROXIMOS', 0, 0, 1, '#fff').svg).every(([a, b]) => a >= 0 && b <= 7));
  assert.equal(pixelText('PRÓXIMOS', 0, 0, 2, '#fff').height, 14);
});

test('pixel text measures 6 columns per character', () => {
  assert.equal(pixelWidth('AB', 3), 33);
  const t = pixelText('Hi!', 0, 0, 2, '#fff');
  assert.equal(t.width, 34);
  assert.equal(t.height, 14);
  assert.throws(() => checkPixel('Olá', 'hero.label'), /hero\.label: "Á" is not in the pixel font/);
});

test('paragraphs wrap inside their width', () => {
  const source = 'Node.js, Express and the terminal — one **small tested module** at a time.';
  const lines = wrapRich(source, 22, 200);
  assert.ok(lines.length > 1);
  for (const line of lines) {
    const width = line.reduce((sum, run) => sum + measure(run.text, 22, run.bold), 0);
    assert.ok(width <= 200 + 0.5, JSON.stringify(line));
  }
  assert.equal(lines.flat().map((r) => r.text).join(' ').replace(/\s+/g, ' '), source.replace(/\*\*/g, ''));
  assert.equal(paragraph(source, { x: 0, y: 0, size: 22, width: 200, fill: '#fff' }).lines, lines.length);
});

// Panels are 840 wide and shown at 100%: on a 390 px phone the reading text
// must stay at about 10 px.
test('reading text stays legible at phone width', () => {
  assert.ok((22 * 390) / W >= 10);
});

test('documents are labelled images with reduced motion', () => {
  const svg = svgDoc({ height: 10, label: 'A & B', body: '' });
  assert.match(svg, /role="img"/);
  assert.match(svg, /aria-label="A &#38; B"/);
  assert.match(svg, /<title>A &#38; B<\/title>/);
  assert.match(svg, /shape-rendering="crispEdges"/);
  assert.match(svg, /@media \(prefers-reduced-motion: reduce\)\{\*\{animation:none!important\}\}/);
});

test('lowercase is drawn only when the text keeps its case', () => {
  assert.notEqual(pixelText('Brian', 0, 0, 1, '#000', { keepCase: true }).svg, pixelText('BRIAN', 0, 0, 1, '#000').svg);
  assert.equal(pixelText('Brian', 0, 0, 1, '#000').svg, pixelText('BRIAN', 0, 0, 1, '#000').svg);
  assert.doesNotThrow(() => checkPixel("Hi, I'm Brian", 'hero.greeting', { keepCase: true }));
  assert.throws(() => checkPixel('Olá', 'hero.greeting', { keepCase: true }), /hero\.greeting: "á" is not in the pixel font \(use A-Z, a-z, /);
});
