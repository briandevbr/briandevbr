import test from 'node:test';
import assert from 'node:assert/strict';
import { AVATAR, SARAH, mergeRects, spriteSvg } from '../pixel/sprite.mjs';

const { palette, portrait, blink } = AVATAR;
const keysOf = (rows) => new Set(rows.join('').replace(/\./g, ''));

test('the portrait is a 60×60 grid', () => {
  assert.equal(portrait.width, 60);
  assert.equal(portrait.height, 60);
  assert.equal(portrait.rows.length, 60);
  portrait.rows.forEach((row, y) => assert.equal(row.length, 60, `row ${y}`));
});

test('the palette has 16 to 24 colors, all used and all hex', () => {
  const keys = Object.keys(palette);
  assert.ok(keys.length >= 16 && keys.length <= 24, `${keys.length} colors`);
  for (const [key, color] of Object.entries(palette)) {
    assert.equal(key.length, 1, key);
    assert.match(color, /^#[0-9a-f]{6}$/i, key);
  }
  const used = new Set([...keysOf(portrait.rows), ...keysOf(blink.rows)]);
  assert.deepEqual([...used].filter((k) => !palette[k]), [], 'keys missing from the palette');
  assert.deepEqual(keys.filter((k) => !used.has(k)), [], 'palette colors nobody uses');
});

test('the background is transparent', () => {
  const { rows } = portrait;
  for (const [x, y] of [[0, 0], [59, 0], [0, 30], [59, 30]]) assert.equal(rows[y][x], '.', `pixel ${x},${y}`);
});

test('the blink frame fits on the face and only covers the eyes', () => {
  assert.ok(blink.x >= 0 && blink.y >= 0);
  assert.ok(blink.x + blink.rows[0].length <= 60);
  assert.ok(blink.y + blink.rows.length <= 60);
  blink.rows.forEach((row) => assert.equal(row.length, blink.rows[0].length));
  // Eyes sit in the upper-middle of the portrait.
  assert.ok(blink.y > 20 && blink.y + blink.rows.length < 45);
});

test('Sarah has three walking frames of one size, in her own palette', () => {
  assert.deepEqual(Object.keys(SARAH.frames).sort(), ['idle', 'stepL', 'stepR']);
  for (const [name, rows] of Object.entries(SARAH.frames)) {
    assert.equal(rows.length, SARAH.height, name);
    rows.forEach((row, y) => assert.equal(row.length, SARAH.width, `${name} row ${y}`));
  }
  assert.notDeepEqual(SARAH.frames.stepL, SARAH.frames.stepR);
  const used = new Set(Object.values(SARAH.frames).flatMap((f) => [...keysOf(f)]));
  assert.deepEqual([...used].filter((k) => !SARAH.palette[k]), [], 'keys missing from the palette');
  assert.deepEqual(Object.keys(SARAH.palette).filter((k) => !used.has(k)), [], 'palette colors nobody uses');
  for (const color of Object.values(SARAH.palette)) assert.match(color, /^#[0-9a-f]{6}$/i);
  // Only the body moves between frames: the legs change, the head stays put.
  for (let y = 0; y < 18; y++) assert.equal(SARAH.frames.stepL[y], SARAH.frames.idle[y], `row ${y}`);
});

test('merged rectangles cover every pixel exactly once, in its color', () => {
  for (const rows of [portrait.rows, ...Object.values(SARAH.frames)]) {
    const seen = rows.map((r) => [...r].map(() => '.'));
    for (const [key, rects] of mergeRects(rows)) {
      for (const { x, y, w, h } of rects) {
        for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
          assert.equal(seen[j][i], '.', `pixel ${i},${j} drawn twice`);
          seen[j][i] = key;
        }
      }
    }
    assert.deepEqual(seen.map((r) => r.join('')), rows);
  }
});

test('merging keeps the portrait light', () => {
  const rects = [...mergeRects(portrait.rows).values()].flat().length;
  const pixels = portrait.rows.join('').replace(/\./g, '').length;
  assert.ok(rects < pixels / 2, `${rects} rects for ${pixels} pixels`);
});

test('a sprite with an unknown color is refused', () => {
  assert.throws(() => spriteSvg(['.Z.'], palette), /Sprite uses "Z", which is not in the palette/);
});

// The face's axis is column 30: every row reads the same mirrored around it,
// so eyes, lids, nose and mouth sit at the same height on both sides.
test('the portrait and the blink frame are symmetric', () => {
  portrait.rows.forEach((row, y) => {
    for (let x = 1; x < 60; x++) assert.equal(row[x], row[60 - x], `pixel ${x},${y} vs ${60 - x},${y}`);
  });
  blink.rows.forEach((row, y) => {
    for (let i = 0; i < row.length; i++) {
      const mirror = 60 - (blink.x + i) - blink.x;
      assert.equal(row[i], row[mirror], `blink pixel ${blink.x + i},${blink.y + y}`);
    }
  });
});
