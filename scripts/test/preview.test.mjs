import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { C, THEME, THEMES } from '../pixel/kit.mjs';
import { buildPreview } from '../preview.mjs';

test('the preview draws the profile per theme without a token', async () => {
  const out = await mkdtemp(path.join(tmpdir(), 'preview-'));
  await buildPreview({ themes: ['sakura', 'terminal'], out });
  assert.deepEqual((await readdir(out)).sort(), ['index.html', 'profile-sakura.html', 'profile-terminal.html', 'sakura', 'terminal']);
  const page = await readFile(path.join(out, 'profile-terminal.html'), 'utf8');
  assert.doesNotMatch(page, /<!--/);
  for (const [, src] of page.matchAll(/<img src="([^"]+)"/g)) {
    assert.ok((await readdir(path.join(out, 'terminal'))).includes(path.basename(src)), src);
  }
  assert.ok((await readFile(path.join(out, 'terminal', 'hero.svg'), 'utf8')).includes(THEMES.terminal.accent));
  assert.equal(C, THEMES[THEME], 'the active theme is restored');
});
