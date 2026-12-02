import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { NAV, contactButtons, renderFooterBlock, renderProfileBlock, renderShowcaseSection, replaceBetweenMarkers } from '../readme.mjs';

const PROFILE = JSON.parse(await readFile(new URL('../../profile.json', import.meta.url), 'utf8'));
const ASSETS = 'https://raw.githubusercontent.com/briandevbr/briandevbr/output';
const TITLES = { 'hero.svg': 'Hi, I\'m David & more', 'nav-about.svg': 'Go to about', 'button-linkedin.svg': 'LinkedIn' };
const organizeMe = {
  slug: 'briandevbr-OrganizeMe', name: 'OrganizeMe',
  url: 'https://github.com/briandevbr/OrganizeMe', site: 'https://briandevbr.github.io/OrganizeMe/',
};

test('the nav is one linked image per section, with no space to wrap on', () => {
  const block = renderProfileBlock(PROFILE, ASSETS, TITLES);
  const nav = block.split('\n')[0];
  assert.equal(nav, `<p align="center">${NAV.map(({ id }) => `<a href="#${id}"><img src="${ASSETS}/nav-${id}.svg" width="20%" alt="${id === 'about' ? 'Go to about' : ''}" /></a>`).join('')}</p>`);
  // Every nav target exists as an anchor somewhere in the README.
  const all = `${block}\n${renderShowcaseSection([organizeMe], ASSETS, {})}\n${renderFooterBlock(PROFILE, ASSETS, {})}`;
  for (const { id } of NAV) assert.ok(all.includes(`<a id="${id}"></a>`), id);
});

test('images carry their full title as alt text', () => {
  const block = renderProfileBlock(PROFILE, ASSETS, TITLES);
  assert.ok(block.includes(`<img src="${ASSETS}/hero.svg" width="100%" alt="Hi, I&#39;m David &#38; more" />`));
});

test('each button is its own image in its own link', () => {
  const block = renderProfileBlock(PROFILE, ASSETS, TITLES);
  assert.ok(block.includes(`<a href="${PROFILE.links.linkedin}"><img src="${ASSETS}/button-linkedin.svg" width="32%" alt="LinkedIn" /></a> <a href="mailto:${PROFILE.links.email}">`));
});

test('the CV button only appears when the PDF exists', () => {
  assert.equal(contactButtons(PROFILE).length, 2);
  assert.deepEqual(contactButtons(PROFILE, { hasCv: true }).map((b) => b.file), ['button-linkedin.svg', 'button-email.svg', 'button-cv.svg']);
  assert.ok(renderProfileBlock(PROFILE, ASSETS, {}, { hasCv: true }).includes(`<a href="${PROFILE.links.cv}"><img src="${ASSETS}/button-cv.svg" width="31%"`));
  assert.ok(!renderProfileBlock(PROFILE, ASSETS, {}).includes('button-cv.svg'));
});

test('certificates show only when profile.json lists some', () => {
  assert.ok(!renderProfileBlock({ ...PROFILE, certificates: [] }, ASSETS, {}).includes('certificates.svg'));
  assert.ok(renderProfileBlock({ ...PROFILE, certificates: [{ name: 'x', issuer: 'y', date: '2026' }] }, ASSETS, {}).includes('certificates.svg'));
});

test('each live site gets its card and its two buttons', () => {
  const block = renderShowcaseSection([organizeMe], ASSETS, { 'showcase-briandevbr-OrganizeMe.svg': 'OrganizeMe card' });
  assert.ok(block.includes(`<a href="https://briandevbr.github.io/OrganizeMe/"><img src="${ASSETS}/showcase-briandevbr-OrganizeMe.svg" width="100%" alt="OrganizeMe card" /></a>`));
  assert.ok(block.includes(`<a href="https://briandevbr.github.io/OrganizeMe/"><img src="${ASSETS}/button-site.svg" width="32%" alt="Open the OrganizeMe live site" /></a>`));
  assert.ok(block.includes(`<a href="https://github.com/briandevbr/OrganizeMe"><img src="${ASSETS}/button-repo.svg" width="32%" alt="OrganizeMe source code on GitHub" /></a>`));
});

test('replacing a block twice gives the same README', () => {
  const readme = 'top\n<!-- showcase:start -->\nold\n<!-- showcase:end -->\nbottom\n';
  const once = replaceBetweenMarkers(readme, 'showcase', 'new');
  assert.equal(replaceBetweenMarkers(once, 'showcase', 'new'), once);
  assert.equal(once, 'top\n<!-- showcase:start -->\nnew\n<!-- showcase:end -->\nbottom\n');
});

test('a README without the markers is rejected', () => {
  assert.throws(() => replaceBetweenMarkers('no markers', 'profile', 'x'), /missing the profile markers/);
});
