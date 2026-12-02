import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { THEME, snkColorParams } from '../pixel/kit.mjs';

const workflow = await readFile(new URL('../../.github/workflows/snake.yml', import.meta.url), 'utf8');

test(`the snake is generated in the active theme's colors (${THEME})`, () => {
  assert.ok(workflow.includes(`dist/snake-raw.svg?${snkColorParams()}`), `expected dist/snake-raw.svg?${snkColorParams()}`);
});

test('steps run tests, snake, panels, validation and publish in that order', () => {
  const order = ['node --test', 'Platane/snk', 'generate-cards.mjs', 'xml.etree', 'ghaction-github-pages'].map((step) => workflow.indexOf(step));
  assert.ok(order.every((i) => i >= 0), `missing step: ${order}`);
  assert.deepEqual([...order].sort((a, b) => a - b), order);
});

test('commits are made as briandevbr, never as the Actions bot', () => {
  assert.ok(!workflow.includes('github-actions[bot]'));
  assert.equal(workflow.match(/briandevbr <briandevbr@gmail\.com>/g)?.length, 2);
  assert.match(workflow, /git config user\.name "briandevbr"/);
});

// Platane/snk runs in a root container: if it creates dist/, the runner user
// can't write the panels into it (EACCES on dist/banner.svg in run 102).
test('dist exists before the snake container writes into it', () => {
  const mkdir = workflow.indexOf('mkdir -p dist');
  assert.ok(mkdir >= 0 && mkdir < workflow.indexOf('Platane/snk'));
});
