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
  assert.ok(!renderProfileBlock({ ...PROFILE, certificates: [] }, ASSETS, {}).includes(`${ASSETS}/certificates.svg`));
  assert.ok(renderProfileBlock({ ...PROFILE, certificates: [{ name: 'x', issuer: 'y', date: '2026' }] }, ASSETS, {}).includes(`${ASSETS}/certificates.svg`));
});

// The certificates page is one button under Education, nothing more.
test('the certificates page is one button right under Education', () => {
  const block = renderProfileBlock(PROFILE, ASSETS, { 'button-certificates.svg': 'Certificates and events' });
  const parts = block.split('\n\n');
  const at = parts.indexOf(`<p align="center"><img src="${ASSETS}/education.svg" width="100%" alt="" /></p>`);
  assert.ok(at > 0);
  assert.equal(parts[at + 1], `<p align="center"><a href="${PROFILE.links.certificates}"><img src="${ASSETS}/button-certificates.svg" width="63%" alt="Certificates and events" /></a></p>`);
  assert.equal(block.match(/button-certificates\.svg/g).length, 1);
  const { certificates, ...links } = PROFILE.links;
  assert.ok(!renderProfileBlock({ ...PROFILE, links }, ASSETS, {}).includes('button-certificates.svg'));
});

test('live sites sit two per row, each card with its two buttons below, nothing to wrap on', () => {
  const fatos = { slug: 'briandevbr-fatosOnline', name: 'fatosOnline', url: 'https://github.com/briandevbr/fatosOnline', site: 'https://briandevbr.github.io/fatosOnline/' };
  const ecotech = { slug: 'briandevbr-Ecotech', name: 'Ecotech', url: 'https://github.com/briandevbr/Ecotech', site: 'https://briandevbr.github.io/Ecotech/' };
  const block = renderShowcaseSection([organizeMe, fatos, ecotech], ASSETS, { 'showcase-briandevbr-OrganizeMe.svg': 'OrganizeMe card' });
  const rows = block.split('\n\n').filter((r) => r.includes('showcase-'));
  assert.equal(rows.length, 2);
  const card = (p, alt = '') => `<a href="${p.site}"><img src="${ASSETS}/showcase-${p.slug}.svg" width="50%" alt="${alt}" /></a>`;
  const actions = (p) => `<a href="${p.site}"><img src="${ASSETS}/button-site.svg" width="25%" alt="Open the ${p.name} live site" /></a><a href="${p.url}"><img src="${ASSETS}/button-repo.svg" width="25%" alt="${p.name} source code on GitHub" /></a>`;
  assert.equal(rows[0], `<p align="center">${card(organizeMe, 'OrganizeMe card')}${card(fatos)}<br>${actions(organizeMe)}${actions(fatos)}</p>`);
  assert.equal(rows[1], `<p align="center">${card(ecotech)}<br>${actions(ecotech)}</p>`);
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
