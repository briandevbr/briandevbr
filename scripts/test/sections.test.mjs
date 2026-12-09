import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { BUTTONS, HERO, LINK_BUTTON_SIZE, ORBIT, ORBIT_SYMBOLS, renderButton, renderHero, renderNavItem } from '../pixel/hero.mjs';
import { ICONS, iconFor } from '../pixel/icons.mjs';
import { PAD, SHADOW, U, W, plain } from '../pixel/kit.mjs';
import { SHOWCASE_W, litBlocks, pathStops, renderAbout, renderCertificates, renderContact, renderEducation, renderSectionTitle, renderShowcase, renderStack, renderStats, wrapSnake } from '../pixel/sections.mjs';

const PROFILE = JSON.parse(await readFile(new URL('../../profile.json', import.meta.url), 'utf8'));
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
const STATS = { repos: 12, contributions: 352, sites: 3 };
const LANGS = [{ name: 'JavaScript', percent: 60 }, { name: 'PowerShell', percent: 25 }, { name: 'Jupyter Notebook', percent: 15 }];
const SLICES = [{ label: 'Commits', value: 318 }, { label: 'Pull requests', value: 14 }, { label: 'Issues', value: 6 }, { label: 'Other', value: 14 }];
const SNAKE = '<?xml version="1.0"?><svg viewBox="-16 -32 880 192" width="880" height="192" xmlns="http://www.w3.org/2000/svg"><desc>Generated with https://github.com/Platane/snk</desc><rect width="12" height="12"/></svg>';
const PROJECT = { name: 'editorial-da-mentira', site: 'https://daviperrelli15.github.io/editorial-da-mentira/', description: 'Browser game about fake news.', status: 'Team game', languages: ['JavaScript', 'HTML'] };

// The words a reader sees: the content of every <text>, tags and entities removed.
const words = (svg) => [...svg.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)]
  .map((m) => m[1].replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, c) => String.fromCharCode(+c)))
  .join(' ').replace(/\s+/g, ' ');
const viewBox = (svg) => svg.match(/viewBox="0 0 (\d+) (\d+(?:\.\d+)?)"/).slice(1).map(Number);

const PANELS = {
  hero: renderHero(PROFILE),
  stack: renderStack(PROFILE.stack),
  about: renderAbout(PROFILE.about, STATS),
  education: renderEducation(PROFILE.education),
  certificates: renderCertificates([{ name: 'Responsive Web Design', issuer: 'freeCodeCamp', date: '2026-06' }]),
  projects: renderSectionTitle('ON THE AIR', 'LIVE PROJECTS', 'Click a card to open the site.'),
  showcase: renderShowcase(PROJECT, JPEG),
  stats: renderStats(LANGS, SLICES),
  snake: wrapSnake(SNAKE),
  contact: renderContact(PROFILE.contact),
};

test('every panel has the same width and frame', () => {
  for (const [name, svg] of Object.entries(PANELS)) {
    // A showcase card is half a panel: the README shows two side by side.
    assert.equal(viewBox(svg)[0], name === 'showcase' ? SHOWCASE_W : W, name);
    assert.ok(svg.includes(`width="${W - SHADOW}"`) || svg.includes('<path'), name);
  }
});

test('every image is labelled, titled and still under reduced motion', () => {
  const all = { ...PANELS, nav: renderNavItem('ABOUT'), ...Object.fromEntries(Object.keys(BUTTONS).map((k) => [`button-${k}`, renderButton(k)])) };
  for (const [name, svg] of Object.entries(all)) {
    assert.match(svg, /role="img"/, name);
    const label = svg.match(/aria-label="([^"]+)"/)?.[1];
    assert.ok(label && label.length > 3, name);
    assert.ok(svg.includes(`<title>${label}</title>`), `${name}: title equals aria-label`);
    assert.match(svg, /prefers-reduced-motion: reduce/, name);
  }
});

// Smooth and light: keyframes only move (transform) and fade (opacity), and
// entrances keep their final frame.
test('animations use only transform and opacity', () => {
  for (const [name, svg] of Object.entries(PANELS)) {
    for (const [, body] of svg.matchAll(/@keyframes [\w-]+\{((?:[^{}]*\{[^{}]*\})*)\}/g)) {
      for (const [, decls] of body.matchAll(/\{([^{}]*)\}/g)) {
        for (const decl of decls.split(';').filter(Boolean)) {
          const prop = decl.split(':')[0].trim();
          assert.ok(['transform', 'opacity', 'animation-timing-function'].includes(prop), `${name}: ${decl}`);
        }
      }
    }
    for (const [anim] of svg.matchAll(/animation:enter[^"]*/g)) assert.match(anim, /both$/, name);
    assert.doesNotMatch(svg, /filter\s*:/, name);
  }
});

test('nothing is loaded from outside the image', () => {
  for (const [name, svg] of Object.entries(PANELS)) assert.doesNotMatch(svg, /(href|src)="https?:/, name);
});

test('the hero types every role and blinks', () => {
  const svg = PANELS.hero;
  PROFILE.hero.roles.forEach((role, i) => {
    assert.match(svg, new RegExp(`@keyframes rv${i}\\{`), role);
    assert.ok(svg.includes(role) || svg.includes('aria-label'), role);
  });
  assert.match(svg, /animation:eyes/);
  assert.match(svg, /animation:float/);
  assert.match(svg, /animation:spark/);
  for (const role of PROFILE.hero.roles) assert.ok(svg.match(/<title>([^<]+)/)[1].includes(role.replace(/&/g, '&#38;')), role);
  assert.ok(words(svg).includes(plain(PROFILE.hero.tagline).split(' ').slice(0, 3).join(' ')));
});

// The float runs outside the sprite's scale, so it moves 9 screen pixels and
// the bust never lifts off the panel's bottom edge.
test('the avatar floats in screen pixels', () => {
  assert.match(PANELS.hero, /<g style="animation:float 5s ease-in-out infinite"><g transform="scale\(4\)">/);
  assert.match(PANELS.hero, /@keyframes float\{0%,100%\{transform:translateY\(0\)\}50%\{transform:translateY\(-9px\)\}\}/);
});

test('hero sparkles stay inside the frame', () => {
  for (const [, x, y] of PANELS.hero.matchAll(/<g transform="translate\(([\d.]+) ([\d.]+)\)"><g style="transform-box:fill-box;transform-origin:center;animation:spark/g)) {
    assert.ok(+x > PAD && +x < W - SHADOW - 24, `x ${x}`);
    assert.ok(+y > 16 && +y < viewBox(PANELS.hero)[1] - 24, `y ${y}`);
  }
});

test('About shows the whole text from profile.json', () => {
  const seen = words(PANELS.about);
  const { lead, intro, processes, mission, studying } = PROFILE.about;
  for (const source of [lead, intro, ...processes.map((p) => p.text), mission, ...studying]) {
    assert.ok(seen.includes(plain(source)), `missing: ${plain(source).slice(0, 60)}`);
  }
});

test('About numbers are the ones given', () => {
  assert.match(PANELS.about, /aria-label="[^"]*12 public repos, 352 contributions in 12 months, 3 live sites/);
});

test('the path walks from the first start to now, then the expected end', () => {
  const stops = pathStops(PROFILE.education);
  assert.deepEqual(stops.map((s) => s.date), ['FEB 2026', 'MAR 2026', 'AUG 2026', 'NOW', '2028?']);
  assert.equal(stops.filter((s) => s.now).length, 1);
  assert.match(PANELS.education, /animation:pamv/);
  assert.match(PANELS.education, /animation:paxp/);
});

test('education cards put the current entry first', () => {
  const seen = words(PANELS.education);
  const current = PROFILE.education.find((e) => e.current);
  const others = PROFILE.education.filter((e) => !e.current);
  // Path names come first in the text; the cards are the last mention.
  for (const e of others) assert.ok(seen.lastIndexOf(current.title) < seen.lastIndexOf(e.title), e.title);
});

// The stack reads in a second: one block per area, all in place by 1 s,
// and afterwards only the title cursors blink. Nothing scrolls.
test('the stack is one block per area, in place within a second', () => {
  const svg = PANELS.stack;
  assert.doesNotMatch(svg, /marquee|translateX/);
  const label = svg.match(/aria-label="([^"]+)"/)[1];
  for (const g of PROFILE.stack.groups) assert.ok(label.includes(`${g.label[0]}${g.label.slice(1).toLowerCase()}: ${g.items.join(', ')}`), g.label);
  assert.ok(label.includes(`Next up: ${PROFILE.stack.next.join(', ')}`));
  const seen = words(svg);
  for (const item of [...PROFILE.stack.groups.flatMap((g) => g.items), ...PROFILE.stack.next]) assert.ok(seen.includes(item), item);
  const ends = [...svg.matchAll(/animation:enter ([\d.]+)s \S+ ([\d.]+)s both/g)].map((m) => +m[1] + +m[2]);
  assert.ok(ends.length > PROFILE.stack.groups.length);
  assert.ok(Math.max(...ends) <= 1, `last entrance ends at ${Math.max(...ends)} s`);
  const loops = [...svg.matchAll(/animation:(\w+) [^"]*infinite/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(loops)], ['blink']);
  assert.equal(loops.length, PROFILE.stack.groups.length + 1);
  assert.ok(+svg.match(/animation:blink ([\d.]+)s/)[1] >= 1.2, 'the cursor blinks slowly');
});

test('the stack rejects names that do not fit their block', () => {
  const stack = { groups: [{ label: 'WEB', items: ['HTML'] }], nextLabel: 'NEXT UP', next: [] };
  assert.doesNotThrow(() => renderStack(stack));
  assert.throws(() => renderStack({ ...stack, next: ['A REALLY LONG NAME, REALLY'] }), /stack item too long/);
  assert.throws(() => renderStack({ ...stack, nextLabel: 'A REALLY LONG TITLE HERE' }), /stack label too long/);
});

// Stats: every word and number is there from the first frame; only the
// bars, the donut fill and the two title cursors move.
test('stats keep words and numbers still and fill the art in about a second', () => {
  const svg = PANELS.stats;
  assert.doesNotMatch(svg, /animation:enter/);
  const fills = [...svg.matchAll(/<(rect|g)([^>]*) style="animation:on \.01s ([\d.]+)s both"/g)];
  const bars = fills.filter((m) => m[1] === 'rect');
  const max = Math.max(...LANGS.map((l) => l.percent));
  assert.equal(bars.length, LANGS.reduce((sum, l) => sum + litBlocks(l.percent, max), 0));
  assert.equal(fills.filter((m) => m[1] === 'g').length, 16, 'the donut fills in 16 steps');
  assert.ok(Math.max(...fills.map((m) => +m[3])) < 1.5);
  assert.equal([...svg.matchAll(/animation:blink 1\.6s linear [\d.]+s infinite/g)].length, 2);
  assert.equal([...svg.matchAll(/infinite/g)].length, 2);
});

test('a showcase card keeps every line inside it, at one height for any name', () => {
  assert.match(PANELS.showcase, /<image href="data:image\/jpeg;base64,/);
  assert.match(PANELS.showcase, /aria-label="editorial-da-mentira \(live at daviperrelli15\.github\.io\/editorial-da-mentira\): Browser game about fake news\."/);
  const short = renderShowcase({ ...PROJECT, name: 'Ecotech' }, JPEG);
  const long = renderShowcase({ ...PROJECT, name: 'x'.repeat(22), status: 'Team game · contributor', languages: ['JavaScript', 'HTML', 'CSS'] }, JPEG);
  assert.equal(viewBox(short)[1], viewBox(long)[1]);
  // Pixel text is a scaled group of rects; no group passes the frame's inner edge.
  const innerRight = 8 + SHOWCASE_W - 16 - SHADOW - 3 * U;
  for (const svg of [short, long]) {
    const groups = [...svg.matchAll(/<g transform="translate\(([\d.]+) [\d.]+\) scale\(([\d.]+)\)"[^>]*>(.*?)<\/g>/g)];
    assert.ok(groups.length >= 3);
    for (const [, x, p, body] of groups) {
      const right = Math.max(...[...body.matchAll(/<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].map((m) => +m[1] + +m[2]));
      assert.ok(+x + right * +p <= innerRight, `${x} + ${right}×${p} > ${innerRight}`);
    }
  }
  assert.throws(() => renderShowcase({ ...PROJECT, name: 'x'.repeat(23) }, JPEG), /showcase name too long/);
});

test('stats keep long labels inside their box', () => {
  const seen = words(PANELS.stats);
  assert.ok(seen.includes('Pull requests'));
  assert.ok(seen.includes('Jupyter…') || seen.includes('Jupyter Not…') || /Jupyter[^ ]*…/.test(seen), seen);
  assert.equal(litBlocks(60, 60), 10);
  assert.equal(litBlocks(0.4, 60), 1);
  assert.match(renderStats([], SLICES), /No public code yet\./);
});

test('the snake is nested markup, never an image', () => {
  assert.match(PANELS.snake, /<svg x="[\d.]+" y="[\d.]+" width="[\d.]+" height="[\d.]+" viewBox="-16 -32 880 192">/);
  assert.doesNotMatch(PANELS.snake, /<image|<desc>|<\?xml/);
  assert.throws(() => wrapSnake('<svg></svg>'), /snake SVG without viewBox/);
});

test('buttons and nav items say where they go', () => {
  assert.match(renderButton('linkedin'), /aria-label="LinkedIn"/);
  for (const kind of ['site', 'repo']) assert.deepEqual(viewBox(renderButton(kind)), [LINK_BUTTON_SIZE.width, LINK_BUTTON_SIZE.height], kind);
  assert.match(renderNavItem('EDUCATION'), /aria-label="Go to education"/);
  assert.throws(() => renderButton('tiktok'), /Unknown button: tiktok/);
});

test('contact shows its line', () => {
  assert.ok(words(PANELS.contact).includes(PROFILE.contact.text));
});

// The orbit: code symbols on a turning ring, each counter-turning at the same
// speed so it stays upright; CSS only, nothing loaded from outside.
test('the hero orbit turns slowly and keeps every symbol upright', () => {
  const svg = PANELS.hero;
  const period = +svg.match(/animation:orbit ([\d.]+)s linear infinite/)[1];
  assert.ok(period >= 30 && period <= 40, `period ${period}`);
  const upright = [...svg.matchAll(/animation:upright ([\d.]+)s linear infinite/g)].map((m) => +m[1]);
  assert.equal(upright.length, ORBIT_SYMBOLS.length);
  assert.ok(ORBIT_SYMBOLS.length >= 8 && ORBIT_SYMBOLS.length <= 10);
  assert.ok(upright.every((p) => p === period));
  assert.match(svg, /@keyframes orbit\{from\{transform:rotate\(0\)\}to\{transform:rotate\(360deg\)\}\}/);
  assert.match(svg, /@keyframes upright\{from\{transform:rotate\(0\)\}to\{transform:rotate\(-360deg\)\}\}/);
  assert.doesNotMatch(svg, /<script|href="http|url\(http|@import|<image/);
});

test('the orbit fits in the panel and clears the text column', () => {
  const widest = Math.max(...ORBIT_SYMBOLS.map((s) => (s.text ? (s.text.length * 6 - 1) * (s.p ?? 3) : s.art[0].length * 3) / 2));
  assert.ok(ORBIT.cx + ORBIT.r + widest < W - SHADOW - 3 * U, 'right edge');
  assert.ok(ORBIT.cx - ORBIT.r - widest > PAD + 4 + HERO.textWidth + 8, 'text column');
  assert.ok(ORBIT.cy - ORBIT.r - 12 > 3 * U, 'top edge');
});

test('stack chips find the logo of a described item', () => {
  assert.equal(iconFor('Python (em aprendizado)'), ICONS.Python);
  assert.equal(iconFor('HTML Semântico'), ICONS.HTML);
  assert.equal(iconFor('CSS moderno'), ICONS.CSS);
  assert.equal(iconFor('JavaScript (DOM)'), ICONS.JavaScript);
  assert.equal(iconFor('Pop!_OS'), ICONS['Pop!_OS']);
  assert.equal(iconFor('Nothing'), undefined);
});

test('the typed role ends well before the orbit', () => {
  const rp = HERO.rolePixel;
  const widest = Math.max(...ORBIT_SYMBOLS.map((s) => (s.text ? (s.text.length * 6 - 1) * (s.p ?? 3) : s.art[0].length * 3) / 2));
  for (const role of PROFILE.hero.roles) {
    const end = PAD + 4 + 12 * rp + (role.length * 6 - 1) * rp + 3 * rp;
    assert.ok(end + 24 < ORBIT.cx - ORBIT.r - widest, role);
  }
});

// The bust is cut by the panel's inner bottom edge with room to float 9 px,
// and the sprite is never stretched with extra rows.
test('the hero avatar is the 60-row portrait, cut at the bottom edge', () => {
  const H = viewBox(PANELS.hero)[1];
  const innerBottom = H - SHADOW - 3 * U;
  const [, ax, ay] = PANELS.hero.match(/<g transform="translate\(([\d.]+) ([\d.]+)\)"><g style="animation:float/).map(Number);
  assert.ok(ay + 60 * 4 >= innerBottom + 9, 'bust bottom below the edge, even floating');
  assert.ok(ay + 56 * 4 < innerBottom, 'shoulders visible');
  assert.ok(!/M\d+ 6\dh1v1h-1z/.test(PANELS.hero), 'no rows past 59');
  assert.equal(ax + 30.5 * 4, ORBIT.cx);
});
